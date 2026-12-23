// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Detección de rostros, segmentación y máscaras. Todo se ejecuta en la computadora.
import {FaceLandmarker,FaceDetector,ImageSegmenter} from '@mediapipe/tasks-vision';
import {I} from './landmarks.js';
let lmMany,lmOne,det,seg;
export async function init(A){
 const fs={wasmLoaderPath:A.url('vision.js'),wasmBinaryPath:A.url('vision.wasm')},o=n=>({baseOptions:{modelAssetBuffer:new Uint8Array(A.bytes(n)),delegate:'CPU'},runningMode:'IMAGE'});
 lmMany=await FaceLandmarker.createFromOptions(fs,{...o('face.task'),numFaces:12});
 lmOne=await FaceLandmarker.createFromOptions(fs,{...o('face.task'),numFaces:1});
 det=await FaceDetector.createFromOptions(fs,{...o('detector.tflite'),minDetectionConfidence:.5});
 seg=await ImageSegmenter.createFromOptions(fs,{...o('seg.tflite'),outputConfidenceMasks:true,outputCategoryMask:false});
}
export const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const crop=(cv,x,y,w,h,W,H)=>{const c=mk(W,H),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.fillStyle='#808080';g.fillRect(0,0,W,H);g.drawImage(cv,x,y,w,h,0,0,W,H);return c;};
const box=l=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const i of I.oval){const p=l[i];a=Math.min(a,p[0]);c=Math.max(c,p[0]);b=Math.min(b,p[1]);d=Math.max(d,p[1]);}return{x:a,y:b,w:c-a,h:d-b,cx:(a+c)/2,cy:(b+d)/2};};
// Devuelve rostros como listas de 478 [x,y,z] en fracción del ancho/alto de la foto
export function findFaces(cv){
 const W=cv.width,H=cv.height,k=Math.min(1,1280/Math.max(W,H)),sm=crop(cv,0,0,W,H,Math.round(W*k),Math.round(H*k)),cand=[];
 for(const l of lmMany.detect(sm).faceLandmarks){const b=box(l.map(p=>[p.x*W,p.y*H]));cand.push([b.cx,b.cy,Math.max(b.w,b.h)]);}
 for(const d of det.detect(sm).detections){const b=d.boundingBox;cand.push([(b.originX+b.width/2)/k,(b.originY+b.height/2)/k,Math.max(b.width,b.height)/k*1.15]);}
 const out=[];
 for(const [cx,cy,s] of cand){if(out.some(f=>Math.hypot(f.b.cx-cx,f.b.cy-cy)<f.b.w*.5))continue;
  const S=s*1.9,n=Math.round(Math.min(1024,Math.max(256,S))),c=crop(cv,cx-S/2,cy-S/2,S,S,n,n),r=lmOne.detect(c).faceLandmarks[0];if(!r)continue;
  const l=r.map(p=>[(cx-S/2+p.x*S)/W,(cy-S/2+p.y*S)/H,p.z*S/W]),b=box(l.map(p=>[p[0]*W,p[1]*H]));
  if(b.w<24||out.some(f=>Math.hypot(f.b.cx-b.cx,f.b.cy-b.cy)<f.b.w*.5))continue;out.push({l,b});}
 return out.sort((a,b)=>a.b.cx-b.b.cx).map(f=>f.l);
}
export function boxf(s,w,h,r){const n=w*h,t=new Float32Array(n),o=new Float32Array(n);
 for(let y=0;y<h;y++){let a=0,c=0,q=y*w;for(let x=0;x<Math.min(r,w);x++){a+=s[q+x];c++;}for(let x=0;x<w;x++){if(x+r<w){a+=s[q+x+r];c++;}if(x-r-1>=0){a-=s[q+x-r-1];c--;}t[q+x]=a/c;}}
 for(let x=0;x<w;x++){let a=0,c=0;for(let y=0;y<Math.min(r,h);y++){a+=t[y*w+x];c++;}for(let y=0;y<h;y++){if(y+r<h){a+=t[(y+r)*w+x];c++;}if(y-r-1>=0){a-=t[(y-r-1)*w+x];c--;}o[y*w+x]=a/c;}}
 return o;}
