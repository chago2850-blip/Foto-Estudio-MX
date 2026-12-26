// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Rellena huecos en un hilo aparte: el modelo LaMa propone el fondo y relleno.js le da la textura de la foto.
import * as ort from 'onnxruntime-web/wasm';import {detalla,teje,vecinos,parecido,ajenos} from './relleno.js';import {busca,limpia,trazos,dibuja} from './lineas.js';
let S;const T=(d,s)=>new ort.Tensor('float32',d,s);
// Cambia de tamaño promediando el área, o interpola si crece. canales intercalados
function escala(s,w,h,W,H,c){const eje=(n,N)=>Array.from({length:N},(_,i)=>{const k=n/N,L=[];if(k>1){const a=i*k,b=(i+1)*k;for(let j=Math.floor(a);j<Math.min(n,Math.ceil(b-1e-9));j++)L.push([j,(Math.min(b,j+1)-Math.max(a,j))/k]);}else{const x=(i+.5)*k-.5,j=Math.floor(x),t=x-j;L.push([Math.max(0,j),1-t],[Math.min(n-1,j+1),t]);}return L;}),X=eje(w,W),Y=eje(h,H),t=new Float32Array(W*h*c),o=new Float32Array(W*H*c);
 for(let y=0;y<h;y++)for(let x=0;x<W;x++)for(const [j,q] of X[x])for(let k=0;k<c;k++)t[(y*W+x)*c+k]+=s[(y*w+j)*c+k]*q;for(let y=0;y<H;y++)for(const [j,q] of Y[y])for(let i=0;i<W*c;i++)o[y*W*c+i]+=t[j*W*c+i]*q;return o;}
// Matrices de la transformada de Fourier que usa el modelo, según el tamaño
function fourier(n,real){const f=real?(n>>1)+1:n,C=new Float32Array(n*f),Z=new Float32Array(n*f),c=new Float32Array(n*f),z=new Float32Array(n*f),e=1/Math.sqrt(n);for(let i=0;i<n;i++)for(let k=0;k<f;k++){const a=2*Math.PI*((i*k)%n)/n,q=k===0||n%2===0&&k===n/2?1:2;C[i*f+k]=Math.cos(a)*e;Z[i*f+k]=Math.sin(a)*e;c[k*n+i]=C[i*f+k]*q;z[k*n+i]=Z[i*f+k]*q;}return{C:T(C,[n,f]),S:T(Z,[n,f]),c:T(c,[f,n]),s:T(z,[f,n])};}
// Una pasada del modelo con el lado largo en L puntos. a: imagen de 0 a 255; m: lo que no debe ver
async function pasada(img,m,w,h,L){const k=Math.min(1,L/Math.max(w,h)),W=Math.max(64,Math.round(w*k/8)*8),H=Math.max(64,Math.round(h*k/8)*8),n=W*H,a=escala(img,w,h,W,H,3),t=Uint8Array.from(escala(m,w,h,W,H,1),v=>v>.02?1:0),x=new Float32Array(n*4);
 for(let i=0;i<n;i++){x[3*n+i]=t[i];if(!t[i])for(let c=0;c<3;c++)x[c*n+i]=a[i*3+c]/255;}const A=fourier(W/8,true),B=fourier(H/8,false),y=(await S.run({x:T(x,[1,4,H,W]),cw:A.C,sw:A.S,ch:B.C,sh:B.S,ic:A.c,is:A.s})).y.data;for(let i=0;i<n;i++)if(t[i])for(let c=0;c<3;c++)a[i*3+c]=y[c*n+i]*255;return{a,W,H};}
// Medio grosor del hueco, en puntos
function grosor(m,w,h){const D=new Int32Array(w*h);let g=0;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(m[i])D[i]=1+Math.min(x?D[i-1]:1e6,y?D[i-w]:1e6);}for(let i=w*h-1;i>=0;i--)if(m[i]){D[i]=Math.min(D[i],1+(i%w<w-1?D[i+1]:1e6),1+(i<w*h-w?D[i+w]:1e6));if(D[i]>g)g=D[i];}return g;}
async function rellena(d){const {img,hueco,veto,tapa,w,h}=d,N=w*h,k=Math.min(1,768/Math.max(w,h)),W=Math.max(64,Math.round(w*k/8)*8),H=Math.max(64,Math.round(h*k/8)*8),caben=m=>Uint8Array.from(escala(m,w,h,W,H,1),v=>v>.02?1:0),h0=caben(hueco),v0=caben(veto),mezcla=(m,g)=>{const o=Uint8Array.from(img);for(let i=0;i<N;i++)if(m[i])for(let c=0;c<3;c++)o[i*3+c]=Math.max(0,Math.min(255,g[i*3+c]+.5));return o;};
 // Hueco grande. Si lo que propone el modelo se parece a la foto, como unos azulejos o una pared, se respeta: se tejen las
 // superficies con trozos reales y se vuelven a trazar sus líneas. Si no, solo guía dónde va cada cosa y el resto lo pone la foto.
 let ve=img;const m=tapa?Uint8Array.from(hueco,(x,i)=>x||tapa[i]?1:0):hueco,vt=m===hueco?veto:Uint8Array.from(veto,(x,i)=>x||tapa[i]?1:0),va=x=>self.postMessage({va:x});
 if(grosor(h0,W,H)>22){const una=async L=>{const p=await pasada(img,m,w,h,L);return mezcla(m,escala(p.a,p.W,p.H,w,h,3));};ve=await una(384);va(.4);const X=escala(ve,w,h,W,H,3),V=vecinos(X,h0,v0,W,H);
  if(V&&parecido(V)<32){const S=busca(X,h0,v0,W,H),q=limpia(X,S,h0,W,H),tz=trazos(S,W,H),aj=ajenos(q,h0,W,H),g=mezcla(hueco,escala(q,W,H,w,h,3)),o=teje({foto:img,base:g,hueco,veto:vt,w,h},{chica:q,W,H,h0,v0:v0.map((x,i)=>x|tz[i]|aj[i])},x=>va(.45+.45*x),true);if(o)return dibuja(o,img,S,hueco,vt,w,h,W,H);}
  ve=await una(256);va(.55);const o=teje({foto:img,base:mezcla(hueco,ve),hueco,veto:vt,w,h},{chica:escala(ve,w,h,W,H,3),W,H,h0,v0},x=>va(.55+.4*x));if(o)return o;}
 else if(tapa){const p=await pasada(img,m,w,h,384);ve=mezcla(m,escala(p.a,p.W,p.H,w,h,3));self.postMessage({va:.25});}
 // Hueco delgado: el modelo lo resuelve casi a tamaño real
 const {a}=await pasada(ve,hueco,w,h,768);self.postMessage({va:.8});return detalla({foto:img,base:mezcla(hueco,escala(a,W,H,w,h,3)),hueco,veto,w,h},{chica:a,W,H,h0,v0});}
self.onmessage=async({data:d})=>{try{if(d.wasm){ort.env.wasm.wasmBinary=d.wasm;ort.env.wasm.numThreads=1;ort.env.logLevel='error';S=await ort.InferenceSession.create(new Uint8Array(d.modelo),{executionProviders:['wasm']});return self.postMessage({listo:1});}
 self.postMessage({out:await rellena(d)});}catch(e){self.postMessage({error:String(e?.message||e)});}};
