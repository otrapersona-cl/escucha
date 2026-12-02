#!/usr/bin/env python3
"""Convert HLS AES-128-CBC with fixed explicit IV into per-segment sequence-number IV."""
import pathlib, re, secrets, subprocess
ROOT=pathlib.Path(__file__).resolve().parents[1]
STREAM=ROOT/"assets/stream"
def cipher(args,payload):
 return subprocess.run(["openssl","enc",*args],input=payload,stdout=subprocess.PIPE,stderr=subprocess.PIPE,check=True).stdout
def main():
 playlist_file=STREAM/"album.m3u8"
 playlist=playlist_file.read_text()
 match=re.search(r'^#EXT-X-KEY:METHOD=AES-128,URI="audio.key",IV=0x([0-9a-fA-F]{32})$',playlist,re.M)
 if match is None:
  if re.search(r'^#EXT-X-KEY:METHOD=AES-128,URI="audio.key"$',playlist,re.M):
   print("Already using per-segment sequence-number IV",flush=True);return
  raise RuntimeError("Unexpected AES-128 key declaration")
 old_key=(STREAM/"audio.key").read_bytes()
 assert len(old_key)==16
 old_iv=bytes.fromhex(match.group(1))
 new_key=secrets.token_bytes(16)
 segments=re.findall(r"^segment_\d{4}\.ts$",playlist,re.M)
 if len(segments)<50 or len(segments)!=len(set(segments)):raise RuntimeError("Unexpected segment list")
 for i,name in enumerate(segments):
  path=STREAM/name
  plaintext=cipher(["-d","-aes-128-cbc","-K",old_key.hex(),"-iv",old_iv.hex()],path.read_bytes())
  if not plaintext or plaintext[0]!=0x47:raise RuntimeError("Not a valid MPEG transport stream: "+name)
  encrypted=cipher(["-aes-128-cbc","-K",new_key.hex(),"-iv",i.to_bytes(16,"big").hex()],plaintext)
  path.write_bytes(encrypted)
 (STREAM/"audio.key").write_bytes(new_key)
 playlist=playlist.replace(match.group(0),'#EXT-X-KEY:METHOD=AES-128,URI="audio.key"')
 playlist_file.write_text(playlist)
 subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-allowed_extensions","ALL",
   "-i",str(playlist_file),"-f","null","-"],check=True)
 doc=ROOT/"HLS.md"
 text=doc.read_text()
 text=text.replace("IV derivado del índice del segmento.","IV de 128 bits derivado del índice de secuencia de cada segmento (EXT-X-MEDIA-SEQUENCE).")
 doc.write_text(text)
 print("RECRYPT_OK segments="+str(len(segments)),flush=True)
 print("AES_KEY_HEX="+new_key.hex(),flush=True)
if __name__=="__main__":main()
