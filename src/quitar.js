// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Quitar a una persona: la selecciona con un clic, calcula el hueco y lo rellena con el fondo.
import {mk} from './analysis.js';import {marca,dentro} from './sujeto.js';import {modelo} from './borrador.js';import {dilata} from './relleno.js';
const PC=[151,9,6,1,17,152],cl=x=>Math.max(.001,Math.min(.999,x)),puntos=l=>PC.map(i=>[cl(l[i][0]),cl(l[i][1])]);
// clics: [{p:[x,y],no}]. Devuelve la máscara de esa persona, sin las de junto
export async function elige(A,foto,caras,clics,persona=null){const si=clics.filter(c=>!c.no),no=clics.filter(c=>c.no),base=[...si,...no].map(c=>({p:[c.p],no:c.no}));let suyas=caras.filter(l=>si.some(c=>dentro(l,c.p)));
 let r=null;if(!suyas.length){r=await marca(A,foto,base);const en=l=>{const x=(l[1][0]*r.w)|0,y=(l[1][1]*r.h)|0;return r.d[Math.min(r.h-1,Math.max(0,y))*r.w+Math.min(r.w-1,Math.max(0,x))]>110;},K=caras.filter(l=>en(l)&&!no.some(c=>dentro(l,c.p)));
  // Si el clic en el cuerpo abarcó varias caras, es de la que queda más arriba de él
  const d=l=>{const f=Math.abs(l[454][0]-l[234][0]),c=si[0].p;return Math.abs(l[1][0]-c[0])/f+Math.max(0,l[1][1]-c[1])*foto.height/foto.width/f*3+Math.max(0,c[1]-l[1][1])*foto.height/foto.width/f*.25;};if(K.length)suyas=[K.reduce((a,b)=>d(b)<d(a)?b:a)];}
 const otras=caras.filter(l=>!suyas.includes(l)&&!si.some(c=>dentro(l,c.p)));if(suyas.length||otras.length||!r)r=await marca(A,foto,[...suyas.map(l=>({p:puntos(l)})),...otras.map(l=>({p:puntos(l),no:true})),...base]);
 const sel=suelto(r,si.map(c=>c.p)),{w,h}=r,n=w*h,pe=new Uint8Array(n);if(persona)for(let y=0;y<h;y++)for(let x=0;x<w;x++)pe[y*w+x]=255*persona.d[Math.min(persona.h-1,y*persona.h/h|0)*persona.w+Math.min(persona.w-1,x*persona.w/w|0)];
 // Las demás personas se separan aparte: así una mano que toca o abraza a quien se quita se queda en la foto
 let area=0;for(const x of sel)if(x>127)area++;const cerca=dilata(Uint8Array.from(sel,x=>x>90?1:0),null,w,h,Math.max(3,Math.round(Math.max(w,h)*.006))),C=zonas(Uint8Array.from(pe,(x,i)=>x>150&&!cerca[i]?1:0),w,h),con=z=>otras.some(l=>z.id[Math.min(h-1,Math.max(0,l[1][1]*h|0))*w+Math.min(w-1,Math.max(0,l[1][0]*w|0))]===z.k);
 const nucleos=C.filter(z=>z.n>area*.05&&!con(z)).sort((a,b)=>b.n-a.n).slice(0,5).map(z=>({p:[z.centro.map(cl)]})),quien=si.map(c=>({p:[c.p],no:true})),ot=[...otras.map(l=>({p:puntos(l)})),...no.map(c=>({p:[c.p]})),...nucleos];let resto=new Uint8Array(n);
 if(ot.length){const q=await marca(A,foto,[...ot,...suyas.map(l=>({p:puntos(l),no:true})),...quien]);if(q.w===w&&q.h===h)resto=q.d;}
 // El separador a veces toma una cortina o un mueble por otra persona: solo cuenta donde de verdad hay gente
 if(persona){const hay=dilata(Uint8Array.from(pe,x=>x>110?1:0),null,w,h,Math.max(2,Math.round(Math.max(w,h)*.004)));for(let i=0;i<n;i++)if(!hay[i])resto[i]=0;}
 const d=new Uint8Array(n);let v=0;for(let i=0;i<n;i++){d[i]=sel[i]>=resto[i]?sel[i]:0;if(d[i]>127)v++;}if(v<area*.35){d.set(sel);resto.fill(0);}
 // Un brazo o un pie que quedó suelto y no es de nadie más también es de esta persona
 for(const z of C)if(z.n<area*.25&&z.n>area*.002){let t=0,q=0;for(let i=0;i<n;i++)if(z.id[i]===z.k){q+=resto[i]>90;const x=i%w;if(x&&cerca[i-1]||x<w-1&&cerca[i+1]||i>=w&&cerca[i-w]||i<n-w&&cerca[i+w])t++;}if(t>2&&q<z.n*.2)for(let i=0;i<n;i++)if((z.id[i]===z.k||cerca[i]&&pe[i]>150)&&resto[i]<90)d[i]=Math.max(d[i],pe[i]);}
 afina(foto,d,resto,w,h);sueltas(d,resto,pe,w,h,[...otras.map(l=>l[1]),...no.map(c=>c.p)]);
 return{w,h,d,resto,pe,cabezas:!suyas.length?cabeza(d,w,h):suyas.map(l=>({x:(l[234][0]+l[454][0])/2,y:(l[10][1]+l[152][1])/2,r:Math.hypot((l[10][0]-l[152][0])*w,(l[10][1]-l[152][1])*h)/h}))};}
