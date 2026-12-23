// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Pinceles: trazos guardados como datos, máscaras y búsqueda de una zona limpia para el corrector.
// Las distancias se miden en alto de foto: x*(ancho/alto), y.
import {mk,boxf} from './analysis.js';
const rd=x=>Math.round(x*1e4)/1e4;
export function simplify(P,r,asp,max=64){const D=(a,b)=>Math.hypot((a[0]-b[0])*asp,a[1]-b[1]);let g=r*.3,o;do{o=[P[0]];for(const p of P)if(D(p,o[o.length-1])>=g)o.push(p);const e=P[P.length-1];if(D(e,o[o.length-1])>g*.2)o.push(e);g*=1.3;}while(o.length>max);return o.map(p=>p.map(rd));}
const segD=(x,y,P)=>{let m=1e9;for(let i=0;i<P.length;i++){const a=P[Math.max(0,i-1)],b=P[i],vx=b[0]-a[0],vy=b[1]-a[1],l=vx*vx+vy*vy,t=l?Math.max(0,Math.min(1,((x-a[0])*vx+(y-a[1])*vy)/l)):0;m=Math.min(m,Math.hypot(x-a[0]-vx*t,y-a[1]-vy*t));}return m;};
// Contorno del trazo, de donde el corrector toma color y luz
export function ring(op,asp){const P=op.p.map(q=>[q[0]*asp,q[1]]),o=[];for(const c of P)for(let i=0;i<16;i++){const a=i/16*2*Math.PI,x=c[0]+Math.cos(a)*op.r*1.28,y=c[1]+Math.sin(a)*op.r*1.28;if(x<0||y<0||x>asp||y>1)continue;if(segD(x,y,P)>=op.r*1.2)o.push([x,y]);}if(!o.length)return[[P[0][0],P[0][1]]];if(o.length<=48)return o;return Array.from({length:48},(_,i)=>o[Math.floor(i*o.length/48)]);}
export function autoSource(cv,op,seg){const W=cv.width,H=cv.height,a=W/H,R=op.r*H,P=op.p.map(q=>[q[0]*W,q[1]*H]);let x0=1e9,y0=1e9,x1=0,y1=0;for(const p of P){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1]);}
 const M=R*6.5+8,bx=Math.max(0,Math.floor(x0-M)),by=Math.max(0,Math.floor(y0-M)),bw=Math.min(W,Math.ceil(x1+M))-bx,bh=Math.min(H,Math.ceil(y1+M))-by,d=cv.getContext('2d').getImageData(bx,by,bw,bh).data;
 const at=(x,y)=>{x=Math.round(x-bx);y=Math.round(y-by);if(x<0||y<0||x>=bw||y>=bh)return null;const i=(y*bw+x)*4;return[d[i],d[i+1],d[i+2]];},sk=(x,y)=>seg?seg.skin[Math.min(seg.h-1,Math.max(0,y/H*seg.h|0))*seg.w+Math.min(seg.w-1,Math.max(0,x/W*seg.w|0))]:0;
 const E=ring(op,a).map(q=>[q[0]*H,q[1]*H]),I=[];for(const p of P.filter((_,i)=>i%Math.max(1,P.length>>3)===0))for(let i=0;i<8;i++)for(const k of [.3,.65,.95])I.push([p[0]+Math.cos(i*.785)*R*k,p[1]+Math.sin(i*.785)*R*k]);
 const inSkin=sk(...P[P.length>>1])>.5,PP=P;let best=null,bs=1e9;for(const k of [2.15,2.6,3.2,4,5,6.2])for(let i=0;i<24;i++){const t=i/24*2*Math.PI,dx=Math.cos(t)*R*k,dy=Math.sin(t)*R*k;if(segD(P[0][0]+dx,P[0][1]+dy,PP)<R*2.05||segD(P[P.length-1][0]+dx,P[P.length-1][1]+dy,PP)<R*2.05)continue;
  let m=[0,0,0],n=0,v=0,bad=0;const df=[];for(const e of E){const p=at(...e),q=at(e[0]+dx,e[1]+dy);if(!p||!q){bad++;continue;}const f=[p[0]-q[0],p[1]-q[1],p[2]-q[2]];df.push(f);n++;}if(bad>E.length*.15||!n)continue;m=[0,1,2].map(j=>df.map(f=>f[j]).sort((a,b)=>a-b)[n>>1]);
  // Ignora el tercio más distinto del contorno: puede tocar pelo, labio o fondo
  const dv=df.map(f=>(f[0]-m[0])**2+(f[1]-m[1])**2+(f[2]-m[2])**2).sort((a,b)=>a-b).slice(0,Math.ceil(n*.67));v=dv.reduce((a,x)=>a+x,0)/dv.length;
  let s=[0,0,0],z=[0,0,0],c=0,out=0;for(const e of I){const q=at(e[0]+dx,e[1]+dy);if(!q){out++;continue;}for(let j=0;j<3;j++){s[j]+=q[j];z[j]+=q[j]*q[j];}c++;if(inSkin&&sk(e[0]+dx,e[1]+dy)<.6)out++;}if(!c)continue;let w=0;for(let j=0;j<3;j++)w+=z[j]/c-(s[j]/c)**2;
  const sc=v*1.5+w*2.5+(m[0]**2+m[1]**2+m[2]**2)*.15+out*120+k*3;if(sc<bs){bs=sc;best=[dx/W,dy/H];}}
 return(best||[R*3/W*(P[0][0]>W/2?-1:1),0]).map(rd);}
