// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Detalle fino para el hueco que rellenó la IA. El modelo trabaja en pequeño; aquí se busca, para cada punto, la parte
// de la foto que más se le parece y se copia solo su textura fina, sin su color. Las formas y colores siguen siendo los del modelo.
// foto y base: RGB intercalado en grande. chica: lo mismo en el tamaño del modelo, con el hueco ya rellenado
export function vecinos(chica,h0,v0,W,H){const R=3,N=W*H,mal=dilata(h0,v0,W,H,R),ok=[],tar=[],ti=new Int32Array(N).fill(-1);let sem=12345;const rnd=n=>{sem=(sem*1103515245+12345)&0x7fffffff;return sem%n;};
 for(let y=R;y<H-R;y++)for(let x=R;x<W-R;x++){const i=y*W+x;if(!mal[i])ok.push(i);if(h0[i]){ti[i]=tar.length;tar.push(i);}}if(ok.length<400||!tar.length)return null;
 const n=tar.length,F=new Int32Array(n),D=new Float32Array(n),X=chica,dist=(t,s,max)=>{let d=0;for(let j=-R;j<=R;j++){let a=(t+j*W-R)*3,b=(s+j*W-R)*3;for(let i=0;i<(2*R+1)*3;i++){const e=X[a++]-X[b++];d+=e*e;}if(d>=max)return d;}return d;};
 for(let i=0;i<n;i++){F[i]=ok[rnd(ok.length)];D[i]=dist(tar[i],F[i],1e12);}
 for(let it=0;it<5;it++){const rev=it&1,s1=rev?1:-1;for(let z=0;z<n;z++){const i=rev?n-1-z:z,t=tar[i];let b=F[i],d=D[i];const prueba=s=>{if(s===b||s<0||s>=N||mal[s])return;const v=dist(t,s,d);if(v<d){d=v;b=s;}},a=ti[t+s1],c=ti[t+s1*W];if(a>=0)prueba(F[a]-s1);if(c>=0)prueba(F[c]-s1*W);
   for(let r=Math.max(W,H);r>=1;r>>=1){const x=b%W+rnd(2*r+1)-r,y=(b/W|0)+rnd(2*r+1)-r;if(x>=R&&y>=R&&x<W-R&&y<H-R)prueba(y*W+x);}F[i]=b;D[i]=d;}}
 return{F,D,ti};}
// Qué tan parecida a la foto es la propuesta del modelo: 0 es idéntica
export function parecido(V){const s=Float32Array.from(V.D).sort();return s[s.length>>1]/147;}
export function detalla({foto,base,hueco,veto,w,h},{chica,W,H,h0,v0}){const V=vecinos(chica,h0,v0,W,H);if(!V)return base;const {F,D,ti}=V,k=w/W;
 const r=Math.max(1,Math.round(k*.8)),S=suave(foto,w,h,r),o=Uint8Array.from(base),fz=k<1.3?.5:1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;if(!hueco[p])continue;const t=Math.min(H-1,y/k|0)*W+Math.min(W-1,x/k|0),i=ti[t];if(i<0)continue;const s=F[i],X=Math.round(x+(s%W-t%W)*k),Y=Math.round(y+((s/W|0)-(t/W|0))*k);if(X<0||Y<0||X>=w||Y>=h)continue;const q=Y*w+X;if(hueco[q]||veto[q])continue;const g=fz*Math.exp(-D[i]/147/900);const e=(.3*(foto[q*3]-S[q*3])+.59*(foto[q*3+1]-S[q*3+1])+.11*(foto[q*3+2]-S[q*3+2]))*g;for(let c=0;c<3;c++)o[p*3+c]=Math.max(0,Math.min(255,base[p*3+c]+e+.5));}
 return o;}
