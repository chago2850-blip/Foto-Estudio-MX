// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Une todo en un solo archivo HTML que se abre con doble clic, sin instalar nada.
import {build} from 'esbuild';import fs from 'fs';import {gzipSync} from 'zlib';
const r=await build({entryPoints:['src/main.js'],bundle:true,minify:true,format:'iife',target:'es2022',write:false,define:{VERSION:JSON.stringify(JSON.parse(fs.readFileSync('package.json')).version),'process.env.NODE_ENV':'"production"'}});
const M='node_modules/@mediapipe/tasks-vision/wasm/',L='node_modules/libraw-wasm-nothread/dist/';
const W=await build({entryPoints:['src/borrador.worker.js'],bundle:true,minify:true,format:'iife',target:'es2022',write:false,conditions:['import','browser'],define:{'import.meta.url':'self.location.href'}});
const F={'sujeto.task':'models/sujeto.task','ruido.bin':'models/ruido.bin','fondo.onnx':'models/fondo.onnx','ort.wasm':'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm','vision.js':M+'vision_wasm_internal.js','vision.wasm':M+'vision_wasm_internal.wasm','face.task':'models/face_landmarker.task','detector.tflite':'models/blaze_face_full_range.tflite','seg.tflite':'models/selfie_multiclass_256x256.tflite','raw.js':L+'worker.js','raw.wasm':L+'libraw.wasm','lentes.json':'data/lentes.json','gpl.txt':'LICENSE'};
const U=await build({entryPoints:['src/unir.worker.js'],bundle:true,minify:true,format:'iife',target:'es2022',write:false});
const Y=await build({entryPoints:['src/sujeto.worker.js'],bundle:true,minify:true,format:'iife',target:'es2022',write:false,define:{'import.meta.url':'self.location.href'}});
const R={'sujeto.js':gzipSync(Y.outputFiles[0].contents,{level:9}).toString('base64'),'unir.js':gzipSync(U.outputFiles[0].contents,{level:9}).toString('base64'),'borrador.js':gzipSync(W.outputFiles[0].contents,{level:9}).toString('base64')};for(const k in F)R[k]=gzipSync(fs.readFileSync(F[k]),{level:9}).toString('base64');
const js=('globalThis.__R='+JSON.stringify(R)+';'+r.outputFiles[0].text).replace(/<\/script/g,'<\\/script').replace(/<!--/g,'<\\!--');
let h=fs.readFileSync('src/index.html','utf8').replace('/*CSS*/',()=>fs.readFileSync('src/style.css','utf8')).replace('/*JS*/',()=>js);
fs.mkdirSync('dist',{recursive:true});fs.writeFileSync('dist/Foto Estudio MX.html',h);console.log((h.length/1e6).toFixed(1)+' MB');