// Sin rostro a la vista, la cabeza es la parte alta de una figura de pie
function cabeza(d,w,h){let a=w,b=h,c=-1,e=-1;for(let i=0;i<w*h;i++)if(d[i]>90){const x=i%w,y=i/w|0;a=Math.min(a,x);c=Math.max(c,x);b=Math.min(b,y);e=y;}const H=e-b;if(c<0||H<(c-a)*1.5)return[];let s=0,n=0;for(let y=b;y<b+H*.14;y++)for(let x=a;x<=c;x++)if(d[y*w+x]>90){s+=x;n++;}return n?[{x:s/n/w,y:(b+H*.07)/h,r:H*.14/h}]:[];}
// Lo que queda de otra persona sin unión con ella, como la mano que abrazaba por detrás, también se quita
function sueltas(d,resto,pe,w,h,quedan){const n=w*h,M=Uint8Array.from(d,x=>x>90?1:0),cerca=dilata(M,null,w,h,Math.max(3,Math.round(Math.max(w,h)*.005))),Z=zonas(Uint8Array.from(resto,(x,i)=>!M[i]&&(x>110||pe[i]>150)?1:0),w,h);if(!Z.length)return;let area=0;for(const x of M)area+=x;
 const id=Z[0].id,toca=new Set(),fijas=new Set(quedan.map(([x,y])=>id[Math.min(h-1,Math.max(0,y*h|0))*w+Math.min(w-1,Math.max(0,x*w|0))]));for(let i=0;i<n;i++)if(id[i]&&cerca[i])toca.add(id[i]);const fuera=new Set(Z.filter(z=>toca.has(z.k)&&!fijas.has(z.k)&&z.n<area*.08).map(z=>z.k));if(!fuera.size)return;for(let i=0;i<n;i++)if(fuera.has(id[i])){d[i]=255;resto[i]=0;}}
// Donde dos personas se tocan, reparte los puntos del filo por color, como la mezclilla que asoma entre los dedos
function afina(foto,d,resto,w,h){const c=mk(w,h),g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(foto,0,0,w,h);const I=g.getImageData(0,0,w,h).data,n=w*h,A=Uint8Array.from(d,x=>x>90?1:0),B=Uint8Array.from(resto,(x,i)=>x>110&&!A[i]?1:0),q=Math.max(2,Math.round(Math.max(w,h)*.004)),da=dilata(A,null,w,h,q),db=dilata(B,null,w,h,q),R=q*3,no=Uint8Array.from(A,x=>x?0:1),nb=Uint8Array.from(B,x=>x?0:1),ia=dilata(no,null,w,h,1),ib=dilata(nb,null,w,h,1),L=[];
 for(let i=0;i<n;i++){if(!(da[i]&&db[i])||!(A[i]||B[i]))continue;const x=i%w,y=i/w|0,s=[[0,0,0,0,0],[0,0,0,0,0]];for(let b=-R;b<=R;b++)for(let a=-R;a<=R;a++){const u=x+a,v=y+b;if(u<0||v<0||u>=w||v>=h)continue;const j=v*w+u,k=A[j]&&!ia[j]?0:B[j]&&!ib[j]?1:-1;if(k<0)continue;const p=1/(1+a*a+b*b),t=s[k];for(let z=0;z<3;z++){t[z]+=I[j*4+z]*p;}t[3]+=p;t[4]++;}
  if(s[0][4]<8||s[1][4]<8)continue;let e=0,f=0,m=0;for(let z=0;z<3;z++){const a=s[0][z]/s[0][3],b=s[1][z]/s[1][3];e+=(I[i*4+z]-a)**2;f+=(I[i*4+z]-b)**2;m+=(a-b)**2;}if(m<1200)continue;if(e<f*.6&&!A[i])L.push([i,1]);else if(f<e*.35&&!B[i])L.push([i,0]);}
 for(const [i,a] of L){if(a){d[i]=255;resto[i]=0;}else{d[i]=0;resto[i]=255;}}
 // Alisa el filo: cada punto sigue a la mayoría de sus vecinos
 const q0=Uint8Array.from(d,x=>x>90?1:0);for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(!da[i]||!db[i])continue;let s=0;for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++)s+=q0[i+b*w+a];if(s>=6&&!q0[i]){d[i]=255;resto[i]=0;}else if(s<=3&&q0[i]){d[i]=0;resto[i]=255;}}}