// Para huecos grandes: teje el relleno con trozos reales de la foto. El modelo solo guía dónde va cada cosa, así que lo copiado
// conserva su nitidez. Va de lo pequeño a lo grande, prefiere lo cercano (más si está a la misma altura) y evita repetir un trozo.
export function teje({foto,base,hueco,veto,w,h},{chica,W:W0,H:H0,h0,v0},avisa,fiel){const R=4,GUIA=fiel?[1.5,1.5]:[0,.3,1,2],ITS=[4,5,8,20],m=(2*R+1)**2*3,LE=6000*m,AL=20000*m,RE=30*m;let sem=12345;const rnd=n=>{sem=(sem*1103515245+12345)&0x7fffffff;return(sem>>8)%n;};
 const mitad=q=>{const W=q.W>>1,H=q.H>>1,a=new Float32Array(W*H*3),h=new Uint8Array(W*H),v=new Uint8Array(W*H);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x,j=2*y*q.W+2*x,J=[j,j+1,j+q.W,j+q.W+1];h[i]=J.some(k=>q.h[k])?1:0;v[i]=J.some(k=>q.v[k])?1:0;for(let c=0;c<3;c++)a[i*3+c]=(q.a[J[0]*3+c]+q.a[J[1]*3+c]+q.a[J[2]*3+c]+q.a[J[3]*3+c])/4;}return{W,H,a,h,v};};
 const nivel=(q,prev,guia,its)=>{const {W,H,a,h:h0,v:v0}=q,N=W*H,mal=dilata(h0,v0,W,H,R),zona=dilata(h0,null,W,H,R),ok=[],tar=[],ti=new Int32Array(N).fill(-1);for(let y=R;y<H-R;y++)for(let x=R;x<W-R;x++){const i=y*W+x;if(!mal[i])ok.push(i);if(zona[i]){ti[i]=tar.length;tar.push(i);}}
  const n=tar.length;if(ok.length<60||!n)return prev;const F=new Int32Array(n),D=new Float32Array(n),X=Float32Array.from(a),peso=guia*m/3,bw=(W>>2)+1,oc=new Int32Array(bw*((H>>2)+1)),bl=s=>((s/W|0)>>2)*bw+((s%W)>>2),usa=(B,mio)=>RE*Math.max(0,(oc[B]-mio)/16-1);
  for(let i=0;i<n;i++){F[i]=ok[rnd(ok.length)];if(prev){const t=tar[i],x=t%W,y=t/W|0,z=prev.ti[Math.min(prev.H-1,y>>1)*prev.W+Math.min(prev.W-1,x>>1)];if(z>=0){const f=prev.F[z],s=((f/prev.W|0)*2+(y&1))*W+(f%prev.W)*2+(x&1);if(s<N&&!mal[s])F[i]=s;}}oc[bl(F[i])]++;}
  const G=[];for(let j=-R;j<=R;j++)for(let u=-R;u<=R;u++)G.push([j*W+u,Math.exp(-(j*j+u*u)/4)]);
  const voto=()=>{const S=new Float64Array(N*4),so=Float32Array.from(D).sort(),sg=Math.max(100,so[so.length*.75|0]*.5);for(let i=0;i<n;i++){const q=Math.exp(-Math.min(60,D[i]/sg))+1e-20,t=tar[i],s=F[i];for(const [e,p] of G){const T=t+e;if(!h0[T])continue;const o=(s+e)*3,z=q*p;S[T*4]+=X[o]*z;S[T*4+1]+=X[o+1]*z;S[T*4+2]+=X[o+2]*z;S[T*4+3]+=z;}}for(const i of tar)if(h0[i]&&S[i*4+3]>0)for(let c=0;c<3;c++)X[i*3+c]=S[i*4+c]/S[i*4+3];};
  if(prev)voto();
  const dist=(t,s,max)=>{let d=0;for(let c=0;c<3;c++){const e=a[t*3+c]-a[s*3+c];d+=e*e;}const ex=(t%W-s%W)/W,ey=((t/W|0)-(s/W|0))/W;d=d*peso+LE*ex*ex+AL*ey*ey;for(let j=-R;j<=R&&d<max;j++){let p=(t+j*W-R)*3,q=(s+j*W-R)*3;for(let i=0;i<(2*R+1)*3;i++){const e=X[p++]-X[q++];d+=e*e;}}return d;};
  for(let g=0;g<its;g++){for(let i=0;i<n;i++)D[i]=dist(tar[i],F[i],1e12)+usa(bl(F[i]),0);
   for(let it=0;it<(g||prev?3:12);it++){const rev=it&1,s1=rev?1:-1;for(let z=0;z<n;z++){const i=rev?n-1-z:z,t=tar[i];let b=F[i],d=D[i];const prueba=s=>{if(s===b||s<0||s>=N||mal[s])return;const B=bl(s),Q=bl(b),v=dist(t,s,d)+usa(B,B===Q?1:0);if(v<d){oc[Q]--;oc[B]++;d=v;b=s;}},A=ti[t+s1],C=ti[t+s1*W];if(A>=0)prueba(F[A]-s1);if(C>=0)prueba(F[C]-s1*W);for(let r=prev?16:Math.max(W,H);r>=1;r>>=1){const x=b%W+rnd(2*r+1)-r,y=(b/W|0)+rnd(2*r+1)-r;if(x>=R&&y>=R&&x<W-R&&y<H-R)prueba(y*W+x);}F[i]=b;D[i]=d;}}voto();}
  return{W,H,F,ti};};
 const Q=[{W:W0,H:H0,a:chica,h:h0,v:v0}];while(Q.length<GUIA.length&&Math.min(Q.at(-1).W,Q.at(-1).H)>=80)Q.push(mitad(Q.at(-1)));let r=null;for(let l=Q.length-1;l>=0;l--){r=nivel(Q[l],r,GUIA[l],ITS[l]);avisa?.(1-l/Q.length);if(!r&&!l)return null;}
 // En grande se copia directo de la foto, fundiendo los cuatro destinos vecinos
 const {W,H,F,ti}=r;if(W!==W0)return null;const P=fiel?suave(chica,W,H,R):null,kx=w/W,ky=h/H,o=Uint8Array.from(base);for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;if(!hueco[p])continue;const fx=(x+.5)/kx-.5,fy=(y+.5)/ky-.5,x0=Math.floor(fx),y0=Math.floor(fy);let a=0,b=0,c=0,q=0;for(let j=0;j<2;j++)for(let i=0;i<2;i++){const u=x0+i,v=y0+j;if(u<0||v<0||u>=W||v>=H)continue;const z=ti[v*W+u];if(z<0)continue;const f=F[z],sx=Math.round(x+(f%W-u)*kx),sy=Math.round(y+((f/W|0)-v)*ky);if(sx<0||sy<0||sx>=w||sy>=h)continue;const s=sy*w+sx;if(hueco[s]||veto[s])continue;const e=(i?fx-x0:1-fx+x0)*(j?fy-y0:1-fy+y0)+1e-3;let da=0,db=0,dc=0;
  // Con una propuesta fiel, cada trozo toma la luz y el color de donde queda. Si nada en la foto se le parece, se deja la propuesta
  if(P){const t=(v*W+u)*3,g=f*3;da=P[t]-P[g];db=P[t+1]-P[g+1];dc=P[t+2]-P[g+2];if(Math.max(Math.abs(da),Math.abs(db),Math.abs(dc))>60){a+=base[p*3]*e;b+=base[p*3+1]*e;c+=base[p*3+2]*e;q+=e;continue;}}
  a+=(foto[s*3]+da)*e;b+=(foto[s*3+1]+db)*e;c+=(foto[s*3+2]+dc)*e;q+=e;}if(q){const L=v=>Math.max(0,Math.min(255,v/q+.5));o[p*3]=L(a);o[p*3+1]=L(b);o[p*3+2]=L(c);}}
 return fiel?o:iguala(o,base,hueco,w,h,Math.round(20*kx));}
