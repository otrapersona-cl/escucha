#!/usr/bin/env python3
"""Build the 11-track continuous HLS stream; never commit audio masters."""
import pathlib, json, subprocess, secrets, shutil, tempfile, sys, re
ROOT=pathlib.Path(__file__).resolve().parents[1]
TRACKS=[
("intro","","01.mp3"),("marginal","","02.mp3"),("los nogales","","03.mp3"),
("cobijos de tierra","","04.wav"),("interludio I","antes de desaparecer","05.mp3"),
("útil","","06.mp3"),("interludio II","insomne","07.mp3"),("cimiento","","08.mp3"),
("interludio III","sobremesa","09.mp3"),("sin pausa","","10.mp3"),
("qué pretenden","","11.mp3")
]
def probe(p):
 return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=nw=1:nk=1",str(p)],text=True).strip())
def main(folder):
 source=pathlib.Path(folder).resolve(strict=True)
 if source==ROOT or ROOT in source.parents:raise ValueError("Original audio must remain outside Git")
 src=[]; starts=[]; running=0.
 for t,sub,name in TRACKS:
  p=source/name
  if not p.exists() or p.stat().st_size<100000:raise ValueError("Missing audio "+name)
  starts.append(round(running,6));src.append(p);running+=probe(p)
  print("SOURCE",name,round(running,3),flush=True)
 with tempfile.TemporaryDirectory() as work:
  out=pathlib.Path(work)/"stream";out.mkdir()
  (out/"audio.key").write_bytes(secrets.token_bytes(16))
  keyfile=pathlib.Path(work)/"key.txt";keyfile.write_text("audio.key\n"+str(out/"audio.key")+"\n")
  inp=[x for p in src for x in ("-i",str(p))]
  chains=[f"[{i}:a:0]aresample=48000,aformat=sample_rates=48000:channel_layouts=stereo,asetpts=N/SR/TB[a{i}]" for i in range(len(src))]
  chains.append("".join(f"[a{i}]" for i in range(len(src)))+f"concat=n={len(src)}:v=0:a=1[out]")
  subprocess.run(["ffmpeg","-nostdin","-v","error","-y",*inp,"-filter_complex",";".join(chains),
    "-map","[out]","-vn","-c:a","aac","-b:a","256k","-ar","48000","-ac","2",
    "-f","hls","-hls_time","8","-hls_playlist_type","vod",
    "-hls_key_info_file",str(keyfile),"-hls_segment_filename",str(out/"segment_%04d.ts"),
    str(out/"album.m3u8")],check=True)
  pl=(out/"album.m3u8").read_text()
  assert "#EXT-X-ENDLIST" in pl and 'METHOD=AES-128,URI="audio.key"' in pl
  duration=sum(float(t) for t in re.findall(r"#EXTINF:([\d.]+)",pl))
  assert abs(duration-running)<3.0,(duration,running)
  segments=list(out.glob("segment_*.ts"));assert len(segments)>30
  subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-allowed_extensions","ALL",
    "-i",str(out/"album.m3u8"),"-f","null","-"],check=True)
  cfg=json.loads((ROOT/"album.json").read_text())
  cfg["tracks"]=[dict(title=t,start=start,**({"subtitle":sub} if sub else {}))
    for (t,sub,_),start in zip(TRACKS,starts)]
  cfg["duration"]=round(duration,6)
  destination=ROOT/"assets/stream"
  if destination.exists():shutil.rmtree(destination)
  shutil.copytree(out,destination)
  (ROOT/"album.json").write_text(json.dumps(cfg,indent=2,ensure_ascii=False)+"\n")
  (ROOT/"HLS.md").write_text("# Otrapersona / Audio HLS\n\n"
    f"Disco de 11 pistas, {duration:.3f} segundos, {len(segments)} segmentos HLS MPEG-TS "
    "de aproximadamente 8 segundos; AAC 48 kHz estéreo 256 kbps, AES-128-CBC. "
    "IV derivado del índice del segmento. La clave binaria de 16 bytes en "
    "assets/stream/audio.key es pública para la reproducción web. No es DRM ni "
    "cifrado asimétrico: no existe par de claves pública/privada. "
    "No se publica ningún archivo MP3/WAV original.\n\n"
    "Para regenerar: python3 tools/build_album.py /ruta/privada/masters "
    "(01.mp3, 02.mp3, 03.mp3, 04.wav, 05.mp3 ... 11.mp3). "
    "Las marcas de pista se calculan con ffprobe y pueden presentar leves "
    "diferencias por priming/decodificación de los formatos fuente.\n")
  # FFmpeg emits a fixed explicit IV; rotate the key and use sequence IVs instead.
  subprocess.run([sys.executable,str(ROOT/"tools/reencrypt_iv.py")],check=True)
  print("SUCCESS",len(segments),"AES segments",duration,"seconds")
if __name__=="__main__":
 if len(sys.argv)!=2:raise SystemExit("Usage: build_album.py folder")
 main(sys.argv[1])