// Filtro guiado: ajusta la máscara de baja resolución a los bordes reales de la foto
function guided(g,p,w,h,r,eps){const n=w*h,mg=boxf(g,w,h,r),mp=boxf(p,w,h,r),gg=new Float32Array(n),gp=new Float32Array(n);
 for(let i=0;i<n;i++){gg[i]=g[i]*g[i];gp[i]=g[i]*p[i];}const cg=boxf(gg,w,h,r),cp=boxf(gp,w,h,r),a=gg,b=gp;
 for(let i=0;i<n;i++){a[i]=(cp[i]-mg[i]*mp[i])/(cg[i]-mg[i]*mg[i]+eps);b[i]=mp[i]-a[i]*mg[i];}
 const ma=boxf(a,w,h,r),mb=boxf(b,w,h,r);for(let i=0;i<n;i++)a[i]=Math.min(1,Math.max(0,ma[i]*g[i]+mb[i]));return a;}
function runSeg(c){let r;seg.segment(c,x=>{r={w:x.confidenceMasks[0].width,h:x.confidenceMasks[0].height,m:x.confidenceMasks.map(m=>Float32Array.from(m.getAsFloat32Array()))};});return r;}
const samp=(a,w,h,x,y)=>{x=Math.max(0,Math.min(w-1.001,x));y=Math.max(0,Math.min(h-1.001,y));const i=x|0,j=y|0,u=x-i,v=y-j,k=j*w+i;return(a[k]*(1-u)+a[k+1]*u)*(1-v)+(a[k+w]*(1-u)+a[k+w+1]*u)*v;};
export function segment(cv,faces){
 const W=cv.width,H=cv.height,k=Math.min(1,1280/Math.max(W,H)),w=Math.round(W*k),h=Math.round(H*k),n=w*h,small=crop(cv,0,0,W,H,w,h);
 const px=small.getContext('2d').getImageData(0,0,w,h).data,g=new Float32Array(n);for(let i=0;i<n;i++)g[i]=(px[i*4]*.3+px[i*4+1]*.59+px[i*4+2]*.11)/255;
 const M=[0,1,2].map(()=>new Float32Array(n)); // piel, cabello, persona
 const tiles=[[0,0,w,h,0]];for(const l of faces){const b=box(l.map(p=>[p[0]*w,p[1]*h])),s=Math.max(b.w,b.h)*2.7;if(s<Math.max(w,h)*.95)tiles.push([b.cx-s/2,b.cy-s*.5,s,s,1]);}
 for(const [x0,y0,tw,th,f] of tiles){const r=runSeg(crop(small,x0,y0,tw,th,256,256));
  const T=[new Float32Array(r.w*r.h),r.m[1],new Float32Array(r.w*r.h)];for(let i=0;i<T[0].length;i++){T[0][i]=r.m[2][i]+r.m[3][i];T[2][i]=1-r.m[0][i];}
  for(let y=Math.max(0,Math.ceil(y0));y<Math.min(h,y0+th);y++)for(let x=Math.max(0,Math.ceil(x0));x<Math.min(w,x0+tw);x++){
   const u=(x+.5-x0)/tw,v=(y+.5-y0)/th,e=f?Math.min(1,Math.min(u,v,1-u,1-v)/.14):1,q=y*w+x;
   for(let c=0;c<3;c++)M[c][q]+=(samp(T[c],r.w,r.h,u*r.w-.5,v*r.h-.5)-M[c][q])*e;}}
 const R=Math.max(3,Math.round(Math.max(w,h)*.006));return{w,h,g,px,skin:guided(g,M[0],w,h,R,6e-4),hair:guided(g,M[1],w,h,R,3e-4),person:guided(g,M[2],w,h,R,3e-4)};
}
// ---- Máscaras de rasgos
let tris;function getTris(){if(tris)return tris;const E=FaceLandmarker.FACE_LANDMARKS_TESSELATION;tris=[];for(let i=0;i+2<E.length;i+=3)tris.push([E[i].start,E[i+1].start,E[i+2].start]);return tris;}
const toF=c=>{const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data,o=new Float32Array(c.width*c.height);for(let i=0;i<o.length;i++)o[i]=d[i*4]/255;return o;};
const S=640,NS=256;
function features(l,W,H,sg){
 const P=l.map(p=>[p[0]*W,p[1]*H,p[2]*W]),b=box(P),sz=Math.max(b.w,b.h)*2,x0=b.cx-sz/2,y0=b.cy-sz/2,q=S/sz,L=P.map(p=>[(p[0]-x0)*q,(p[1]-y0)*q]);
 const fw=Math.hypot(P[234][0]-P[454][0],P[234][1]-P[454][1]),u=fw*q;
 const lay=(blur,fn)=>{const c=mk(S,S),g=c.getContext('2d',{willReadFrequently:true});g.fillStyle=g.strokeStyle='#fff';g.lineJoin=g.lineCap='round';fn(g);let a=toF(c);const r=Math.round(blur*u);if(r>0)for(let i=0;i<2;i++)a=boxf(a,S,S,r);return a;};
 const poly=(g,ix,grow=0)=>{g.beginPath();ix.forEach((i,k)=>k?g.lineTo(...L[i]):g.moveTo(...L[i]));g.closePath();g.fill();if(grow){g.lineWidth=grow*u*2;g.stroke();}};
 const line=(g,ix,w)=>{g.beginPath();ix.forEach((i,k)=>k?g.lineTo(...L[i]):g.moveTo(...L[i]));g.lineWidth=w*u;g.stroke();};
 const dot=(g,p,rx,ry=rx,a=0)=>{g.beginPath();g.ellipse(p[0],p[1],rx*u,ry*u,a,0,7);g.fill();};
 const mid=(i,j,t=.5)=>[L[i][0]*(1-t)+L[j][0]*t,L[i][1]*(1-t)+L[j][1]*t];
 const up=[L[10][0]-L[152][0],L[10][1]-L[152][1]],ul=Math.hypot(...up),U=[up[0]/ul,up[1]/ul],ang=Math.atan2(U[0],-U[1]);
 const eyes=lay(.006,g=>{poly(g,I.eyeR);poly(g,I.eyeL);}),lipO=lay(.007,g=>poly(g,I.lipO)),lipI=lay(.005,g=>poly(g,I.lipI)),brows=lay(.012,g=>{poly(g,I.browR);poly(g,I.browL);});
 const excl=lay(.012,g=>{poly(g,I.eyeR,.018);poly(g,I.eyeL,.018);poly(g,I.browR,.012);poly(g,I.browL,.012);poly(g,I.lipO,.012);dot(g,mid(2,98,.62),.028,.018);dot(g,mid(2,327,.62),.028,.018);});
 const ir=lay(.004,g=>{for(const c of [468,473]){let r=0;for(let i=1;i<5;i++)r+=Math.hypot(L[c+i][0]-L[c][0],L[c+i][1]-L[c][1])/4;dot(g,L[c],r/u*.98);}});
 const under=lay(.022,g=>{poly(g,I.underR);poly(g,I.underL);});
 const blush=lay(.075,g=>{dot(g,mid(50,117),.13,.075,ang-.45);dot(g,mid(280,346),.13,.075,ang+.45);});
 const shadow=lay(.02,g=>{poly(g,I.shadowR,.012);poly(g,I.shadowL,.012);});
 const liner=lay(.005,g=>{line(g,I.lidR,.012);line(g,I.lidL,.012);});
 const cont=lay(.04,g=>{line(g,[177,147,205].slice(0,2).concat(187),.05);line(g,[401,376,411],.05);line(g,[58,172,136,150],.05);line(g,[288,397,365,379],.05);line(g,[21,54,103],.05);line(g,[251,284,332],.05);});
 const high=lay(.022,g=>{line(g,[168,6,197,195,5],.025);line(g,[117,111],.035);line(g,[346,340],.035);dot(g,mid(9,151),.09,.05,ang);dot(g,L[199],.045,.03,ang);dot(g,L[0],.02,.008,ang);});
 const f1=new Uint8Array(S*S*4),f2=new Uint8Array(S*S*4),f3=new Uint8Array(S*S*4),st={l:[0,0],h:[0,0],i:[0,0],s:[0,0]};
 for(let i=0;i<S*S;i++){const e=eyes[i],r=Math.min(1,ir[i]*1.15)*e,lp=lipO[i]*(1-lipI[i]),j=i*4;
  f1[j]=255*Math.min(1,excl[i]*1.1);f1[j+1]=255*r;f1[j+2]=255*Math.max(0,e-ir[i]*1.2)*e;f1[j+3]=255*lp;
  f2[j]=255*lipI[i];f2[j+1]=255*under[i]*(1-e);f2[j+2]=255*blush[i];f2[j+3]=255*shadow[i]*(1-e)*(1-brows[i]);
  f3[j]=255*liner[i];f3[j+1]=255*cont[i];f3[j+2]=255*high[i];f3[j+3]=255*brows[i];
  if(i%7===0){const x=((i%S)/q+x0)/W*sg.w|0,y=((i/S|0)/q+y0)/H*sg.h|0;if(x>=0&&y>=0&&x<sg.w&&y<sg.h){const k=y*sg.w+x,v=sg.g[k];if(lp>.8){st.l[0]+=v;st.l[1]++;}if(r>.8){st.i[0]+=v;st.i[1]++;}if(sg.hair[k]>.8){st.h[0]+=v;st.h[1]++;}if(sg.skin[k]>.9&&excl[i]<.05){st.s[0]+=v;st.s[1]++;}}}}
 const av=(a,d)=>a[1]>3?a[0]/a[1]:d;
 // Normales de la malla 3D
 const N=P.map(()=>[0,0,0]),T=getTris();for(const [a,c,d] of T){const e=[0,1,2].map(i=>P[c][i]-P[a][i]),f=[0,1,2].map(i=>P[d][i]-P[a][i]);let m=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];m[2]=-m[2];m[0]=-m[0];m[1]=-m[1];if(m[2]<0)m=m.map(x=>-x);for(const i of [a,c,d])for(let j=0;j<3;j++)N[i][j]+=m[j];}
 const ch=[0,1,2,3].map(()=>new Float32Array(NS*NS)),nk=NS/S;
 for(const t of T){const [A,B,C]=t.map(i=>[L[i][0]*nk,L[i][1]*nk]),ar=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(ar)<1e-6)continue;const n=t.map(i=>{const q=Math.hypot(...N[i])||1;return N[i].map(x=>x/q);});
  for(let y=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1])));y<=Math.min(NS-1,Math.ceil(Math.max(A[1],B[1],C[1])));y++)for(let x=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0])));x<=Math.min(NS-1,Math.ceil(Math.max(A[0],B[0],C[0])));x++){
   const a=((B[0]-x)*(C[1]-y)-(B[1]-y)*(C[0]-x))/ar,c=((C[0]-x)*(A[1]-y)-(C[1]-y)*(A[0]-x))/ar,d=1-a-c;if(a<-.02||c<-.02||d<-.02)continue;const k=y*NS+x;for(let j=0;j<3;j++)ch[j][k]=a*n[0][j]+c*n[1][j]+d*n[2][j];ch[3][k]=1;}}
 // Suaviza y prolonga las normales más allá de la malla para que la luz llegue a orejas y cuello sin corte
 const lv=[.035,.1,.22].map(k=>{const r=Math.max(2,Math.round(u*nk*k));return ch.map(a=>boxf(boxf(a,NS,NS,r),NS,NS,r));}),nn=new Uint8Array(NS*NS*4);
 for(let i=0;i<NS*NS;i++){const v=[0,0,0];let w=0;for(const B of lv){const a=B[3][i],t=(1-w)*Math.min(1,a*a*1.6);if(a<.002)continue;for(let j=0;j<3;j++)v[j]+=B[j][i]/a*t;w+=t;}
  if(w<.002)continue;const q=Math.hypot(...v)||1;for(let j=0;j<3;j++)nn[i*4+j]=127.5+127.5*v[j]/q;const t=Math.min(1,lv[2][3][i]*1.7);nn[i*4+3]=255*t*t*(3-2*t);}
 return{s:S,ns:NS,f1,f2,f3,n:nn,reg:[x0/W,y0/H,sz/W,sz/H],fw:fw/W,b,stats:{uLipL:av(st.l,.4),uHairL:av(st.h,.25),uIrisL:av(st.i,.2),uSkinL:av(st.s,.6)}};
}
export const feats=(sg,faces,W,H)=>faces.map(l=>features(l,W,H,sg));
export function buildMasks(sg,feat,W,H){
 const F=feat.map(f=>({...f})),n=sg.w*sg.h,person=new Uint8Array(n);for(let i=0;i<n;i++)person[i]=255*sg.person[i];
 F.forEach(f=>f.mask=new Uint8Array(n*4));
 for(let y=0;y<sg.h;y++)for(let x=0;x<sg.w;x++){const i=y*sg.w+x,X=(x+.5)/sg.w*W,Y=(y+.5)/sg.h*H;let tot=0;
  const w=F.map(f=>{const d=Math.hypot(X-f.b.cx,(Y-f.b.cy)*(Y>f.b.cy?.6:1))/f.b.h+.05,v=1/d**6;tot+=v;return v;});
  F.forEach((f,j)=>{const o=w[j]/tot,k=i*4;f.mask[k]=255*sg.skin[i]*o;f.mask[k+1]=255*sg.hair[i]*o;f.mask[k+2]=255*(1-(sg.keep?sg.keep[i]:0));f.mask[k+3]=255*o;});}
 return{w:sg.w,h:sg.h,person,faces:F,seg:sg};
}
// Deformaciones del rostro como operaciones locales (coordenadas: x en unidades de alto)
export function shapeOps(l,p,W,H,all=1){
 const a=W/H,P=i=>[l[i][0]*a,l[i][1]],D=(i,j)=>Math.hypot(P(i)[0]-P(j)[0],P(i)[1]-P(j)[1]),f=D(234,454),O=[],v=k=>p[k]/100*all;
 const t=P(10),c=P(152),ul=Math.hypot(t[0]-c[0],t[1]-c[1]),U=[(t[0]-c[0])/ul,(t[1]-c[1])/ul],R=[-U[1],U[0]];
 const mv=(i,r,x,y)=>{const q=P(i);O.push({x:q[0],y:q[1],r:r*f,dx:(R[0]*x+U[0]*y)*f,dy:(R[1]*x+U[1]*y)*f});};
 if(v('ojosT'))for(const [i,j,k] of [[33,133,468],[362,263,473]]){const q=P(k);O.push({x:q[0],y:q[1],r:D(i,j)*1.15,s:.24*v('ojosT')});}
 if(v('cara'))for(const [i,s] of [[234,1],[132,1],[172,1],[454,-1],[361,-1],[397,-1]])mv(i,.34,-s*.026*v('cara'),0);
 if(v('mandibula'))for(const [i,s] of [[172,1],[136,1],[397,-1],[365,-1]])mv(i,.3,-s*.028*v('mandibula'),0);
 if(v('menton'))mv(152,.34,0,-.06*v('menton'));
 if(v('frente'))for(const i of [10,67,297])mv(i,.36,0,.03*v('frente'));
 if(v('narizA'))for(const [i,s] of [[129,1],[358,-1]])mv(i,.13,-s*.028*v('narizA'),0);
 if(v('narizL'))mv(2,.17,0,-.035*v('narizL'));
 if(v('labiosV')){mv(0,.13,0,.02*v('labiosV'));mv(17,.14,0,-.024*v('labiosV'));}
 if(v('sonrisa')){mv(61,.17,-.014*v('sonrisa'),.032*v('sonrisa'));mv(291,.17,.014*v('sonrisa'),.032*v('sonrisa'));}
 // Volumen: empuja hacia afuera el contorno del cabello
 if(v('peloVol')){const C=[(t[0]+c[0])/2,(t[1]+c[1])/2];for(const i of [234,162,54,10,284,389,454]){const q=P(i),d=[q[0]-C[0],q[1]-C[1]],n=Math.hypot(...d),k=i===10?1.42:1.34;O.push({x:C[0]+d[0]*k,y:C[1]+d[1]*k,r:.42*f,dx:d[0]/n*.05*f*v('peloVol'),dy:d[1]/n*.05*f*v('peloVol')});}}
 if(v('cejaA')){mv(105,.17,0,.032*v('cejaA'));mv(334,.17,0,.032*v('cejaA'));}
 return O;}
