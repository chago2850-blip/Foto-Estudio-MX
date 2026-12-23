// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Quién es quién: arma los trazos que señalan a las personas de la foto y guarda la máscara que devuelve el modelo.
import {mk,ajenos} from './analysis.js';
let w=null,cola=Promise.resolve();const M=new Map();
const pide=(m,t=[])=>new Promise((ok,no)=>{w.onmessage=e=>e.data.error?no(new Error(e.data.error)):ok(e.data);w.onerror=e=>no(new Error(e.message||'no se pudo iniciar el modelo'));w.postMessage(m,t);});
async function abre(A){if(w)return;const js=A.bytes('vision.js').slice(0),wasm=A.bytes('vision.wasm').slice(0),modelo=await A.lazy('sujeto.task');w=new Worker(await A.lazyUrl('sujeto.js'));try{await pide({js,wasm,modelo},[js,wasm,modelo]);}catch(e){w.terminate();w=null;throw e;}}
export const QUIEN0={mas:[],menos:[]};
// Solo hace falta cuando algo depende de dónde termina la persona
export const usa=(st,n)=>{const g=st.g,q=st.quien||QUIEN0;return!!(q.mas.length+q.menos.length)||n>0&&!!(g.fondoImg||g.desenfoque||g.reemplazo||g.oscurecer||st.layers.some(l=>l.on&&(['persona','fondo'].includes(l.kind)||['persona','fondo'].includes(l.mix?.k))));};
export const clave=(p,st)=>p.file.name+'|'+p.file.size+'|'+p.file.lastModified+JSON.stringify([st.quien||0,p.negK]);
export const dentro=(l,[x,y])=>{const X=[234,454,10,152].map(i=>l[i][0]),Y=[234,454,10,152].map(i=>l[i][1]);return x>Math.min(...X)&&x<Math.max(...X)&&y>Math.min(...Y)&&y<Math.max(...Y);};
export const lista=k=>M.get(k);
// Segmentación directa con los trazos dados, en la misma fila de trabajo
export function marca(A,foto,trazos){const t=cola.then(async()=>{await abre(A);const z=Math.min(1,1024/Math.max(foto.width,foto.height)),W=Math.round(foto.width*z),H=Math.round(foto.height*z),c=mk(W,H),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(foto,0,0,W,H);return pide({foto:g.getImageData(0,0,W,H),trazos});});cola=t.catch(()=>{});return t;}
export function separa(A,foto,caras,seg,st,k){if(M.has(k))return Promise.resolve(M.get(k));const t=cola.then(async()=>{if(M.has(k))return M.get(k);await abre(A);const q=st.quien||QUIEN0,z=Math.min(1,1024/Math.max(foto.width,foto.height)),W=Math.round(foto.width*z),H=Math.round(foto.height*z),c=mk(W,H),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(foto,0,0,W,H);
  const si=[...caras.filter(l=>!q.menos.some(a=>dentro(l,a))).map(l=>({p:[151,9,6,1,17,152].map(i=>[Math.max(.001,Math.min(.999,l[i][0])),Math.max(.001,Math.min(.999,l[i][1]))])})),...q.mas.map(p=>({p:[p]}))],no=q.menos.map(p=>({p:[p],no:true})),solo=!si.length,auto=solo||!seg?[]:ajenos(seg,caras).filter(t=>!q.mas.some(a=>t.some(b=>Math.hypot((a[0]-b[0])*W,a[1]*H-b[1]*H)<W*.06)));
  const r=await pide({foto:g.getImageData(0,0,W,H),trazos:solo?no.map(t=>({p:t.p})):[...si,...auto.map(p=>({p,no:true})),...no]});r.solo=solo;r.menos=[...q.menos,...auto];M.set(k,r);while(M.size>24)M.delete(M.keys().next().value);return r;});cola=t.catch(()=>{});return t;}
