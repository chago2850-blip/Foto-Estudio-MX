// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Color perceptual (OKLab, de Björn Ottosson, dominio público) para elegir y comparar colores
const lin=x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4,enc=x=>x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055;
export function toLab([r,g,b]){r=lin(r);g=lin(g);b=lin(b);const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b),m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b),s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);return[.2104542553*l+.793617785*m-.0040720468*s,1.9779984951*l-2.428592205*m+.4505937099*s,.0259040371*l+.7827717662*m-.808675766*s];}
export function toRgb([L,a,b]){const l=(L+.3963377774*a+.2158037573*b)**3,m=(L-.1055613458*a-.0638541728*b)**3,s=(L-.0894841775*a-1.291485548*b)**3;return[4.0767416621*l-3.3077115913*m+.2309699292*s,-1.2684380046*l+2.6097574011*m-.3413193965*s,-.0041960863*l-.7034186147*m+1.707614701*s].map(x=>Math.max(0,Math.min(1,enc(Math.max(0,x)))));}
export const lch=c=>{const [L,a,b]=toLab(c);return[L,Math.hypot(a,b),Math.atan2(b,a)];};
export const hexRgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255),rgbHex=c=>'#'+c.map(x=>Math.round(x*255).toString(16).padStart(2,'0')).join('');
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// Cambios que llevan un color a otro, en las mismas unidades que los controles
export function match(from,to){const A=lch(from),B=lch(to),k=x=>Math.round(Math.max(-100,Math.min(100,x)));return{h:B[1]<.012?0:k(wrap(B[2]-A[2])/Math.PI*100),s:k((B[1]>A[1]?(B[1]-A[1])/(A[1]+.06):B[1]/Math.max(A[1],.002)-1)*100),l:k((B[0]-A[0])/.35*100)};}
export const newPoint=rgb=>({c:rgb.map(x=>+x.toFixed(4)),r:35,h:0,s:0,l:0,u:0});
// Tono medio de la piel visible, medido sobre la foto sin ajustes
export function skinTone(sg){const S=[0,0,0];let n=0;const st=Math.max(1,Math.floor(sg.w*sg.h/40000));for(let i=0;i<sg.skin.length;i+=st)if(sg.skin[i]>.85){const c=[sg.px[i*4]/255,sg.px[i*4+1]/255,sg.px[i*4+2]/255],y=.2126*c[0]+.7152*c[1]+.0722*c[2];if(y<.08||y>.97)continue;const q=toLab(c);for(let j=0;j<3;j++)S[j]+=q[j];n++;}return n>30?S.map(x=>x/n):null;}
// Convierte la posición en una rueda de color en un tinte sin cambiar la luz
export function tintOf([x,y]){const r=Math.min(1,Math.hypot(x,y));if(r<.004)return[0,0,0];const h=Math.atan2(-y,x)/(2*Math.PI)*6,c=[0,4,2].map(o=>Math.max(0,Math.min(1,Math.abs(((h+o)%6+6)%6-3)-1))),l=.2126*c[0]+.7152*c[1]+.0722*c[2];return c.map(v=>(v-l)*r);}
