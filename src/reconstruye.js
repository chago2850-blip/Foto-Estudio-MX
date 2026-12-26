// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Quitar persona con reconstrucción: prepara el recorte para el modelo generativo y funde lo que devuelve con la foto.
import {mk} from './analysis.js';import {dilata} from './relleno.js';import {mascara} from './quitar.js';import {parecidos,pon} from './detalle.js';
const AREA=.5*1048576;
// Zona de trabajo: la persona con su alrededor, a unos 0.5 Mpx y con lados múltiplos de 16. a..d, en puntos de la foto
export function encuadre([a,b,c,d],W,H,area=AREA){const m=Math.max(c-a,d-b)*.35+16,lado=(p,q,L)=>{const n=Math.min(L,Math.max(q-p+2*m,448)),o=Math.max(0,Math.min(L-n,(p+q-n)/2));return[o,n];};let [x,w]=lado(a,c,W),[y,h]=lado(b,d,H);
 // Un recorte muy alargado le quita contexto al modelo
 const ancha=(o,n,q,L)=>{if(n>=q)return[o,n];const t=Math.min(L,q);return[Math.max(0,Math.min(L-t,o-(t-n)/2)),t];};[x,w]=ancha(x,w,h*.6,W);[y,h]=ancha(y,h,w*.6,H);const k=Math.min(1,Math.sqrt(area/(w*h))),r=v=>Math.max(16,Math.round(v*k/16)*16);return{x,y,w,h,W:r(w),H:r(h)};}
const lee=(c,w,h)=>c.getContext('2d',{willReadFrequently:true}).getImageData(0,0,w,h);
const lienzo=(w,h)=>{const c=mk(w,h),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';return[c,g];};
// Reparte hacia dentro del hueco los valores conocidos de alrededor (n canales, peso p)
export function difunde(v,p,w,h,n){if(w<2&&h<2||!p.some(x=>x<.999))return v;const W=w+1>>1,H=h+1>>1,V=new Float32Array(W*H*n),P=new Float32Array(W*H);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,j=(y>>1)*W+(x>>1);P[j]+=p[i];for(let c=0;c<n;c++)V[j*n+c]+=v[i*n+c]*p[i];}
 for(let j=0;j<W*H;j++)if(P[j]){for(let c=0;c<n;c++)V[j*n+c]/=P[j];P[j]=Math.min(1,P[j]);}
 if(W===w&&H===h)return v;const B=difunde(V,P,W,H,n),o=new Float32Array(v.length);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,u=Math.max(0,Math.min(W-1,(x-.5)/2)),t=Math.max(0,Math.min(H-1,(y-.5)/2)),a=u|0,b=t|0,a1=Math.min(W-1,a+1),b1=Math.min(H-1,b+1),fx=u-a,fy=t-b;for(let c=0;c<n;c++){const z=(B[(b*W+a)*n+c]*(1-fx)+B[(b*W+a1)*n+c]*fx)*(1-fy)+(B[(b1*W+a)*n+c]*(1-fx)+B[(b1*W+a1)*n+c]*fx)*fy;o[i*n+c]=v[i*n+c]*p[i]+z*(1-p[i]);}}return o;}