// Zonas unidas de una máscara, con su punto más interior
function zonas(M,w,h){const n=w*h,id=new Int32Array(n),st=new Int32Array(n),D=new Int32Array(n),C=[];for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(M[i])D[i]=1+Math.min(x?D[i-1]:0,y?D[i-w]:0);}for(let i=n-1;i>=0;i--)if(M[i])D[i]=Math.min(D[i],1+(i%w<w-1?D[i+1]:0),1+(i<n-w?D[i+w]:0));
 for(let i=0;i<n;i++){if(id[i]||!M[i])continue;const c={k:C.length+1,n:0,id,m:0,centro:null};C.push(c);let t=0;st[t++]=i;id[i]=c.k;while(t){const q=st[--t],x=q%w;c.n++;if(D[q]>c.m){c.m=D[q];c.centro=[(x+.5)/w,((q/w|0)+.5)/h];}for(const [j,o] of [[q-1,x>0],[q+1,x<w-1],[q-w,q>=w],[q+w,q<n-w]])if(o&&!id[j]&&M[j]){id[j]=c.k;st[t++]=j;}}}return C;}
// Conserva la zona del clic y las partes cercanas que quedaron separadas, como una pierna detrás de una silla
function suelto({w,h,d},P){const n=w*h,id=new Int32Array(n),C=[null],st=new Int32Array(n);for(let i=0;i<n;i++){if(id[i]||d[i]<100)continue;const c={n:0,a:w,b:h,c:0,d:0},k=C.length;C.push(c);let t=0;st[t++]=i;id[i]=k;while(t){const q=st[--t],x=q%w,y=q/w|0;c.n++;if(x<c.a)c.a=x;if(x>c.c)c.c=x;if(y<c.b)c.b=y;if(y>c.d)c.d=y;for(const [j,o] of [[q-1,x>0],[q+1,x<w-1],[q-w,y>0],[q+w,y<h-1]])if(o&&!id[j]&&d[j]>=100){id[j]=k;st[t++]=j;}}}
 const ok=new Set();for(const [x,y] of P){const X=x*w|0,Y=y*h|0;let m=0,b=1e9;for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){const u=X+i,v=Y+j;if(u<0||v<0||u>=w||v>=h)continue;const k=id[v*w+u],e=i*i+j*j;if(k&&e<b){b=e;m=k;}}if(m)ok.add(m);}
 for(const k of [...ok]){const c=C[k],ex=(c.c-c.a)*.12,ey=(c.d-c.b)*.12;C.forEach((q,j)=>{if(q&&q.n>c.n*.015&&q.a>c.a-ex&&q.c<c.c+ex&&q.b>c.b-ey&&q.d<c.d+ey)ok.add(j);});}
 const o=new Uint8Array(n);for(let i=0;i<n;i++)if(d[i]>=20){let k=id[i];if(!k)for(const j of [i-1,i+1,i-w,i+w,i-2,i+2,i-2*w,i+2*w])if(id[j]){k=id[j];break;}if(ok.has(k))o[i]=d[i];}return o;}
