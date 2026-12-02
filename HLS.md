# Otrapersona / Audio HLS

Disco de 11 pistas, 2127.899 segundos, 266 segmentos HLS MPEG-TS de aproximadamente 8 segundos; AAC 48 kHz estéreo 256 kbps, AES-128-CBC. IV de 128 bits derivado del índice de secuencia de cada segmento (EXT-X-MEDIA-SEQUENCE). La clave binaria de 16 bytes en assets/stream/audio.key es pública para la reproducción web. No es DRM ni cifrado asimétrico: no existe par de claves pública/privada. No se publica ningún archivo MP3/WAV original.

Para regenerar: python3 tools/build_album.py /ruta/privada/masters (01.mp3, 02.mp3, 03.mp3, 04.wav, 05.mp3 ... 11.mp3). Las marcas de pista se calculan con ffprobe y pueden presentar leves diferencias por priming/decodificación de los formatos fuente.