// genera(fotos,avisa): recibe los tres PNG {foto,oculta,chica} y la semilla, y devuelve el PNG reconstruido
export async function reconstruye(foto,sel,extra,previos,semilla,genera,avisa){const {w,h}=sel,n=w*h,W=foto.width,H=foto.height,M=mascara(sel,extra);let a=w,b=h,c=-1,d=-1;for(let i=0;i<n;i++)if(M[i]){const x=i%w,y=i/w|0;a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,y);d=y;}if(c<0)throw new Error('no hay nadie seleccionado');
 // El borde se agranda para llevarse tirantes, cabello suelto y contornos, pero sin tocar el rostro de los demás ni lo marcado con «Conservar»
 const L=Math.max(c-a,d-b),r=Math.max(3,Math.round(.02*L+.006*Math.max(w,h))),chico=dilata(M,null,w,h,Math.max(1,Math.round(r*.25))),B=dilata(M,null,w,h,r),guarda=mascara({w,h,d:new Uint8Array(n)},extra.map(o=>({...o,no:!o.no})));
 for(let i=0;i<n;i++){if(!B[i]||M[i])continue;const x=(i%w+.5)/w,y=((i/w|0)+.5)/h;if(guarda[i]||!chico[i]&&(sel.rostros||[]).some(q=>((x-q.x)/q.a)**2+((y-q.y)/q.b)**2<1))B[i]=0;}
 const e=encuadre([(a-r)*W/w,(b-r)*H/h,(c+r+1)*W/w,(d+r+1)*H/h],W,H),[c0,g0]=lienzo(e.W,e.H);g0.drawImage(foto,e.x,e.y,e.w,e.h,0,0,e.W,e.H);
 const pega=(g,k,q)=>{for(const p of previos)if(p.c)g.drawImage(p.c,(p.box[0]*W-e.x)*k,(p.box[1]*H-e.y)*q,p.box[2]*W*k,p.box[3]*H*q);};pega(g0,e.W/e.w,e.H/e.h);
 const [s,gs]=lienzo(w,h),I=gs.createImageData(w,h);for(let i=0;i<n;i++)I.data[i*4+3]=B[i]*255;gs.putImageData(I,0,0);const lleva=(A,Z)=>{const [t,g]=lienzo(A,Z);g.drawImage(s,e.x*w/W,e.y*h/H,e.w*w/W,e.h*h/H,0,0,A,Z);return lee(t,A,Z).data;};
 const m=lleva(e.W,e.H),O=lee(c0,e.W,e.H),[c1,g1]=lienzo(e.W,e.H),[c2,g2]=lienzo(e.W/16,e.H/16),K=g2.createImageData(e.W/16,e.H/16);for(let i=3;i<K.data.length;i+=4)K.data[i]=255;
 // El modelo no ve a la persona, sino los colores de alrededor difuminados: con un gris liso a veces lo copiaba
 const N=e.W*e.H,v=new Float32Array(N*3),p=new Float32Array(N);for(let i=0;i<N;i++){if(m[i*4+3]>8){const j=((i/e.W|0)>>4)*(e.W/16)+(i%e.W>>4);K.data[j*4]=K.data[j*4+1]=K.data[j*4+2]=255;continue;}p[i]=1;for(let c=0;c<3;c++)v[i*3+c]=O.data[i*4+c];}
 // Una de cada tres versiones sí usa gris, para que salgan más distintas entre sí
 const gris=semilla%3===0,F=difunde(v,p,e.W,e.H,3),T=new ImageData(new Uint8ClampedArray(O.data),e.W,e.H);for(let i=0;i<N;i++)if(!p[i])for(let c=0;c<3;c++)T.data[i*4+c]=gris?128:F[i*3+c];g1.putImageData(T,0,0);g2.putImageData(K,0,0);
 const png=async c=>new Uint8Array(await(c.convertToBlob?c.convertToBlob({type:'image/png'}):new Promise(ok=>c.toBlob(ok,'image/png'))).then(x=>x.arrayBuffer())),sale=await genera({foto:await png(c0),oculta:await png(c1),chica:await png(c2),semilla},avisa),R=await createImageBitmap(new Blob([sale],{type:'image/png'}));if(R.width!==e.W||R.height!==e.H)throw new Error('el modelo devolvió otro tamaño');
 return funde(foto,e,pega,lleva,O.data,R,m);}