export const vacia=m=>!m.d.some(x=>x>127);
// Lo que se va a quitar: la persona elegida más o menos lo pintado a mano
export function mascara(sel,extra){const {w,h}=sel,M=Uint8Array.from(sel.d,x=>x>90?1:0);for(const o of extra){const c=mk(w,h),g=c.getContext('2d',{willReadFrequently:true});g.lineCap=g.lineJoin='round';g.lineWidth=2*o.r*h;g.beginPath();o.p.forEach(q=>g.lineTo(q[0]*w,q[1]*h));if(o.p.length===1)g.lineTo(o.p[0][0]*w+.01,o.p[0][1]*h);g.stroke();const u=g.getImageData(0,0,w,h).data;for(let i=0;i<w*h;i++)if(u[i*4+3]>127)M[i]=o.no?0:1;}return M;}
// sel: máscara; extra: zonas pintadas a mano (sombras) {p,r,no}; margen: cuánto se agranda el borde
export async function rellena(A,foto,sel,extra,previos,avisa,margen=1){const {w,h}=sel,n=w*h,M=mascara(sel,extra),caja=B=>{let a=w,b=h,c=-1,d=-1;for(let i=0;i<n;i++)if(B[i]){const x=i%w,y=i/w|0;if(x<a)a=x;if(x>c)c=x;if(y<b)b=y;if(y>d)d=y;}return[a,b,c,d];},[a,b,c,d]=caja(M);if(c<0)throw new Error('no hay nadie seleccionado');
 const L=Math.max(c-a,d-b),r=Math.max(3,Math.round(Math.min(.02*L+2,.012*Math.max(w,h))*margen)),otros=mascara({w,h,d:sel.resto.map((x,i)=>x>110&&!M[i]?255:0)},extra.map(o=>({...o,no:!o.no}))),junto=dilata(M,null,w,h,r),gente=Uint8Array.from(otros,(x,i)=>(x||sel.pe?.[i]>150&&!junto[i])&&!M[i]?1:0);
 // El borde se agranda para no dejar contorno, y más en la cabeza, por el cabello suelto y los adornos
 const gr=dilata(M,null,w,h,r);for(const q of sel.cabezas||[]){const R=q.r*.95,m=Math.round(q.r*h*.16);if(m<=r)continue;const C=new Uint8Array(n);for(let i=0;i<n;i++)if(M[i]&&Math.hypot((i%w/w-q.x)*w/h,(i/w|0)/h-q.y)<R)C[i]=1;const g=dilata(C,null,w,h,m);for(let i=0;i<n;i++)gr[i]|=g[i];}
 // Un hueco rodeado por otra persona, como una mano en su cintura, se rellena con ella; los demás, con el fondo
 const fondo=new Uint8Array(n),dentroDe=[];for(const z of zonas(M,w,h)){const Z=Uint8Array.from(z.id,x=>x===z.k?1:0),q=dilata(Z,null,w,h,3);let t=0,g=0;for(let i=0;i<n;i++)if(q[i]&&!M[i]){t++;g+=gente[i];}if(t&&g>t*.6)dentroDe.push(dilata(Z,null,w,h,Math.max(2,Math.round(r*.6))));else for(let i=0;i<n;i++)if(Z[i])fondo[i]=1;}
 const cerca=dilata(fondo,null,w,h,Math.round(Math.max(r,...(sel.cabezas||[]).map(q=>q.r*h*.16)))),ancho=dilata(fondo,null,w,h,r*14),H=Uint8Array.from(gr,(x,i)=>x&&cerca[i]&&!gente[i]?1:0),todo=Uint8Array.from(M),P=[];
 for(const B of dentroDe)for(let i=0;i<n;i++)todo[i]|=B[i];
 const T=[];if(fondo.some(x=>x))T.push([H,gente,Uint8Array.from(gente,(x,i)=>x&&ancho[i]?1:0),.6]);for(const B of dentroDe)T.push([B,new Uint8Array(n),null,1.2]);
 for(const [i,[B,veto,tapa,mg]] of T.entries())P.push(await parche(A,foto,{w,h,B,veto,tapa,todo,mg,caja:caja(B)},[...previos,...P],x=>avisa?.((i+x)/T.length)));
 if(P.length===1)return P[0];
 // Junta todos en un solo parche, a la resolución del más fino
 const W=foto.width,X0=Math.min(...P.map(p=>p.box[0])),Y0=Math.min(...P.map(p=>p.box[1])),X1=Math.max(...P.map(p=>p.box[0]+p.box[2])),Y1=Math.max(...P.map(p=>p.box[1]+p.box[3])),k=Math.min(Math.max(...P.map(p=>p.c.width/p.box[2])),2600/Math.max(X1-X0,(Y1-Y0)*foto.height/W)),e=k*foto.height/W,o=mk(Math.round((X1-X0)*k),Math.round((Y1-Y0)*e)),g=o.getContext('2d');g.imageSmoothingQuality='high';for(const p of P)g.drawImage(p.c,(p.box[0]-X0)*k,(p.box[1]-Y0)*e,p.box[2]*k,p.box[3]*e);return{c:o,box:[X0,Y0,X1-X0,Y1-Y0]};}