// Los trozos copiados traen la luz de su lugar: aquí toman la del sitio donde quedan, sin tocar su detalle
function iguala(o,guia,hueco,w,h,r){const g=suave(suave(guia,w,h,r),w,h,r),t=suave(suave(o,w,h,r),w,h,r),lim=v=>Math.max(-40,Math.min(40,v*.9));for(let i=0;i<w*h;i++)if(hueco[i]){const j=i*3;for(let c=0;c<3;c++)o[j+c]=Math.max(0,Math.min(255,o[j+c]+lim(g[j+c]-t[j+c])+.5));}return o;}
function dilata(H,V,w,h,r){const a=new Uint8Array(w*h),o=new Uint8Array(w*h);for(let y=0;y<h;y++){let u=-1e9;for(let x=0;x<w;x++){if(H[y*w+x]||V?.[y*w+x])u=x;if(x-u<=r)a[y*w+x]=1;}u=1e9;for(let x=w-1;x>=0;x--){if(H[y*w+x]||V?.[y*w+x])u=x;if(u-x<=r)a[y*w+x]=1;}}
 for(let x=0;x<w;x++){let u=-1e9;for(let y=0;y<h;y++){if(a[y*w+x])u=y;if(y-u<=r)o[y*w+x]=1;}u=1e9;for(let y=h-1;y>=0;y--){if(a[y*w+x])u=y;if(u-y<=r)o[y*w+x]=1;}}return o;}