// Combina la máscara general con la de las personas elegidas: quita cabello y cuerpos ajenos y cierra huecos falsos
export function conSujeto(sg,su){const {w,h,g}=sg,n=w*h,s0=new Float32Array(n);for(let y=0;y<h;y++)for(let x=0;x<w;x++)s0[y*w+x]=samp(su.d,su.w,su.h,(x+.5)/w*su.w-.5,(y+.5)/h*su.h-.5)/255;
 if(su.solo)for(let i=0;i<n;i++)s0[i]=sg.person[i]*(1-s0[i]);
 const L=Math.max(w,h),s=guided(g,s0,w,h,Math.max(2,Math.round(L*.0025)),2e-4),r=Math.max(3,Math.round(L*.01)),ph=new Float32Array(n);for(let i=0;i<n;i++)ph[i]=s[i]*sg.hair[i];const own=boxf(ph,w,h,r),fuera=new Uint8Array(n),vis=new Uint8Array(n),Q=new Int32Array(n),quita=new Uint8Array(n);for(const p of su.menos.flatMap(q=>typeof q[0]==='number'?[q]:q))quita[Math.min(h-1,p[1]*h|0)*w+Math.min(w-1,p[0]*w|0)]=1;
 // Cada zona que quedó fuera es ajena si tiene cabello o piel; si es solo ropa u objetos, puede ser algo que la persona sostiene
 for(let i=0;i<n;i++){if(vis[i]||sg.person[i]<.05||s[i]>.5)continue;let a=0,b=1,m=0,todo=false;Q[0]=i;vis[i]=1;while(a<b){const j=Q[a++],x=j%w;if(quita[j])todo=true;if(sg.hair[j]>.5||sg.skin[j]>.5)m++;for(const k of [x?j-1:-1,x<w-1?j+1:-1,j-w,j+w])if(k>=0&&k<n&&!vis[k]&&sg.person[k]>=.05&&s[k]<=.5){vis[k]=1;Q[b++]=k;}}if(todo||m>b*.1)for(let j=0;j<b;j++)fuera[Q[j]]=1;}
 const person=new Float32Array(n),hair=new Float32Array(n),skin=new Float32Array(n),st=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x);};
 for(let i=0;i<n;i++){const p=sg.person[i],k=fuera[i]?Math.max(s[i],st(.12,.42,own[i])):1;person[i]=s[i]>.5?Math.max(p,st(.5,.8,s[i])):p*k;hair[i]=sg.hair[i]*k;skin[i]=sg.skin[i]*k;}
 // Un hueco encerrado entre personas, donde ningún modelo está seguro de ver fondo, es sombra, ropa o cabello
 vis.fill(0);for(let i=0;i<n;i++){if(vis[i]||person[i]>=.92)continue;let a=0,b=1,orilla=false,m=0;Q[0]=i;vis[i]=1;while(a<b){const j=Q[a++],x=j%w;if(!x||x===w-1||j<w||j>=n-w)orilla=true;m+=Math.max(sg.person[j],s0[j]);for(const k of [x?j-1:-1,x<w-1?j+1:-1,j-w,j+w])if(k>=0&&k<n&&!vis[k]&&person[k]<.92){vis[k]=1;Q[b++]=k;}}if(!orilla&&b<n*.02&&m>b*.35)for(let j=0;j<b;j++)person[Q[j]]=1;}
 return{...sg,person,hair,skin};}