// Rellena la zona B. veto: de donde no se copia textura. tapa: lo que el modelo no debe ver. todo: lo que se quita en total
async function parche(A,foto,{w,h,B,veto,tapa,todo,mg,caja:[a,b,c,d]},previos,avisa){const W=foto.width,H=foto.height,fx=W/w,fy=H/h;a=Math.max(0,a-1);b=Math.max(0,b-1);c=Math.min(w,c+2);d=Math.min(h,d+2);
 const m=Math.max(c-a,d-b)*mg+8,x0=Math.max(0,Math.floor((a-m)*fx)),y0=Math.max(0,Math.floor((b-m)*fy)),x1=Math.min(W,Math.ceil((c+m)*fx)),y1=Math.min(H,Math.ceil((d+m)*fy)),cw=x1-x0,ch=y1-y0,k=Math.min(1,1600/Math.max(cw,ch)),w1=Math.round(cw*k),h1=Math.round(ch*k);
 const cv=mk(w1,h1),g=cv.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(foto,x0,y0,cw,ch,0,0,w1,h1);for(const p of previos)if(p.c)g.drawImage(p.c,(p.box[0]*W-x0)*k,(p.box[1]*H-y0)*k,p.box[2]*W*k,p.box[3]*H*k);
 const lleva=X=>{const s=mk(w,h),q=s.getContext('2d'),I=q.createImageData(w,h);for(let i=0;i<w*h;i++)I.data[i*4+3]=X[i]*255;q.putImageData(I,0,0);const t=mk(w1,h1),e=t.getContext('2d',{willReadFrequently:true});e.imageSmoothingQuality='high';e.drawImage(s,x0/fx,y0/fy,cw/fx,ch/fy,0,0,w1,h1);const u=e.getImageData(0,0,w1,h1).data;return Uint8Array.from({length:w1*h1},(_,i)=>u[i*4+3]);};
 // Lo que se quita en otra zona tampoco se muestra al modelo, salvo que ya se haya rellenado
 const Hs=lleva(B),Vs=lleva(Uint8Array.from(veto,(x,i)=>x||todo[i]&&!B[i]?1:0)),Ts=lleva(Uint8Array.from(todo,(x,i)=>tapa?.[i]||x&&!B[i]?1:0)),I=g.getImageData(0,0,w1,h1),D=I.data,n=w1*h1,img=new Uint8Array(n*3),hueco=new Uint8Array(n),V=new Uint8Array(n),tp=new Uint8Array(n);for(let i=0;i<n;i++){for(let c=0;c<3;c++)img[i*3+c]=D[i*4+c];hueco[i]=Hs[i]>20?1:0;V[i]=Vs[i]>100?1:0;tp[i]=Ts[i]>100&&!hueco[i]?1:0;}
 const out=await modelo(A,{img,hueco,veto:V,tapa:tp.some(x=>x)?tp:null,w:w1,h:h1},avisa);
 for(let i=0;i<n;i++){D[i*4]=out[i*3];D[i*4+1]=out[i*3+1];D[i*4+2]=out[i*3+2];D[i*4+3]=Math.min(255,Hs[i]*1.15);}
 const bx=Math.max(0,Math.floor((a*fx-x0)*k)-2),by=Math.max(0,Math.floor((b*fy-y0)*k)-2),bw=Math.min(w1,Math.ceil((c*fx-x0)*k)+2)-bx,bh=Math.min(h1,Math.ceil((d*fy-y0)*k)+2)-by,pc=mk(bw,bh);pc.getContext('2d').putImageData(I,-bx,-by);return{c:pc,box:[(x0+bx/k)/W,(y0+by/k)/H,bw/k/W,bh/k/H]};}
