// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Convierte un negativo escaneado o fotografiado en positivo, según la densidad de la película.
import {mk} from './analysis.js';import {half} from './files.js';
const lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,W=[.2126,.7152,.0722];
const uf=h=>{const e=h>>10&31,m=h&1023;return h&32768?0:e?2**(e-15)*(1+m/1024):m*2**-24;};
export function positivo({canvas,hdr},cfg){const w=canvas.width,h=canvas.height,g=canvas.getContext('2d',{willReadFrequently:true}),d=g.getImageData(0,0,w,h),D=d.data,bn=cfg.tipo==='bn',L8=Float32Array.from({length:256},(_,i)=>lin(i/255));
 // Lee la densidad de cada canal en el centro, sin contar el borde de la película
 const H=[0,1,2].map(()=>new Float64Array(2048)),st=Math.max(1,Math.sqrt(w*h/250000)|0),den=x=>Math.min(2047,Math.max(0,-Math.log10(Math.max(1e-4,x))*512|0));let n=0;
 for(let y=h*.07|0;y<h*.93;y+=st)for(let x=w*.07|0;x<w*.93;x+=st){const i=(y*w+x)*4,c=[L8[D[i]],L8[D[i+1]],L8[D[i+2]]];if(bn)c.fill(c[0]*W[0]+c[1]*W[1]+c[2]*W[2]);for(let j=0;j<3;j++)H[j][den(c[j])]++;n++;}
 const pc=(a,q)=>{let s=0;for(let i=0;i<2048;i++)if((s+=a[i])>=n*q)return i/512;return 4;},lo=[],hi=[],me=[];
 for(let j=0;j<3;j++){const b=cfg.base&&(bn?lin(cfg.base[0])*W[0]+lin(cfg.base[1])*W[1]+lin(cfg.base[2])*W[2]:lin(cfg.base[j]));lo[j]=b?Math.min(-Math.log10(Math.max(1e-4,b)),pc(H[j],.02)):pc(H[j],.004);hi[j]=Math.max(lo[j]+.15,pc(H[j],.996));me[j]=Math.min(.95,Math.max(.05,(pc(H[j],.5)-lo[j])/(hi[j]-lo[j])));}
 // Iguala el tono medio entre canales a la mitad, para no borrar la luz propia de la escena
 const ob=Math.log(.46),gm=me.map(m=>ob/Math.log(m)),gl=Math.min(1.7,Math.max(.65,gm[1])),G=gm.map(x=>Math.min(2,Math.max(.55,gl+(Math.min(1.9,Math.max(.6,x))-gl)*.5))),f=(x,j)=>{const t=Math.max(0,(-Math.log10(Math.max(1e-4,x))-lo[j])/(hi[j]-lo[j]))**G[j];return t<.9?t:.9+(1-Math.exp(-(t-.9)*7))/7*1.05;};
 const c=mk(w,h);let out=null;
 if(hdr){const T=[0,1,2].map(()=>new Uint16Array(32768)),V=new Float32Array(32768);for(let i=0;i<31744;i++){const x=lin(Math.min(1,uf(i)));V[i]=x;if(!bn||T[0])for(let j=0;j<3;j++)T[j][i]=half(f(x,j));}
  const s=hdr.data,o=new Uint16Array(s.length),bnT=bn&&Uint16Array.from({length:65536},(_,i)=>half(f((i/65535)**2.4,0)));for(let i=0;i<s.length;i+=3){if(bn){const y=V[s[i]&32767]*W[0]+V[s[i+1]&32767]*W[1]+V[s[i+2]&32767]*W[2];o[i]=o[i+1]=o[i+2]=bnT[Math.round(y**(1/2.4)*65535)];}else for(let j=0;j<3;j++)o[i+j]=T[j][s[i+j]&32767];}
  out={w:hdr.w,h:hdr.h,data:o};for(let i=0,k=0;i<o.length;i+=3,k+=4)for(let j=0;j<3;j++)D[k+j]=uf(o[i+j])*255+.5;}
 else{const T=[0,1,2].map(j=>Uint8ClampedArray.from({length:256},(_,i)=>f(L8[i],j)*255));for(let i=0;i<D.length;i+=4){if(bn)D[i]=D[i+1]=D[i+2]=f(L8[D[i]]*W[0]+L8[D[i+1]]*W[1]+L8[D[i+2]]*W[2],0)*255;else for(let j=0;j<3;j++)D[i+j]=T[j][D[i+j]];}}
 c.getContext('2d').putImageData(d,0,0);return{canvas:c,hdr:out};}
