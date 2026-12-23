// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Detalle fino para el hueco que rellenó la IA. El modelo trabaja en pequeño; aquí se busca, para cada punto, la parte
// de la foto que más se le parece y se copia solo su textura fina, sin su color. Las formas y colores siguen siendo los del modelo.
// foto y base: RGB intercalado en grande. chica: lo mismo en el tamaño del modelo, con el hueco ya rellenado
export function detalla({foto,base,hueco,veto,w,h},{chica,W,H,h0,v0}){const R=3,N=W*H,k=w/W,mal=dilata(h0,v0,W,H,R),ok=[],tar=[],ti=new Int32Array(N).fill(-1);let sem=12345;const rnd=n=>{sem=(sem*1103515245+12345)&0x7fffffff;return sem%n;};
 for(let y=R;y<H-R;y++)for(let x=R;x<W-R;x++){const i=y*W+x;if(!mal[i])ok.push(i);if(h0[i]){ti[i]=tar.length;tar.push(i);}}if(ok.length<400||!tar.length)return base;
 const n=tar.length,F=new Int32Array(n),D=new Float32Array(n),X=chica,dist=(t,s,max)=>{let d=0;for(let j=-R;j<=R;j++){let a=(t+j*W-R)*3,b=(s+j*W-R)*3;for(let i=0;i<(2*R+1)*3;i++){const e=X[a++]-X[b++];d+=e*e;}if(d>=max)return d;}return d;};
 for(let i=0;i<n;i++){F[i]=ok[rnd(ok.length)];D[i]=dist(tar[i],F[i],1e12);}
 for(let it=0;it<5;it++){const rev=it&1,s1=rev?1:-1;for(let z=0;z<n;z++){const i=rev?n-1-z:z,t=tar[i];let b=F[i],d=D[i];const prueba=s=>{if(s===b||s<0||s>=N||mal[s])return;const v=dist(t,s,d);if(v<d){d=v;b=s;}},a=ti[t+s1],c=ti[t+s1*W];if(a>=0)prueba(F[a]-s1);if(c>=0)prueba(F[c]-s1*W);
   for(let r=Math.max(W,H);r>=1;r>>=1){const x=b%W+rnd(2*r+1)-r,y=(b/W|0)+rnd(2*r+1)-r;if(x>=R&&y>=R&&x<W-R&&y<H-R)prueba(y*W+x);}F[i]=b;D[i]=d;}}
 const r=Math.max(1,Math.round(k*.8)),S=suave(foto,w,h,r),o=Uint8Array.from(base),fz=k<1.3?.5:1;for(let y=0;y<h;y++)for(let x=0;x<w;x++){const p=y*w+x;if(!hueco[p])continue;const t=Math.min(H-1,y/k|0)*W+Math.min(W-1,x/k|0),i=ti[t];if(i<0)continue;const s=F[i],X=Math.round(x+(s%W-t%W)*k),Y=Math.round(y+((s/W|0)-(t/W|0))*k);if(X<0||Y<0||X>=w||Y>=h)continue;const q=Y*w+X;if(hueco[q]||veto[q])continue;const g=fz*Math.exp(-D[i]/147/900);const e=(.3*(foto[q*3]-S[q*3])+.59*(foto[q*3+1]-S[q*3+1])+.11*(foto[q*3+2]-S[q*3+2]))*g;for(let c=0;c<3;c++)o[p*3+c]=Math.max(0,Math.min(255,base[p*3+c]+e+.5));}
 return o;}
function dilata(H,V,w,h,r){const a=new Uint8Array(w*h),o=new Uint8Array(w*h);for(let y=0;y<h;y++){let u=-1e9;for(let x=0;x<w;x++){if(H[y*w+x]||V?.[y*w+x])u=x;if(x-u<=r)a[y*w+x]=1;}u=1e9;for(let x=w-1;x>=0;x--){if(H[y*w+x]||V?.[y*w+x])u=x;if(u-x<=r)a[y*w+x]=1;}}
 for(let x=0;x<w;x++){let u=-1e9;for(let y=0;y<h;y++){if(a[y*w+x])u=y;if(y-u<=r)o[y*w+x]=1;}u=1e9;for(let y=h-1;y>=0;y--){if(a[y*w+x])u=y;if(u-y<=r)o[y*w+x]=1;}}return o;}
function suave(S,w,h,r=2){const a=new Float32Array(S.length),o=new Float32Array(S.length),n=2*r+1;for(let c=0;c<3;c++){for(let y=0;y<h;y++){let s=0;const f=y*w;for(let i=-r;i<=r;i++)s+=S[(f+Math.max(0,Math.min(w-1,i)))*3+c];for(let x=0;x<w;x++){a[(f+x)*3+c]=s/n;s+=S[(f+Math.min(w-1,x+r+1))*3+c]-S[(f+Math.max(0,x-r))*3+c];}}
 for(let x=0;x<w;x++){let s=0;for(let i=-r;i<=r;i++)s+=a[(Math.max(0,Math.min(h-1,i))*w+x)*3+c];for(let y=0;y<h;y++){o[(y*w+x)*3+c]=s/n;s+=a[(Math.min(h-1,y+r+1)*w+x)*3+c]-a[(Math.max(0,y-r)*w+x)*3+c];}}}return o;}
export {dilata};
