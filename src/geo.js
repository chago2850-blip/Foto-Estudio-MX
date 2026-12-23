// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Encuadre: giro de 90°, espejo, enderezado, distorsión y recorte. Mismas cuentas que el shader GEO.
export const GEO0={rot:0,flip:0,ang:0,crop:[0,0,1,1]};
const R2=G=>(G.Wo**2+G.Ho**2)/4;
const mag=(G,x,y)=>{const q=x*x+y*y,m=(1+G.k*q/R2(G))/(G.k>0?1+G.k:1);if(!G.L)return m;const r=Math.sqrt(q)*G.lr,d=G.L;return m*(d[0]+r*(d[1]+r*(d[2]+r*(d[3]+r*d[4]))));};
export function geo(st,W,H,full){const g=st.geo||GEO0,o=g.rot%2,Wo=o?H:W,Ho=o?W:H,a=g.ang*Math.PI/180,sn=Math.abs(Math.sin(a)),cs=Math.cos(a),k=(st.g.dist||0)/100*.25,c=full?[0,0,1,1]:g.crop,ln=st.g.lenteAuto?st.lens:null,L=ln?.d||null;
 const G={W,H,Wo,Ho,a,k,c,L,lr:ln?2/Math.min(W,H)*ln.q:0,px:(st.g.persH||0)/100*.55/Wo,py:(st.g.persV||0)/100*.55/Ho,rot:g.rot,flip:g.flip,s:Math.max(cs+sn*Ho/Wo,cs+sn*Wo/Ho)};
 // Acerca la imagen lo justo para que la corrección no deje bordes vacíos
 if(L||G.px||G.py){const B=[];for(let i=0;i<=16;i++){const t=i/16-.5;B.push([t,-.5],[t,.5],[-.5,t],[.5,t]);}const s0=G.s,fit=z=>B.every(([x,y])=>{let X=x*Wo/z,Y=y*Ho/z;[X,Y]=[X*Math.cos(a)+Y*Math.sin(a),-X*Math.sin(a)+Y*Math.cos(a)];const q=1+X*G.px+Y*G.py;X/=q;Y/=q;const m=mag(G,X,Y);return Math.abs(X*m)<=Wo/2+.01&&Math.abs(Y*m)<=Ho/2+.01;});let lo=s0*.85,hi=s0*(G.px||G.py?3:1.4);for(let i=0;i<22;i++){const z=(lo+hi)/2;fit(z)?hi=z:lo=z;}G.s=hi;}
 G.w=Math.max(1,Math.round(Wo/G.s*c[2]));G.h=Math.max(1,Math.round(Ho/G.s*c[3]));return G;}
export function toSrc(G,[u,v]){let x=G.c[0]+u*G.c[2],y=G.c[1]+v*G.c[3];if(G.flip)x=1-x;x=(x-.5)*G.Wo/G.s;y=(y-.5)*G.Ho/G.s;const c=Math.cos(G.a),s=Math.sin(G.a);[x,y]=[x*c+y*s,-x*s+y*c];const q=1+x*G.px+y*G.py;x/=q;y/=q;const m=mag(G,x,y);x=x*m/G.Wo+.5;y=y*m/G.Ho+.5;
 return G.rot===1?[y,1-x]:G.rot===2?[1-x,1-y]:G.rot===3?[1-y,x]:[x,y];}
export function toOut(G,[u,v]){let [x,y]=G.rot===1?[1-v,u]:G.rot===2?[1-u,1-v]:G.rot===3?[v,1-u]:[u,v];const px=(x-.5)*G.Wo,py=(y-.5)*G.Ho;x=px;y=py;for(let i=0;i<14;i++){const m=mag(G,x,y);x=px/m;y=py/m;}const q=1-x*G.px-y*G.py;x/=q;y/=q;
 const c=Math.cos(G.a),s=Math.sin(G.a);[x,y]=[x*c-y*s,x*s+y*c];x=x*G.s/G.Wo+.5;y=y*G.s/G.Ho+.5;if(G.flip)x=1-x;return[(x-G.c[0])/G.c[2],(y-G.c[1])/G.c[3]];}
// De la imagen con el rostro ya deformado a la foto original
export function unwarp([u,v],ops,asp){let x=u*asp,y=v;for(const o of ops||[]){const a=x-o.x,b=y-o.y;let w=1-(a*a+b*b)/(o.r*o.r);if(w>0){w*=w;x-=(o.dx||0)*w+a*(o.s||0)*w;y-=(o.dy||0)*w+b*(o.s||0)*w;}}return[x/asp,y];}
