// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Borrador con IA: recorta la zona pintada, la rellena con el modelo y devuelve un parche con bordes suaves.
import {mk} from './analysis.js';
let w=null,cola=Promise.resolve();
const pide=(m,t)=>new Promise((ok,no)=>{w.onmessage=e=>e.data.error?no(new Error(e.data.error)):ok(e.data);w.onerror=e=>no(new Error(e.message||'No se pudo iniciar el borrador'));w.postMessage(m,t);});
async function abre(A){if(w)return;w=new Worker(await A.lazyUrl('borrador.js'));try{const a=await A.lazy('ort.wasm'),b=await A.lazy('fondo.onnx');await pide({wasm:a,modelo:b});}catch(e){w.terminate();w=null;throw e;}}
const trazo=(g,o,W,H,x0,y0,k,q)=>{g.lineCap=g.lineJoin='round';g.lineWidth=2*o.r*H*k*q;g.beginPath();const P=o.p.map(a=>[(a[0]*W-x0)*k,(a[1]*H-y0)*k]);if(P.length===1)P.push([P[0][0]+.01,P[0][1]]);P.forEach(a=>g.lineTo(...a));g.stroke();};
// Relleno con textura: el modelo propone y relleno.js le da detalle. Devuelve RGB intercalado
const pasa=(d,avisa)=>new Promise((ok,no)=>{w.onmessage=e=>e.data.error?no(new Error(e.data.error)):e.data.va!==undefined?avisa?.(e.data.va):ok(e.data.out);w.onerror=e=>no(new Error(e.message||'falló el relleno'));w.postMessage(d,[d.img.buffer]);});
export function modelo(A,d,avisa){const t=cola.then(async()=>{await abre(A);return pasa(d,avisa);});cola=t.catch(()=>{});return t;}
// foto: lienzo completo. previos: parches ya aplicados, para que uno nuevo pueda ir encima
export function borrar(A,foto,o,previos=[]){const t=cola.then(async()=>{await abre(A);const W=foto.width,H=foto.height,R=o.r*H,X=o.p.map(q=>q[0]*W),Y=o.p.map(q=>q[1]*H);let a=Math.min(...X)-R,b=Math.min(...Y)-R,c=Math.max(...X)+R,d=Math.max(...Y)+R;const m=Math.max(72,Math.max(c-a,d-b)*.75);
  const x0=Math.max(0,Math.floor(a-m)),y0=Math.max(0,Math.floor(b-m)),x1=Math.min(W,Math.ceil(c+m)),y1=Math.min(H,Math.ceil(d+m)),cw=x1-x0,ch=y1-y0,k=Math.min(1,1024/Math.max(cw,ch)),w1=Math.max(8,Math.round(cw*k)),h1=Math.max(8,Math.round(ch*k));
  const cv=mk(w1,h1),g=cv.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(foto,x0,y0,cw,ch,0,0,w1,h1);for(const p of previos)if(p.c)g.drawImage(p.c,(p.box[0]*W-x0)*k,(p.box[1]*H-y0)*k,p.box[2]*W*k,p.box[3]*H*k);
  const mc=mk(w1,h1),mg=mc.getContext('2d',{willReadFrequently:true});mg.strokeStyle='#fff';trazo(mg,o,W,H,x0,y0,k,1.12);const I=g.getImageData(0,0,w1,h1),D=I.data,M=mg.getImageData(0,0,w1,h1).data,n=w1*h1,img=new Uint8Array(n*3),hueco=new Uint8Array(n);for(let i=0;i<n;i++){for(let c=0;c<3;c++)img[i*3+c]=D[i*4+c];hueco[i]=M[i*4+3]>30?1:0;}
  const out=await pasa({img,hueco,veto:new Uint8Array(n),w:w1,h:h1});
  // Solo se guarda la zona pintada; el resto queda transparente
  const bx=Math.max(0,Math.floor((a-R*.2-x0)*k)-3),by=Math.max(0,Math.floor((b-R*.2-y0)*k)-3),bw=Math.min(w1,Math.ceil((c+R*.2-x0)*k)+3)-bx,bh=Math.min(h1,Math.ceil((d+R*.2-y0)*k)+3)-by;for(let i=0;i<n;i++){for(let c=0;c<3;c++)D[i*4+c]=out[i*3+c];}
  mg.clearRect(0,0,w1,h1);const pasos=5;mg.globalAlpha=1;for(let i=0;i<pasos;i++){mg.globalCompositeOperation='source-over';mg.globalAlpha=1/(pasos-i);trazo(mg,o,W,H,x0,y0,k,1.09-.1*i/(pasos-1));}const S=mg.getImageData(0,0,w1,h1).data;for(let i=0;i<n;i++)D[i*4+3]=S[i*4+3];
  const pc=mk(bw,bh);pc.getContext('2d').putImageData(I,-bx,-by);return{c:pc,box:[(x0+bx/k)/W,(y0+by/k)/H,bw/k/W,bh/k/H]};});cola=t.catch(()=>{});return t;}
