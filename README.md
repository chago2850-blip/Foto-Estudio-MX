# Foto Estudio MX

Retoque y revelado de retratos que funciona en tu computadora, sin subir las fotos a internet. Software libre bajo la GPL v3.0 o superior. Versión 0.8.1, en desarrollo.

- Retoque de rostro y piel, forma del rostro, cambio de fondo y separación de cabello.
- Revelado de RAW, JPG y TIFF: curvas, color, lente, ruido, HDR, panorámicas y negativos.
- Corrector, clonado, borrador con IA, quitar a una persona y capas de ajuste con curvas.
- Quitar persona con reconstrucción por IA: vuelve a dibujar la ropa, el cuerpo y el fondo que tapaba. Es una descarga opcional de 2.8 GB que se hace desde la app, o a mano, y luego funciona sin internet; está en la app de escritorio.
- Biblioteca con estrellas, catálogo, exportación por recetas y hojas de contacto.
- Recibe las fotos de la cámara por wifi, sin salir de la red local.

Es un proyecto propio e independiente: no usa código, textos ni gráficos de otras aplicaciones de retoque.

**Aún sin probar:** Windows en una PC real, archivos CR3 reales y la conexión con una cámara real.

**Manual del usuario:** `docs/Manual del usuario.pdf`, también en el menú Ayuda de la app. Sale de `docs/manual.html` con `node docs/pdf.mjs`, y sus imágenes con `node docs/capturas.mjs`. Las fotos del manual son CC BY 2.0; sus autores están citados al final.

**App para Mac (Apple Silicon):** descomprime el zip y arrastra «Foto Estudio MX» a Aplicaciones.
**Windows 10 u 11 de 64 bits:** ejecuta el instalador; no pide permisos de administrador.
**Sin instalar:** abre `Foto Estudio MX.html` con doble clic en Chrome, Edge o Safari reciente.
**Construir:** `npm ci` y `node build.mjs`. El resultado queda en `dist/Foto Estudio MX.html`. Los modelos ya vienen en `models/`.
**Motor de la IA:** ejecuta el flujo «Motor de reconstrucción» de GitHub y deja los ejecutables en `desktop/motor/mac/sd-cli` y `desktop/motor/win/sd-cli.exe`.
**Armar la app:** descarga Electron 45.8.2 (darwin-arm64) y ejecuta `python3 desktop/empaquetar.py mac electron.zip salida [rcodesign]`.
**Armar el instalador de Windows:** con Electron win32-x64, `python3 desktop/empaquetar.py win electron.zip salida` y `makensis -DVER=0.8.1 -DAPP=/ruta/salida -DOUT=/ruta/instalador.exe desktop/instalador.nsi`.

- `src/engine.js`, `src/shaders.js`: motor de imagen, independiente de la interfaz.
- `src/analysis.js`: rostros, máscaras y forma. `src/files.js`, `src/tiff.js`, `src/icc.js`: abrir y guardar.
- `src/manual.js`, `src/manualui.js`: corrector, clonado, pinceles y capas.
- `src/geo.js`, `src/lens.js`, `src/curve.js`: encuadre, corrección de lente y curvas.
- `src/library.js`: biblioteca, calificación, comparación y captura en vivo. `src/revision.js`: ojos cerrados y foco. `src/exportar.js`: tamaño, nombre, marca de agua, nitidez y recetas. `src/hoja.js`: hojas de contacto en PDF o JPG.
- `src/color.js`, `src/paneles.js`: puntos de color, tono de piel, niveles, balance e histograma.
- `src/ruido.js`: reducción de ruido con IA en WebGL2. `src/borrador.js`, `src/borrador.worker.js`: borrador con IA.
- `src/sujeto.js`, `src/sujeto.worker.js`: separan a cada persona del fondo.
- `src/negativo.js`: negativos escaneados. `src/unir.worker.js`, `src/unirui.js`: HDR y panorámicas.
- `src/catalogo.js`, `src/xmp.js`: catálogo y palabras clave.
- `src/quitar.js`, `src/relleno.js`, `src/lineas.js`: quitan a una persona, rellenan el fondo y continúan sus líneas rectas. `src/camara.js`: conexión con la cámara. `src/espacio.js`: sRGB, Adobe RGB y Display P3.
- `src/reconstruye.js`: prepara el recorte para el modelo generativo y funde el resultado con la foto. `src/detalle.js`: devuelve a lo reconstruido la textura de la foto. `desktop/ia.cjs`: descarga el modelo, lo comprueba y lo ejecuta. `desktop/modelo.cjs`: revisa que un modelo elegido por la persona sirva. `desktop/ajuste.cjs`: cambia los nombres del ajuste (LoRA) a los que entiende el motor. `test/motor-real.cjs`: prueba la descarga y el motor de verdad. `desktop/borra.dgl`: los pasos del modelo. `.github/workflows/motor.yml`: compila el motor.
- `src/curvaui.js`: editor de curvas, para toda la foto o por capa.
- `src/fondos.js`: fotos de fondo. `src/params.js`: controles y estilos. `src/main.js`: interfaz.
- `desktop/`: ventana de escritorio, icono y empaquetado. `data/lentes.py`: convierte los datos de Lensfun.
- `test/`: pruebas con Chrome y Electron. Necesitan fotos propias en `test/` y `/tmp`, que no se publican.

