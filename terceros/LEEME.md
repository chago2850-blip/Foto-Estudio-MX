# Código fuente de las bibliotecas compiladas dentro de libraw.wasm

La app usa `libraw.wasm` del paquete npm `libraw-wasm-nothread` 1.6.0-nothread.1, sin cambios.
Aquí está el código del que sale, para poder modificarlo y volver a compilarlo con Emscripten:

- `LibRaw-0.22.1.tar.gz`: LibRaw, usado aquí bajo la LGPL 2.1 (no bajo la CDDL). https://github.com/LibRaw/LibRaw
- `Little-CMS-lcms2.19.1.tar.gz`: Little CMS, MIT. https://github.com/mm2/Little-CMS
- `jpegsrc.v9f.tar.gz`: libjpeg del Independent JPEG Group. http://www.ijg.org
- `zlib-v1.3.1.tar.gz`: zlib. https://github.com/madler/zlib
- `libraw-wasm-nothread-…tar.gz`: el puente en C++ y el guion de compilación `compileLibraw.sh`, ISC. https://github.com/garbarok/libraw-wasm-nothread

La versión exacta de libjpeg y zlib la elige la versión de Emscripten con que se compile.

Los demás componentes binarios se usan sin cambios y su código está en:

- MediaPipe Tasks Vision 1.5.0 (Apache 2.0): https://github.com/google-ai-edge/mediapipe
- ONNX Runtime Web 1.31.1 (MIT): https://github.com/microsoft/onnxruntime
- Electron 45.8.2 (MIT y otras): https://github.com/electron/electron