function suave(S,w,h,r=2){const a=new Float32Array(S.length),o=new Float32Array(S.length),n=2*r+1;for(let c=0;c<3;c++){for(let y=0;y<h;y++){let s=0;const f=y*w;for(let i=-r;i<=r;i++)s+=S[(f+Math.max(0,Math.min(w-1,i)))*3+c];for(let x=0;x<w;x++){a[(f+x)*3+c]=s/n;s+=S[(f+Math.min(w-1,x+r+1))*3+c]-S[(f+Math.max(0,x-r))*3+c];}}
 for(let x=0;x<w;x++){let s=0;for(let i=-r;i<=r;i++)s+=a[(Math.max(0,Math.min(h-1,i))*w+x)*3+c];for(let y=0;y<h;y++){o[(y*w+x)*3+c]=s/n;s+=a[(Math.min(h-1,y+r+1)*w+x)*3+c]-a[(Math.max(0,y-r)*w+x)*3+c];}}}return o;}
export {dilata};

// Puntos de la foto con un color que la propuesta no tiene en el hueco: un objeto suelto que no debe repetirse
export function ajenos(chica,h0,W,H){const N=W*H,B=32,n=new Float32Array(B*B*B),q=(i,c)=>Math.max(0,Math.min(B-1,chica[i*3+c]/8|0));let tot=0;
 for(let i=0;i<N;i++)if(h0[i]){tot++;const a=q(i,0),b=q(i,1),d=q(i,2);for(let x=Math.max(0,a-1);x<=Math.min(B-1,a+1);x++)for(let y=Math.max(0,b-1);y<=Math.min(B-1,b+1);y++)for(let z=Math.max(0,d-1);z<=Math.min(B-1,d+1);z++)n[(x*B+y)*B+z]++;}
 const a=Uint8Array.from({length:N},(_,i)=>!h0[i]&&n[(q(i,0)*B+q(i,1))*B+q(i,2)]<tot*.002?1:0),o=new Uint8Array(N);
 // Solo cuentan los que forman un objeto, no los puntitos de la textura; se deja margen a su alrededor
 for(let y=2;y<H-2;y++)for(let x=2;x<W-2;x++){const i=y*W+x;if(!a[i])continue;let s=0;for(let j=-2;j<=2;j++)for(let k=-2;k<=2;k++)s+=a[i+j*W+k];if(s>=8)o[i]=1;}return dilata(o,null,W,H,4);}
