# Poemario interactivo · Otrapersona

Visor de 28 páginas derivadas sin remaquetación del PDF final `Otrapersona_poemario_web_2026.pdf` recibido el 2 de diciembre de 2026. Imágenes WebP de 1200 × 1200 píxeles, numeración fiel al PDF. El archivo original no se incorpora al repositorio, solo sus páginas rasterizadas.

**Secuencia editorial:** 1 portada independiente; 2–3, 4–5, … 26–27 como pliegos; 28 contraportada independiente. StPageFlip 2.0.7 (MIT, copia local en `vendor/`) proporciona arrastre/hojeo 3D y visualización de pliegos enfrentados también en móviles (sin orientación vertical automática). `reader.js` añade navegación por botones/teclado, ampliación, pinch-to-zoom y modo de lectura secuencial si el motor no carga.

**Integración con escucha:** `index.html` abre dentro de un diálogo/iframe activado exclusivamente por deslizamiento horizontal sobre la carátula. El audio comienza si está detenido y continúa en la página padre, con controles mínimos inferiores. La pinza amplía directamente el pliego sobre la mesa.

**Regeneración:** las páginas derivan de la misma numeración del PDF. Para sustituirlas, renderizar las 28 páginas a WebP en el mismo formato de archivo `pages/page-01.webp` … `page-28.webp`; no combinar pliegos previamente en una única imagen, pues eso rompe la portada singular y el responsive. Comprobar especialmente el orden tras cambiar la paginación.

**Visualización móvil:** `usePortrait:false` mantiene la cubierta singular y, al pasar la página, los pliegos 2–3, 4–5, etc. incluso en 320 px de ancho. `minWidth:115` permite dos hojas juntas; el botón «Ampliar» abre una página individual para lectura a escala mayor. Esta visualización sacrifica legibilidad de texto pequeño en la vista general a cambio de preservar el pliego de la edición física.

## Edición final (02-12-2026)

La edición de referencia es `Otrapersona_poemario_web_2026.pdf` (28 páginas). La sustitución respeta la secuencia completa, incluido el contenido de los últimos pliegos, créditos, códigos QR y contraportada. No se recorta ni remaqueta el PDF. El visor carga `pages/page-01.webp` a `page-28.webp`, con invalidación de caché mediante `?v=poemario-final-20261202`.

La importación automatizada está declarada en `.github/workflows/importar-poemario-final.yml`; requiere que GitHub Actions ejecute la tarea y registre los 28 WebP para que el sitio cambie efectivamente de edición.
