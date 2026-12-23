// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Separa a las personas elegidas de todo lo demás con el modelo MagicTouch, en un hilo aparte
import {InteractiveSegmenter} from '@mediapipe/tasks-vision';
let S;const url=(b,type)=>URL.createObjectURL(new Blob([b],{type}));
self.onmessage=async({data:d})=>{try{if(d.modelo)S=await InteractiveSegmenter.createFromOptions({wasmLoaderPath:url(d.js,'text/javascript'),wasmBinaryPath:url(d.wasm,'application/wasm')},{baseOptions:{modelAssetBuffer:new Uint8Array(d.modelo),delegate:'CPU'}});
 else{S.setImage(d.foto);const m=S.segment(d.trazos.map(t=>({brushMode:t.no?2:1,isCompleted:true,point:t.p.map(([x,y])=>({x,y}))}))),f=m.getAsFloat32Array(),o=new Uint8Array(f.length);for(let i=0;i<o.length;i++)o[i]=255*Math.max(0,Math.min(1,f[i]))+.5;const r={w:m.width,h:m.height,d:o};m.close();return self.postMessage(r,[o.buffer]);}
 self.postMessage({listo:1});}catch(e){self.postMessage({error:String(e?.message||e)});}};