Reconstrucción con IA (se descarga desde la app; versiones y sumas fijas en `desktop/ia.cjs`):
- FLUX.2 [klein] 4B de Black Forest Labs en GGUF q4_0 y su VAE: https://huggingface.co/manishdashsharma/flux2-klein-4b-gguf (Apache 2.0)
- erase-v1, ajuste para borrar y textos ya calculados: https://huggingface.co/slopshop/erase-v1 (Apache 2.0)
- stable-diffusion.cpp, commit 75c49f8: https://github.com/leejet/stable-diffusion.cpp (MIT)

Modelos, desde https://storage.googleapis.com/mediapipe-models/ :
- face_landmarker/face_landmarker/float16/1/face_landmarker.task
- image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite
- face_detector/blaze_face_full_range/float16/latest/blaze_face_full_range.tflite
- `sujeto.task`: interactive_segmenter_v2/magic_touch/int8/1/interactive_segmentation.task, de la misma dirección (Apache 2.0)
- `ruido.bin`: pesos de `ffdnet_color.pth` (versión v1.0 de https://github.com/cszn/KAIR/releases), pasados a 16 bits con `data/ruido.py`
- `fondo.onnx`: LaMa (`big-lama.pt`, versión `add_big_lama` de https://github.com/Sanster/models/releases), convertido y comprimido con `tools/fondo.py`

## Licencia

Copyright (C) 2026 autores de Foto Estudio MX.

Este programa es software libre: puedes redistribuirlo y modificarlo según los términos de la Licencia Pública General de GNU publicada por la Free Software Foundation, versión 3 o, a tu elección, cualquier versión posterior (`GPL-3.0-or-later`). Se distribuye con la esperanza de que sea útil, pero SIN NINGUNA GARANTÍA. El texto completo está en `LICENSE`.

Cada app de escritorio lleva dentro su código fuente (`licencias/codigo-fuente.zip`), que se arma con `python3 tools/fuentes.py salida.zip`.

Componentes de otros autores, con sus textos en `desktop/licencias/`:

| Componente | Licencia |
| --- | --- |
| MediaPipe Tasks Vision y sus modelos (rostro, segmentación, MagicTouch), Google | Apache 2.0 |
| LaMa, Roman Suvorov y colaboradores, Samsung AI | Apache 2.0 |
| FFDNet de KAIR, Kai Zhang | MIT |
| ONNX Runtime Web, Microsoft | MIT |
| LibRaw 0.22.1 | LGPL 2.1 (la app no usa la opción CDDL, que no es compatible con la GPL) |
| libraw-wasm-nothread | ISC |
| Little CMS | MIT |
| libjpeg, Independent JPEG Group | IJG |
| UTIF y pako | MIT, MIT y Zlib |
| Electron | MIT y otras (`LICENSES.chromium.html`) |
| `data/lentes.json`, adaptado de Lensfun (CC BY-SA 3.0) | CC BY-SA 4.0, como datos aparte |

El código fuente de lo que va compilado en `libraw.wasm` está en `terceros/`. De los modelos de IA se reparten los pesos con licencia libre; sus autores no publican todas las fotos con que los entrenaron.
Las fotos de prueba no se reparten.

## Cámara por wifi

`desktop/ftp.cjs` recibe por FTP, solo dentro de la red local, las fotos que la cámara manda al disparar. Pensado para la Canon EOS R6 Mark II, sin el kit de Canon, cuyas condiciones no permiten publicar su código.

Las fotos JPG y TIFF que traen otro perfil de color, como Adobe RGB o Display P3, ahora se abren con sus colores correctos. En versiones anteriores un TIFF así se leía como sRGB.
