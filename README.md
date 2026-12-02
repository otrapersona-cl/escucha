# Otrapersona

Página musical y enlaces. HTML5 Audio y Media Session, con HLS nativo o HLS.js alojado localmente.

## Publicar

El sitio utiliza exclusivamente HLS cifrado, servido desde `assets/stream/`. Las fuentes de audio deben conservarse fuera del repositorio. Consultar [HLS.md](./HLS.md) para regeneración local. Para probar localmente, servir la carpeta con `python -m http.server 8000`.

## Contenido

- Disco completo de 11 pistas (35:27,9): intro, marginal, los nogales, cobijos de tierra, interludio I / antes de desaparecer, útil, interludio II / insomne, cimiento, interludio III / sobremesa, sin pausa y qué pretenden. Un único flujo continuo AAC 48 kHz estéreo 256 kbps, 266 segmentos HLS AES-128.
- Portada original íntegra, con una versión cuadrada JPEG de 512 px para Media Session.
- Bandcamp, Spotify e Instagram enlazados; YouTube queda pendiente. La configuración vive en `album.json`.
- Se mantiene el archivo continuo y metadatos/tiempos por pista lógica. iOS puede ignorar la posición relativa o elegir sus propios controles.
- El campo de álbum usa provisionalmente Otrapersona, sin inventar un título independiente.

## Tipografía y edición

La interfaz usa Montserrat, iniciada por Julieta Ulanovsky como recuperación de la memoria visual de letreros y carteles del barrio Montserrat de Buenos Aires. [Proyecto de la autora](https://github.com/JulietaUla/Montserrat) (SIL OFL). Los títulos respetan minúsculas e interludios con subtítulos en otra línea.

## Cifrado

HLS AES-128-CBC con IV derivado de la secuencia del segmento. La clave de 16 bytes se publica en `assets/stream/audio.key` para permitir la reproducción web: no es DRM ni existe una clave pública/privada. Los másteres MP3 y WAV no están en Git. Ver [HLS.md](./HLS.md).

## Repetición

- Repetir álbum está activado por defecto; el botón Repeat permite desactivarlo. Se recuerda la preferencia mediante localStorage cuando está disponible.
- Se emplea el atributo nativo `loop` del elemento de audio sobre el HLS continuo, con respaldo en el evento `ended` para navegadores que lo disparen a pesar de loop. Con la repetición activada, Siguiente desde la última pista vuelve a la primera. Desactivada, el álbum termina normalmente.
- La repetición con pantalla bloqueada en iOS depende del navegador y requiere prueba física.

## Propiedad intelectual

El contenido musical y gráfico está excluido de CC0. [Todos los derechos reservados](./RIGHTS.md), sin perjuicio de la legislación, las condiciones de GitHub y los permisos anteriores válidos.

## Poemario interactivo

El visor de [28 páginas del poemario](https://otrapersona-cl.github.io/escucha/book/) se abre desde la portada exclusivamente mediante deslizamiento horizontal. Portada inicial y contraportada final individuales; páginas interiores enfrentadas en escritorio (2–3, 4–5, …, 26–27) y los mismos pliegos enfrentados en móvil, con ampliación individual para leer. Incluye paso animado de hoja, botones, teclado, zoom, gesto de pinza y fallbacks. El gesto inicia el audio si está detenido y muestra un minirreproductor inferior. El lector presenta una mesa oscura y permite ampliar el pliego directamente con pinza o rueda.

Páginas WebP 1200 × 1200 derivadas directamente del archivo suministrado, sin remaquetación. Motor StPageFlip 2.0.7 de licencia MIT alojado localmente. [Documentación del visor](./book/README.md).

## Medición de escucha

En GitHub Pages, el sitio carga el contenedor `GTM-W22SLZNB` y publica sus
eventos en `dataLayer`. El contenedor activa la etiqueta de Google y los siete
eventos GA4 para `G-817VQBSRZZ`. Las copias locales y otros dominios quedan fuera
de esta configuración.

| Evento | Registro | Parámetros principales |
| --- | --- | --- |
| `track_start` | La pista comienza a sonar o se entra en ella durante la reproducción continua. | `track_number`, `track_title` |
| `track_engaged` | Una visita a la pista acumula 30 segundos de audio reproducido o la mitad de su duración, lo que ocurra primero. | `track_number`, `track_title`, `listened_seconds` |
| `track_end` | Se alcanza el final de la pista avanzando durante la reproducción. El porcentaje refleja cuánto audio se reprodujo durante la visita. | `track_number`, `track_title`, `listened_seconds`, `completion_ratio` (0–100) |
| `player_interaction` | Uso de controles del reproductor o del sistema, selección de pista, ajuste de posición o cambio de repetición. | `track_number`, `player_action`, `player_control` |
| `poemario_open` | Apertura mediante deslizamiento de la portada. | `open_method` |
| `poemario_page` | Cambio de página o pliego confirmado por el lector. Se registra la primera página visible. | `book_page` |
| `platform_click` | Activación de un enlace disponible en Plataformas. | `platform_name` |

Los saltos de posición no suman tiempo. `listened_seconds` mide segundos de
audio recorridos y puede incluir fragmentos repetidos. `track_end` puede
ocurrir tras una escucha parcial. Para distinguir esos casos, consulta el
porcentaje junto al evento. `platform_click` mide la salida desde el sitio.
La reproducción en la plataforma de destino queda fuera de esta medición.

Para verificar la entrega, abre el sitio publicado con Tag Assistant y revisa
la secuencia en DebugView de la propiedad Otrapersona. Comprueba que el único
destino de los eventos propios sea `G-817VQBSRZZ`. Registra los parámetros que
quieras usar en informes como dimensiones o métricas personalizadas de GA4.

En GA4, `track_engaged`, `poemario_page` y `platform_click` son eventos clave.
Cada objetivo se contabiliza una vez por sesión y no tiene valor monetario predeterminado.