// Iguala el tono con el de alrededor, sube a la resolución de la foto, agrega grano y suaviza la unión
function funde(foto,e,pega,lleva,O,R,m){const [cg,gg]=lienzo(e.W,e.H);gg.drawImage(R,0,0);const G=lee(cg,e.W,e.H),N=e.W*e.H,q=8,qw=Math.ceil(e.W/q),qh=Math.ceil(e.H/q),D=new Float32Array(qw*qh*3),P=new Float32Array(qw*qh);
 for(let i=0;i<N;i++){if(m[i*4+3]>10)continue;const j=((i/e.W|0)/q|0)*qw+(i%e.W/q|0);P[j]++;for(let c=0;c<3;c++)D[j*3+c]+=O[i*4+c]-G.data[i*4+c];}
 for(let j=0;j<qw*qh;j++)if(P[j]>q*q*.6){for(let c=0;c<3;c++)D[j*3+c]=Math.max(-24,Math.min(24,D[j*3+c]/P[j]));P[j]=1;}else{P[j]=0;D[j*3]=D[j*3+1]=D[j*3+2]=0;}
 const F=difunde(D,P,qw,qh,3);for(let i=0;i<N;i++){const u=Math.max(0,Math.min(qw-1,(i%e.W+.5)/q-.5)),t=Math.max(0,Math.min(qh-1,((i/e.W|0)+.5)/q-.5)),a=u|0,b=t|0,a1=Math.min(qw-1,a+1),b1=Math.min(qh-1,b+1),x=u-a,y=t-b;for(let c=0;c<3;c++)G.data[i*4+c]+=(F[(b*qw+a)*3+c]*(1-x)+F[(b*qw+a1)*3+c]*x)*(1-y)+(F[(b1*qw+a)*3+c]*(1-x)+F[(b1*qw+a1)*3+c]*x)*y;}gg.putImageData(G,0,0);
 const k=Math.min(1,2400/Math.max(e.w,e.h)),w1=Math.max(e.W,Math.round(e.w*k)),h1=Math.max(e.H,Math.round(e.h*k)),[cf,gf]=lienzo(w1,h1);gf.drawImage(foto,e.x,e.y,e.w,e.h,0,0,w1,h1);pega(gf,w1/e.w,h1/e.h);const f=lee(cf,w1,h1).data,[cs,gz]=lienzo(w1,h1);gz.drawImage(cg,0,0,w1,h1);const Z=lee(cs,w1,h1),z=Z.data,ms=lleva(w1,h1);
 // Detalle: lo reconstruido es más chico que la foto; la textura fina se toma de lugares parecidos
 if(w1>e.W*1.15){const zona=new Uint8Array(N);for(let i=0;i<N;i++)zona[i]=m[i*4+3]>8?1:0;const V=parecidos(G.data,O,zona,e.W,e.H);if(V){const [co,go]=lienzo(e.W,e.H);go.putImageData(new ImageData(new Uint8ClampedArray(O),e.W,e.H),0,0);const [ca,ga]=lienzo(w1,h1);ga.drawImage(co,0,0,w1,h1);for(let i=0;i<w1*h1;i++)z[i*4+3]=ms[i*4+3]>2?255:0;pon(z,f,lee(ca,w1,h1).data,V,e.W,e.H,w1,h1);}}
 // Grano: el de las partes lisas de la foto menos el que ya trae lo reconstruido
 const grano=(d,dentro)=>{const v=[];for(let y=2;y<h1-2;y+=3)for(let x=2;x<w1-2;x+=3){const i=(y*w1+x)*4;if((ms[i+3]>100)!==dentro)continue;v.push(Math.abs(d[i+1]*4-d[i-3]-d[i+5]-d[i+1-w1*4]-d[i+1+w1*4]));}v.sort((a,b)=>a-b);return v.length?v[v.length*.3|0]/.385/4.47:0;},gr=Math.min(8,Math.sqrt(Math.max(0,grano(f,false)**2-grano(z,true)**2)));
 let sem=7;const az=()=>(sem=Math.imul(sem^sem>>>15,2246822519)+0x9e3779b9|0,(sem>>>0)/4294967296);let a=w1,b=h1,c=-1,d=-1;const radio=Math.max(1.5,w1/e.W*2);
 const [cm,gm]=lienzo(w1,h1),J=gm.createImageData(w1,h1);for(let i=0;i<w1*h1;i++)J.data[i*4+3]=ms[i*4+3];gm.putImageData(J,0,0);const [cb,gb]=lienzo(w1,h1);gb.filter=`blur(${radio}px)`;gb.drawImage(cm,0,0);const bl=lee(cb,w1,h1).data;
 for(let i=0;i<w1*h1;i++){const al=Math.max(0,Math.min(255,(bl[i*4+3]-20)*1.35));z[i*4+3]=al;if(!al)continue;const x=i%w1,y=i/w1|0;a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,y);d=y;if(gr>.3){const t=(az()+az()+az()-1.5)*2*gr;for(let c=0;c<3;c++)z[i*4+c]+=t;}}
 const bw=c-a+1,bh=d-b+1,pc=mk(bw,bh);pc.getContext('2d').putImageData(Z,-a,-b);return{c:pc,box:[(e.x+a*e.w/w1)/foto.width,(e.y+b*e.h/h1)/foto.height,bw*e.w/w1/foto.width,bh*e.h/h1/foto.height]};}
