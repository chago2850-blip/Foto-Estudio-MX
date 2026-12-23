// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Curva suave y monótona que pasa por los puntos
export const LIN=[[0,0],[1,1]],CURVE0={m:LIN,r:LIN,g:LIN,b:LIN};
export function evalCurve(P){const n=P.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((P[i+1][1]-P[i][1])/Math.max(1e-5,P[i+1][0]-P[i][0]));m[0]=d[0];m[n-1]=d[n-2];for(let i=1;i<n-1;i++)m[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
 return x=>{if(x<=P[0][0])return P[0][1];if(x>=P[n-1][0])return P[n-1][1];let i=0;while(x>P[i+1][0])i++;const h=P[i+1][0]-P[i][0],t=(x-P[i][0])/h,a=t*t,b=a*t;return Math.min(1,Math.max(0,(2*b-3*a+1)*P[i][1]+(b-2*a+t)*h*m[i]+(3*a-2*b)*P[i+1][1]+(b-a)*h*m[i+1]));};}
export const isLin=c=>'mrgb'.split('').every(k=>c[k].length===2&&!c[k][0][0]&&!c[k][0][1]&&c[k][1][0]===1&&c[k][1][1]===1);
export const NIV0=[0,1,1],isNiv=n=>!n||n[0]===0&&n[1]===1&&n[2]===1;
export function lut(c,niv=NIV0){const [nb,ng,nw]=niv;const N=1024,o=new Float32Array(N*4),[m,r,g,b]=['m','r','g','b'].map(k=>evalCurve(c[k]));for(let i=0;i<N;i++){const x=m(Math.max(0,Math.min(1,(i/(N-1)-nb)/Math.max(.02,nw-nb)))**(1/ng));o.set([r(x),g(x),b(x),1],i*4);}return o;}
