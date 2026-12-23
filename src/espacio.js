// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Espacios de color. El motor trabaja en sRGB extendido: lo que no cabe en sRGB queda con valores negativos,
// así las fotos se ven igual y el color de más se conserva para Adobe RGB o para la pantalla.
const inv=m=>{const [a,b,c,d,e,f,g,h,i]=m,D=a*(e*i-f*h)-b*(d*i-f*g)+c*(d*h-e*g);return[e*i-f*h,c*h-b*i,b*f-c*e,f*g-d*i,a*i-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d].map(x=>x/D);};
const por=(p,q)=>[0,3,6].flatMap(r=>[0,1,2].map(c=>p[r]*q[c]+p[r+1]*q[c+3]+p[r+2]*q[c+6]));
// Matriz lineal a XYZ a partir de los primarios publicados y blanco D65
function xyz(P,w=[.3127,.329]){const c=P.map(([x,y])=>[x/y,1,(1-x-y)/y]),M=[0,1,2].flatMap(r=>c.map(k=>k[r])),W=[w[0]/w[1],1,(1-w[0]-w[1])/w[1]],I=inv(M),s=[0,1,2].map(r=>I[r*3]*W[0]+I[r*3+1]*W[1]+I[r*3+2]*W[2]);return M.map((x,i)=>x*s[i%3]);}
const SR=xyz([[.64,.33],[.3,.6],[.15,.06]]),AD=xyz([[.64,.33],[.21,.71],[.15,.06]]),P3=xyz([[.68,.32],[.265,.69],[.15,.06]]);
export const GA=563/256,SRGB_ADOBE=por(inv(AD),SR),SRGB_P3=por(inv(P3),SR),ADOBE_SRGB=por(inv(SR),AD);
const D50=[.4361,.3851,.1431,.2225,.7169,.0606,.0139,.0971,.7139];
const lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,enc=x=>x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055;
const F1=new Float32Array(1),U1=new Uint32Array(F1.buffer);
export const half=x=>{if(x<0)return 32768|half(-x);if(x<6.2e-5)return x*16777216+.5|0;F1[0]=x;const u=U1[0];return((u>>>23)-112<<10)|(u>>>13&1023);};
const uf=h=>{const e=h>>10&31,m=h&1023,v=e?2**(e-15)*(1+m/1024):m*2**-24;return h&32768?-v:v;};
let TE=null;
// De luz lineal a sRGB extendido, en 16 bits flotantes
export function codifica(){return TE??=Uint16Array.from({length:65536},(_,h)=>{if((h>>10&31)===31)return h&32768?0xFBFF:0x7BFF;const x=uf(h);return half(x<0?-enc(-x):enc(x));});}
// Lee un perfil de matriz (Adobe RGB, Display P3, ProPhoto…). Devuelve null si es sRGB o de otro tipo
export function leeIcc(u){try{if(!u||u.length<200)return null;u=Uint8Array.from(u);const v=new DataView(u.buffer),s=o=>String.fromCharCode(...u.subarray(o,o+4));if(s(16)!=='RGB '||s(20)!=='XYZ ')return null;const T={};for(let i=0,n=Math.min(100,v.getUint32(128));i<n;i++)T[s(132+i*12)]=v.getUint32(136+i*12);
  const f=o=>v.getInt32(o)/65536,X=t=>[f(T[t]+8),f(T[t]+12),f(T[t]+16)],[r,g,b]=['rXYZ','gXYZ','bXYZ'].map(X),M=por(inv(D50),[r[0],g[0],b[0],r[1],g[1],b[1],r[2],g[2],b[2]]),C=['rTRC','gTRC','bTRC'].map(t=>{const o=T[t];if(s(o)==='curv'){const n=v.getUint32(o+8);if(!n)return x=>x;if(n===1){const y=v.getUint16(o+12)/256;return x=>x**y;}return x=>{const q=x*(n-1),i=Math.min(n-2,q|0),a=v.getUint16(o+12+i*2),z=v.getUint16(o+14+i*2);return(a+(z-a)*(q-i))/65535;};}
   if(s(o)!=='para')throw 0;const k=v.getUint16(o+8),[y,a=1,b=0,c=0,d=0,e=0,h=0]=Array.from({length:[1,3,4,5,7][k]},(_,i)=>f(o+12+i*4));return k===0?x=>x**y:k===1?x=>x>=-b/a?(a*x+b)**y:0:k===2?x=>x>=-b/a?(a*x+b)**y+c:c:x=>x>=d?(a*x+b)**y+e:c*x+h;});
  if(![...M,...C.map(c=>c(.5))].every(Number.isFinite))return null;
  if(M.every((x,i)=>Math.abs(x-(i%4?0:1))<.006)&&C.every(c=>[.02,.1,.25,.5,.8].every(x=>Math.abs(c(x)-lin(x))<.004)))return null;return{M,C};}catch{return null;}}
// Convierte píxeles con perfil. ancho: conserva el color fuera de sRGB; si no, lo recorta
export function convierte(src,n,canales,max,{M,C},ancho){const T=C.map(c=>Float32Array.from({length:max+1},(_,i)=>c(i/max))),E=codifica(),d=new Uint16Array(n*3),o=new Uint8ClampedArray(n*4),f=new Float32Array(3),q=new Uint32Array(f.buffer),B=new Uint8ClampedArray(65536);for(let h=0;h<32768;h++)B[h]=(h>>10&31)===31?255:uf(h)*255;
 for(let i=0,j=0,k=0,p=0;i<n;i++,j+=canales,k+=3,p+=4){const r=T[0][src[j]],g=T[1][src[j+1]],b=T[2][src[j+2]];f[0]=M[0]*r+M[1]*g+M[2]*b;f[1]=M[3]*r+M[4]*g+M[5]*b;f[2]=M[6]*r+M[7]*g+M[8]*b;
  for(let c=0;c<3;c++){const x=f[c],a=x<0?-x:x,h=E[(x<0?32768:0)|(a<6.2e-5?a*16777216+.5|0:((q[c]&0x7fffffff)>>>23)-112<<10|(q[c]>>>13&1023))];d[k+c]=ancho?h:h&32768?0:h>15360?15360:h;o[p+c]=B[h];}o[p+3]=255;}return{data:d,rgba:o};}
// Colores de la marca de agua: de sRGB a Adobe RGB en 8 bits
export function pixelesAdobe(D){const L=Float32Array.from({length:256},(_,i)=>lin(i/255)),M=SRGB_ADOBE;for(let i=0;i<D.length;i+=4){if(!D[i+3])continue;const r=L[D[i]],g=L[D[i+1]],b=L[D[i+2]];for(let c=0;c<3;c++)D[i+c]=Math.max(0,M[c*3]*r+M[c*3+1]*g+M[c*3+2]*b)**(1/GA)*255;}return D;}
