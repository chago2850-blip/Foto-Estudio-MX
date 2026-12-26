// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Las líneas de unos azulejos dibujados siguen rectas y nítidas dentro de un hueco grande: node test/lineas7.mjs
import {busca,limpia,trazos,dibuja} from '../src/lineas.js';import {teje,ajenos} from '../src/relleno.js';
const ok=(n,v,x='')=>{console.log(v?'OK':'FALLA',n,x);if(!v)process.exitCode=1;},w=480,h=640,N=w*h;let s=7;const rnd=()=>(s=(s*1103515245+12345)&0x7fffffff)/0x7fffffff;
const jx=y=>[70,160,250].map(x=>x+y*.03),pared=y=>340+y*.03,jy=[60,170,280,390,500,600],real=new Uint8Array(N*3),guia=new Uint8Array(N*3),hueco=new Uint8Array(N);
const mez=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),raya=(d,g)=>Math.max(0,Math.min(1,g-Math.abs(d)));
const pinta=(x,y,g,f)=>{const j=Math.max(...jx(y).map(a=>raya(x-a,g)),...jy.map(a=>raya(y-a,g)))*f;return mez(mez([215,205,180],[150,130,105],j),[215,110,25],Math.max(0,Math.min(1,x-pared(y)+.5)));};
for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x,n=(rnd()-.5)*14,c=pinta(x,y,1.6,1),g=pinta(x,y,2.6,.5);hueco[i]=((x-270)/120)**2+((y-370)/220)**2<1?1:0;for(let k=0;k<3;k++){real[i*3+k]=c[k]+n;guia[i*3+k]=hueco[i]?g[k]:c[k]+n;}}
const foto=Uint8Array.from(real);for(let i=0;i<N;i++)if(hueco[i])foto.set([200,20,40],i*3);
const nadie=new Uint8Array(N),S=busca(Float32Array.from(guia),hueco,nadie,w,h);ok('encuentra la pared',S.filter(l=>l.borde).length===1);ok('encuentra las juntas',S.filter(l=>!l.borde).length>=5,S.length);
const q=limpia(Float32Array.from(guia),S,hueco,w,h),tz=trazos(S,w,h),aj=ajenos(q,hueco,w,h),o=teje({foto,base:Uint8Array.from(q),hueco,veto:nadie,w,h},{chica:q,W:w,H:h,h0:hueco,v0:tz.map((x,i)=>x|aj[i])},null,true);dibuja(o,foto,S,hueco,nadie,w,h,w,h);
const luz=(x,y)=>o[((y|0)*w+(x|0))*3+1];let bien=0,tot=0,corre=0,filas=0;
for(const y of jy)for(let x=0;x<w;x++){if(!hueco[y*w+x]||x>pared(y)-12||jx(y).some(a=>Math.abs(x-a)<8))continue;tot++;if(Math.min(luz(x,y-1),luz(x,y),luz(x,y+1))<165)bien++;}ok('juntas continuas y marcadas',tot>200&&bien/tot>.93,`${bien}/${tot}`);
for(let y=0;y<h;y++)if(hueco[y*w+Math.round(pared(y))]&&!jy.some(a=>Math.abs(y-a)<4)){filas++;let x=300;while(x<400&&!(luz(x,y)<150&&luz(x+6,y)<150&&luz(x+9,y)<150))x++;corre=Math.max(corre,Math.abs(x-pared(y)));}ok('borde recto',filas>200&&corre<=4,corre.toFixed(1));
let rojo=0;for(let i=0;i<N;i++)if(hueco[i]&&o[i*3+1]<60)rojo++;ok('no queda nada de lo borrado',rojo<20,rojo);