// Cabello que asoma detrás de una cabeza sin pertenecerle: empieza donde ya termina el cráneo, en vez de nacer dentro de él
export function ajenos(sg,faces){const {w,h,hair,skin}=sg,n=w*h,C=faces.map(l=>{const P=i=>[l[i][0]*w,l[i][1]*h],t=P(10),b=P(152),a=P(234),c=P(454),H=Math.hypot(t[0]-b[0],t[1]-b[1]),W=Math.hypot(a[0]-c[0],a[1]-c[1]),U=[(t[0]-b[0])/H,(t[1]-b[1])/H],m=[(a[0]+c[0])/2,(a[1]+c[1])/2],o=((m[0]-b[0])*U[0]+(m[1]-b[1])*U[1]);return{b,H,U,x:(m[0]-b[0])*-U[1]+(m[1]-b[1])*U[0],rx:Math.max(W,H*.7)*.54,ry:H*1.2-o,o};});
 const R=(f,x,y)=>{const dx=x-f.b[0],dy=y-f.b[1],u=dx*f.U[0]+dy*f.U[1]-f.o,v=dx*-f.U[1]+dy*f.U[0]-f.x;return Math.hypot(v/f.rx,u/(u>0?f.ry:f.H));};
 const vis=new Uint8Array(n),Q=new Int32Array(n),out=[];for(let i=0;i<n;i++){if(vis[i]||hair[i]<=.5)continue;let a=0,b=1;Q[0]=i;vis[i]=1;const T=C.map(()=>[0,0]);while(a<b){const j=Q[a++],x=j%w;for(const k of [x?j-1:-1,x<w-1?j+1:-1,j-w,j+w])if(k>=0&&k<n&&!vis[k]&&hair[k]>.5){vis[k]=1;Q[b++]=k;}
   if(j%2===0)for(const d of [-3,3,-3*w,3*w]){const k=j+d;if(k<0||k>=n||skin[k]<.5)continue;const y=j/w|0;C.forEach((f,q)=>{const r=R(f,x,y);if(r<1.25){T[q][0]++;if(r<.93)T[q][1]++;}});break;}}
  const q=T.reduce((m,t,k)=>t[0]>T[m][0]?k:m,0),f=C[q];if(!f||b<n*1e-4)continue;const toca=T[q][0],suyo=T.some((t,k)=>t[1]>C[k].rx*.12);let sr=0,lejos=[];for(let j=0;j<b;j+=3){const r=R(f,Q[j]%w,Q[j]/w|0);sr+=r;if(r>1.06)lejos.push(Q[j]);}sr/=Math.ceil(b/3);
  if(suyo||!toca||b<f.rx*f.rx*.04||sr<1.08||lejos.length*3<b*.45)continue;
  // Tres puntos repartidos a lo largo del cabello ajeno, los más profundos de cada tercio
  const dens=j=>{let s=0;const x=j%w,y=j/w|0,e=Math.max(2,f.rx*.05|0);for(const [dx,dy] of [[e,0],[-e,0],[0,e],[0,-e]]){const X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<w&&Y<h)s+=hair[Y*w+X];}return s;},cx=f.b[0]+f.U[0]*f.o,cy=f.b[1]+f.U[1]*f.o,ang=j=>Math.atan2((j/w|0)-cy,j%w-cx);lejos.sort((x,y)=>ang(x)-ang(y));const p=[];for(let k=0;k<3;k++){let m=-1,g=lejos[0];for(const j of lejos.slice(lejos.length*k/3|0,Math.max(1,lejos.length*(k+1)/3|0))){const d=dens(j);if(d>m){m=d;g=j;}}p.push([(g%w+.5)/w,((g/w|0)+.5)/h]);}out.push(p);}
 return out;}
