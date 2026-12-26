// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Detalle fino para una zona reconstruida en chico: para cada punto busca, en el resto de la foto, un lugar que se
// vea igual en chico y toma de ahí lo que en chico no se alcanza a ver, como la textura de una tela o de una pared.
const R=2;
// a: imagen chica ya reconstruida (RGBA). b: la foto en chico. H: 1 donde hay que poner detalle. Devuelve {nn,d}: de dónde se copia y qué tan distinto es
export function parecidos(a,b,H,w,h,vueltas=4){const n=w*h,nn=new Int32Array(n).fill(-1),D=new Float32Array(n).fill(1e9),mal=new Uint8Array(n),ok=[],zona=[];let sem=20261;const al=k=>{sem=Math.imul(sem,1664525)+1013904223|0;return(sem>>>8)%k;};
 for(let y=0;y<h;y++){let u=-9;for(let x=0;x<w;x++){if(H[y*w+x])u=x;if(x-u<=R)mal[y*w+x]=1;}u=1e9;for(let x=w-1;x>=0;x--){if(H[y*w+x])u=x;if(u-x<=R)mal[y*w+x]=1;}}const m2=mal.slice();for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(m2[y*w+x])for(let k=Math.max(0,y-R);k<=Math.min(h-1,y+R);k++)mal[k*w+x]=1;
 for(let y=R;y<h-R;y++)for(let x=R;x<w-R;x++)if(!mal[y*w+x])ok.push(y*w+x);for(let i=0;i<n;i++)if(H[i])zona.push(i);if(ok.length<200)return null;
 const dist=(i,j,lim)=>{const x=i%w,y=i/w|0;let s=0;for(let v=-R;v<=R;v++){const q=Math.max(0,Math.min(h-1,y+v))*w;for(let u=-R;u<=R;u++){const p=(q+Math.max(0,Math.min(w-1,x+u)))*4,o=(j+v*w+u)*4,r=a[p]-b[o],g=a[p+1]-b[o+1],z=a[p+2]-b[o+2];s+=r*r+g*g+z*z;}if(s>=lim)return s;}return s;};
 const prueba=(i,j)=>{if(j<0||j>=n||mal[j])return;const x=j%w,y=j/w|0;if(x<R||y<R||x>=w-R||y>=h-R)return;const d=dist(i,j,D[i]);if(d<D[i]){D[i]=d;nn[i]=j;}};
 for(const i of zona)for(let k=0;k<3;k++)prueba(i,ok[al(ok.length)]);
 for(let t=0;t<vueltas;t++){const s=t&1?-1:1;for(let z=0;z<zona.length;z++){const i=zona[s>0?z:zona.length-1-z],x=i%w,p=i-s,q=i-s*w;if(x-s>=0&&x-s<w&&nn[p]>=0)prueba(i,nn[p]+s);if(q>=0&&q<n&&nn[q]>=0)prueba(i,nn[q]+s*w);
   for(let r=Math.max(w,h)>>1;r>1;r>>=1){const j=nn[i]<0?ok[al(ok.length)]:nn[i];prueba(i,Math.max(0,Math.min(h-1,(j/w|0)+al(2*r+1)-r))*w+Math.max(0,Math.min(w-1,j%w+al(2*r+1)-r)));}prueba(i,ok[al(ok.length)]);}}
 for(const i of zona)D[i]/=75;return{nn,d:D};}
// z: RGBA grande que se completa. f: la foto en grande. fb: la foto en chico, ampliada al mismo tamaño que f. N: respuesta de parecidos
export function pon(z,f,fb,N,w,h,W,H){const kx=W/w,ky=H/h;for(let Y=0;Y<H;Y++)for(let X=0;X<W;X++){const o=(Y*W+X)*4;if(!z[o+3])continue;const u=(X+.5)/kx-.5,v=(Y+.5)/ky-.5,x0=Math.floor(u),y0=Math.floor(v),fu=u-x0,fv=v-y0;let s=0,r=0,g=0,b=0,e=0;
  // Mezcla lo que proponen los cuatro puntos chicos más cercanos; si vienen del mismo lugar, coinciden
  for(let c=0;c<4;c++){const x=Math.max(0,Math.min(w-1,x0+(c&1))),y=Math.max(0,Math.min(h-1,y0+(c>>1))),i=y*w+x,j=N.nn[i];if(j<0)continue;const p=(c&1?fu:1-fu)*(c>>1?fv:1-fv);if(p<.01)continue;const X2=Math.round(X+(j%w-x)*kx),Y2=Math.round(Y+((j/w|0)-y)*ky);if(X2<0||Y2<0||X2>=W||Y2>=H)continue;const q=(Y2*W+X2)*4,m=p*Math.max(0,Math.min(1,1.3-N.d[i]/500));s+=p;e+=m*m;r+=m*(f[q]-fb[q]);g+=m*(f[q+1]-fb[q+1]);b+=m*(f[q+2]-fb[q+2]);}
  if(s<.2)continue;z[o]+=r/s;z[o+1]+=g/s;z[o+2]+=b/s;}}