// Dibuja un trazo suave dentro de su recuadro
function raster(w,h,s){const R=s.r*h,soft=1-s.h,m=R*(1+soft*.6)+3,X=s.p.map(q=>q[0]*w),Y=s.p.map(q=>q[1]*h),x0=Math.max(0,Math.floor(Math.min(...X)-m)),y0=Math.max(0,Math.floor(Math.min(...Y)-m)),x1=Math.min(w,Math.ceil(Math.max(...X)+m)),y1=Math.min(h,Math.ceil(Math.max(...Y)+m)),bw=x1-x0,bh=y1-y0;if(bw<1||bh<1)return null;
 const c=mk(bw,bh),g=c.getContext('2d',{willReadFrequently:true});g.strokeStyle=g.fillStyle='#fff';g.lineCap=g.lineJoin='round';g.lineWidth=Math.max(1,2*R*(1-soft*.45));g.beginPath();if(X.length===1){g.arc(X[0]-x0,Y[0]-y0,g.lineWidth/2,0,7);g.fill();}else{X.forEach((x,i)=>g.lineTo(x-x0,Y[i]-y0));g.stroke();}
 const d=g.getImageData(0,0,bw,bh).data;let a=new Float32Array(bw*bh);for(let i=0;i<a.length;i++)a[i]=d[i*4+3]/255;const b=Math.round(R*soft*.42);if(b>0)a=boxf(boxf(a,bw,bh,b),bw,bh,b);return{x0,y0,bw,bh,a};}
export function applyStrokes(A,w,h,L,to=1){for(const s of L){const q=raster(w,h,s);if(!q)continue;const o=(s.o??1);for(let y=0;y<q.bh;y++)for(let x=0;x<q.bw;x++){const v=q.a[y*q.bw+x]*o;if(v<.003)continue;const i=(y+q.y0)*w+x+q.x0;A[i]=s.add?A[i]+(to-A[i])*v:A[i]*(1-v);}}return A;}
// Máscara de una capa
export function layerMask(l,sg){const {w,h}=sg,n=w*h,A=base(l,sg);if(l.mix?.k){const B=base({kind:l.mix.k},sg),o=l.mix.op;for(let i=0;i<n;i++)A[i]=o==='suma'?Math.max(A[i],B[i]):o==='resta'?A[i]*(1-B[i]):A[i]*B[i];}
 if(l.inv)for(let i=0;i<n;i++)A[i]=1-A[i];applyStrokes(A,w,h,l.p||[]);return to8(A);}
function base(l,sg){const {w,h}=sg,n=w*h,a=w/h;let A;if(l.kind==='persona')A=Float32Array.from(sg.person);else if(l.kind==='fondo')A=sg.person.map(x=>1-x);else if(l.kind==='piel')A=Float32Array.from(sg.skin);else if(l.kind==='cabello')A=Float32Array.from(sg.hair);else{A=new Float32Array(n);const g=l.geo;
  if(l.kind==='toda')A.fill(1);else if(l.kind==='lineal'&&g){const dx=(g[2]-g[0])*a,dy=g[3]-g[1],q=dx*dx+dy*dy||1e-6;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=Math.max(0,Math.min(1,(((x+.5)/w-g[0])*a*dx+((y+.5)/h-g[1])*dy)/q));A[y*w+x]=1-t*t*(3-2*t);}}
  else if(l.kind==='radial'&&g){const rx=Math.max(.01,Math.abs(g[2]-g[0])),ry=Math.max(.01,Math.abs(g[3]-g[1]));for(let y=0;y<h;y++)for(let x=0;x<w;x++){const t=Math.max(0,Math.min(1,(Math.hypot(((x+.5)/w-g[0])/rx,((y+.5)/h-g[1])/ry)-.55)/.9));A[y*w+x]=1-t*t*(3-2*t);}}}
 return A;}
export const to8=A=>{const o=new Uint8Array(A.length);for(let i=0;i<o.length;i++)o[i]=Math.max(0,Math.min(1,A[i]))*255;return o;};
// Aplica a la segmentación las correcciones hechas a mano
export function fixSeg(sg,paint){if(!paint?.length)return sg;const n=sg.w*sg.h,of=m=>paint.filter(s=>s.m===m),f=(k,m)=>{const L=of(m);return L.length?applyStrokes(Float32Array.from(sg[k]),sg.w,sg.h,L):sg[k];},R=of('res');
 const o={...sg,skin:f('skin','piel'),hair:f('hair','pelo'),person:f('person','per'),keep:R.length?applyStrokes(new Float32Array(n),sg.w,sg.h,R):null};return o;}
export const LAYER0={expo:0,contraste:0,luces:0,sombras:0,temp:0,matiz:0,sat:0,definicion:0,desenf:0,tinte:0,color:'#c98b4a'};
