// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Editor de curvas. Lo comparten el revelado de toda la foto y las capas de ajuste.
import {LIN,evalCurve} from './curve.js';
const N=560,CANAL=[['m','Todos'],['r','Rojo'],['g','Verde'],['b','Azul']],COLOR={m:'#ececec',r:'#ff6b5e',g:'#6cd06a',b:'#6f9bff'},CERCA=.06,MAX=12;
const lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
// lee(): curva actual o null. pon(canal,puntos): cambio en curso. fin(): se soltó. activa(): hay algo que editar
export function editorCurva({el,lee,pon,fin,activa,nombre='Curva de tonos'}){
 let ch='m',d=-1;
 const c=el('canvas',{width:N,height:N,className:'cv'}),g=c.getContext('2d');c.setAttribute('role','img');c.setAttribute('aria-label',nombre);
 const bs=CANAL.map(([k,textContent])=>el('button',{type:'button',textContent,onclick(){ch=k;pinta();}}));
 const P=()=>lee()?.[ch]||LIN,copia=()=>P().map(q=>[...q]),put=p=>{pon(ch,p);pinta();};
 function pinta(){bs.forEach((b,i)=>b.setAttribute('aria-pressed',CANAL[i][0]===ch));
  g.clearRect(0,0,N,N);g.strokeStyle='#333';g.lineWidth=2;g.beginPath();
  for(let i=1;i<4;i++){g.moveTo(N*i/4,0);g.lineTo(N*i/4,N);g.moveTo(0,N*i/4);g.lineTo(N,N*i/4);}
  g.moveTo(0,N);g.lineTo(N,0);g.stroke();
  const p=P(),f=evalCurve(p);g.strokeStyle=COLOR[ch];g.lineWidth=4;g.beginPath();for(let i=0;i<=140;i++)g.lineTo(i/140*N,N-f(i/140)*N);g.stroke();
  g.fillStyle='#f0a62a';for(const q of p){g.beginPath();g.arc(q[0]*N,N-q[1]*N,10,0,7);g.fill();}}
 const at=e=>{const r=c.getBoundingClientRect();return[lim((e.clientX-r.left)/r.width),lim(1-(e.clientY-r.top)/r.height)];},toca=(p,q)=>p.findIndex(a=>Math.hypot(a[0]-q[0],a[1]-q[1])<CERCA);
 c.onpointerdown=e=>{if(!activa())return;const q=at(e),p=copia();d=toca(p,q);if(d<0){if(p.length>=MAX)return;p.push(q);p.sort((a,b)=>a[0]-b[0]);d=p.indexOf(q);put(p);}c.setPointerCapture(e.pointerId);};
 c.onpointermove=e=>{if(d<0||!e.buttons)return;const q=at(e),p=copia();p[d]=[lim(q[0],d?p[d-1][0]+.01:0,d<p.length-1?p[d+1][0]-.01:1),q[1]];put(p);};
 c.onpointerup=()=>{if(d>=0)fin();d=-1;};
 c.ondblclick=e=>{if(!activa())return;const p=copia(),i=toca(p,at(e));if(i>0&&i<p.length-1){p.splice(i,1);put(p);fin();}};
 const partes=[el('div',{className:'btns'},...bs),c,el('p',{className:'hint',textContent:'Haz clic para agregar un punto y arrástralo. Doble clic lo quita.'}),el('button',{type:'button',textContent:'Restablecer curva',onclick(){if(activa()){put(LIN);fin();}}})];
 return{partes,pinta};}
