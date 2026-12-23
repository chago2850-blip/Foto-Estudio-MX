// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Revisión asistida: mide si los ojos están abiertos y si el rostro está enfocado
import {findFaces,mk} from './analysis.js';
const EYES=[[33,133,[[159,145],[158,153],[160,144]]],[263,362,[[386,374],[385,380],[387,373]]]];
export const CERRADO=.17,BORROSO=.035;
export function review(cv){const W=cv.width,H=cv.height,F=findFaces(cv),D=(a,b)=>Math.hypot((a[0]-b[0])*W,(a[1]-b[1])*H);
 const R=F.map(l=>{const fw=D(l[234],l[454]),e=EYES.map(([a,b,v])=>{const w=D(l[a],l[b]);return{w,o:v.reduce((s,[p,q])=>s+D(l[p],l[q]),0)/v.length/Math.max(1,w),c:[(l[a][0]+l[b][0])/2*W,(l[a][1]+l[b][1])/2*H]};});
  // De perfil, un ojo se ve angosto: cuenta solo el que se ve completo
  const m=Math.max(e[0].w,e[1].w),U=e.filter(x=>x.w>m*.6),open=Math.max(...U.map(x=>x.o));let f=null;if(m>=20)f=Math.max(...U.map(x=>sharp(cv,x.c,x.w)));return{fw,open,f};});
 const big=Math.max(0,...R.map(r=>r.fw)),G=R.filter(r=>r.fw>big*.45);return{n:R.length,ojos:G.filter(r=>r.open<CERRADO).length,foco:G.length&&G.every(r=>r.f!==null&&r.f<BORROSO)?1:0,det:G.map(r=>[+r.open.toFixed(3),r.f===null?null:+r.f.toFixed(4)])};}
// Nitidez del ojo: cuánto detalle fino hay respecto al contraste, a tamaño normalizado
function sharp(cv,[x,y],w){const s=w*1.7,n=96,c=mk(n,n),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(cv,x-s/2,y-s/2,s,s,0,0,n,n);const d=g.getImageData(0,0,n,n).data,Y=new Float32Array(n*n);let m=0;for(let i=0;i<Y.length;i++){Y[i]=(d[i*4]*.3+d[i*4+1]*.59+d[i*4+2]*.11)/255;m+=Y[i];}m/=Y.length;let v=0,q=0,k=0;for(let j=2;j<n-2;j++)for(let i=2;i<n-2;i++){const p=j*n+i,l=4*Y[p]-Y[p-2]-Y[p+2]-Y[p-2*n]-Y[p+2*n];q+=l*l;v+=(Y[p]-m)**2;k++;}return q/Math.max(v,k*.0004)/4;}
