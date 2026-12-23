// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Hojas de contacto: varias fotos por página, en PDF o JPG, para imprimir o enviar al cliente.
import {mk} from './analysis.js';import {srgb} from './icc.js';import {shrink} from './exportar.js';
export const PAPEL={carta:['Carta',8.5,11],a4:['A4',8.268,11.693],tabloide:['Tabloide',11,17],a3:['A3',11.693,16.535]};
export const HOJA0={tipo:'pdf',papel:'carta',giro:'v',col:4,titulo:'',nombre:true,num:false,estrellas:false,fondo:'claro'};
const DPI=300,LETRA='"Avenir Next","Segoe UI",system-ui,sans-serif';
export const leeOpc=()=>{try{return{...HOJA0,...JSON.parse(localStorage.getItem('fe-hoja'))};}catch{return{...HOJA0};}};
const guardaOpc=o=>{try{localStorage.setItem('fe-hoja',JSON.stringify(o));}catch{}};
// Medidas en pulgadas. Las casillas son casi cuadradas para que quepan igual las fotos verticales y las horizontales
export function plano(o,n){const [,a,b]=PAPEL[o.papel]||PAPEL.carta,[W,H]=o.giro==='h'?[b,a]:[a,b],m=.5,sep=.16,cab=o.titulo.trim()?.5:0,pie=.28,txt=o.nombre||o.num||o.estrellas?.24:0;
 const w=(W-2*m-sep*(o.col-1))/o.col,alto=H-2*m-cab-pie,fil=Math.max(1,Math.round((alto+sep)/(w+txt+sep))),foto=Math.min(w,(alto+sep)/fil-sep-txt),por=fil*o.col;
 return{W,H,m,sep,cab,pie,txt,w,foto,fil,por,paginas:Math.max(1,Math.ceil(n/por))};}
const corta=(g,t,w)=>{if(g.measureText(t).width<=w)return t;const x=t.match(/\.[^.]{1,5}$/)?.[0]||'';let b=t.slice(0,t.length-x.length);while(b.length>1&&g.measureText(b+'…'+x).width>w)b=b.slice(0,-1);return b+'…'+x;};
// Dibuja una página. fotos: [{img,nombre,rate,n}]; img puede faltar si la foto no se pudo leer
export function pagina(o,L,fotos,pag,dpi=DPI){const c=mk(Math.round(L.W*dpi),Math.round(L.H*dpi)),g=c.getContext('2d'),osc=o.fondo==='oscuro',tinta=osc?'#f2f2f2':'#1a1a1a',suave=osc?'#a8a8a8':'#666';
 g.fillStyle=osc?'#161616':'#fff';g.fillRect(0,0,c.width,c.height);g.scale(dpi,dpi);g.imageSmoothingQuality='high';g.textBaseline='middle';
 const letra=(t,x,y,alto,color,al='left',peso=400,max=99)=>{g.font=`${peso} ${alto}px ${LETRA}`;g.textAlign=al;g.fillStyle=color;g.fillText(corta(g,t,max),x,y);};
 const ancho=L.W-2*L.m;if(L.cab)letra(o.titulo.trim(),L.m,L.m+.12,.24,tinta,'left',600,ancho);
 fotos.forEach((f,i)=>{const x=L.m+(i%o.col)*(L.w+L.sep),y=L.m+L.cab+Math.floor(i/o.col)*(L.foto+L.txt+L.sep);
  if(f.img){const k=Math.min(L.w/f.img.width,L.foto/f.img.height),w=f.img.width*k,h=f.img.height*k;g.drawImage(f.img,x+(L.w-w)/2,y+(L.foto-h)/2,w,h);}
  else{g.strokeStyle=suave;g.lineWidth=.008;g.strokeRect(x,y,L.w,L.foto);letra('No se pudo leer',x+L.w/2,y+L.foto/2,.1,suave,'center',400,L.w);}
  if(L.txt){const al=Math.min(.12,L.w*.085),est=o.estrellas&&f.rate?'★'.repeat(f.rate):'',ty=y+L.foto+.12;let we=0;if(est){g.font=`400 ${al}px ${LETRA}`;we=g.measureText(est).width+.06;}
   const t=[o.num?String(f.n):'',o.nombre?f.nombre:''].filter(Boolean).join(o.nombre?'. ':'');if(t)letra(t,x,ty,al,tinta,'left',400,L.w-we);if(est)letra(est,t?x+L.w:x,ty,al,suave,t?'right':'left');}});
 if(L.paginas>1)letra(`${pag} de ${L.paginas}`,L.W-L.m,L.H-L.m,.11,suave,'right');return c;}
const jpg=(c,q)=>new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('no hay memoria para la página')),'image/jpeg',q));
// Chrome no anota la resolución: 300 puntos por pulgada, para que salga del tamaño del papel
export async function conDpi(b,dpi=DPI){const u=new Uint8Array(await b.arrayBuffer());if(u[2]===0xff&&u[3]===0xe0){u[13]=1;u[14]=dpi>>8;u[15]=dpi&255;u[16]=dpi>>8;u[17]=dpi&255;}return new Blob([u],{type:'image/jpeg'});}
// PDF mínimo: una imagen JPG con perfil sRGB por página
export async function pdf(P,titulo){const T=new TextEncoder(),out=[],pos=[];let n=0;const pon=x=>{const u=typeof x==='string'?T.encode(x):x;out.push(u);n+=u.length;},obj=(i,d,s)=>{pos[i]=n;pon(`${i} 0 obj\n${d}\n`);if(s){pon('stream\n');pon(s);pon('\nendstream\n');}pon('endobj\n');};
 const hex='FEFF'+[...Array(titulo.length)].map((_,i)=>titulo.charCodeAt(i).toString(16).padStart(4,'0')).join('').toUpperCase(),icc=srgb(),r=x=>+x.toFixed(2);
 pon('%PDF-1.4\n');pon(new Uint8Array([37,226,227,207,211,10]));obj(1,'<</Type/Catalog/Pages 2 0 R>>');obj(2,`<</Type/Pages/Count ${P.length}/Kids[${P.map((_,i)=>`${5+i*3} 0 R`).join(' ')}]>>`);obj(3,`<</Title<${hex}>/Creator(Foto Estudio MX)>>`);obj(4,`<</N 3/Length ${icc.length}>>`,icc);
 for(const [i,p] of P.entries()){const a=5+i*3,w=r(p.W*72),h=r(p.H*72),d=new Uint8Array(await p.jpg.arrayBuffer()),s=`q ${w} 0 0 ${h} 0 0 cm /F Do Q`;
  obj(a,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${w} ${h}]/Contents ${a+1} 0 R/Resources<</XObject<</F ${a+2} 0 R>>>>>>`);obj(a+1,`<</Length ${s.length}>>`,s);obj(a+2,`<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/BitsPerComponent 8/ColorSpace[/ICCBased 4 0 R]/Filter/DCTDecode/Length ${d.length}>>`,d);}
 const x=n,c=pos.length;pon(`xref\n0 ${c}\n0000000000 65535 f \n${pos.slice(1).map(v=>String(v).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${c}/Root 1 0 R/Info 3 0 R>>\nstartxref\n${x}\n%%EOF\n`);return new Blob(out,{type:'application/pdf'});}
// Pregunta cómo la quiere, con una vista previa hecha de miniaturas
export async function opciones({el,ask},ps,muestra){const o=leeOpc(),lab=(t,...k)=>el('label',{},t,...k),sl=(id,L)=>{const e=el('select',{id:'h-'+id},...L.map(([value,textContent])=>el('option',{value,textContent})));e.value=String(o[id]);e.onchange=()=>{o[id]=typeof HOJA0[id]==='number'?+e.value:e.value;up();};return e;},ck=(id,t)=>{const e=el('input',{type:'checkbox',id:'h-'+id,checked:o[id],onchange(){o[id]=e.checked;up();}});return el('label',{className:'chk'},e,t);};
 const ti=el('input',{type:'text',id:'h-titulo',maxLength:90,value:o.titulo,placeholder:'Boda de Ana y Luis',oninput(){o.titulo=ti.value;up();}}),pv=el('canvas',{className:'pv hoja'}),nota=el('p',{className:'hint'});
 function up(){const L=plano(o,ps.length),c=pagina(o,L,ps.slice(0,L.por).map((p,i)=>({img:muestra.get(p),nombre:p.file.name,rate:p.rate,n:i+1})),1,48);pv.width=c.width;pv.height=c.height;pv.getContext('2d').drawImage(c,0,0);nota.textContent=`${ps.length} ${ps.length===1?'foto':'fotos'} en ${L.paginas} ${L.paginas===1?'página':'páginas'}, hasta ${L.por} por página.`;}
 up();const ok=await ask('Hoja de contacto',[pv,nota,lab('Título, si quieres',ti),el('div',{className:'two'},lab('Formato',sl('tipo',[['pdf','PDF, un solo archivo'],['jpg','JPG, uno por página']])),lab('Papel',sl('papel',Object.entries(PAPEL).map(([k,v])=>[k,v[0]]))),lab('Posición',sl('giro',[['v','Vertical'],['h','Horizontal']])),lab('Fotos por fila',sl('col',[1,2,3,4,5,6,7,8].map(n=>[n,n]))),lab('Fondo',sl('fondo',[['claro','Blanco'],['oscuro','Oscuro']]))),ck('nombre','Nombre del archivo'),ck('num','Número'),ck('estrellas','Estrellas')],'Crear hoja');
 if(!ok)return null;guardaOpc(o);return o;}
// foto(p,px) entrega la imagen ya editada. Devuelve los archivos listos para guardar
export async function crea(o,ps,{foto,avisa,parado}){const L=plano(o,ps.length),px=Math.ceil(Math.max(L.w,L.foto)*DPI),P=[],mal=[];
 for(let i=0;i<L.paginas;i++){const F=[];for(const [j,p] of ps.slice(i*L.por,(i+1)*L.por).entries()){if(parado())return null;const n=i*L.por+j+1;avisa(n);let img=null;try{const b=await foto(p,px);img=shrink(b,px);}catch(e){console.error(e);mal.push(p.file.name);}F.push({img,nombre:p.file.name,rate:p.rate,n});}
  const c=pagina(o,L,F,i+1);P.push({jpg:await conDpi(await jpg(c,.92)),w:c.width,h:c.height,W:L.W,H:L.H});}
 const base=(o.titulo.trim().replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-').replace(/^[. ]+|[. ]+$/g,'')||'Hoja de contacto');
 return{mal,archivos:o.tipo==='pdf'?[{nombre:base+'.pdf',blob:await pdf(P,o.titulo.trim()||'Hoja de contacto')}]:P.map((p,i)=>({nombre:base+(P.length>1?'_'+String(i+1).padStart(2,'0'):'')+'.jpg',blob:p.jpg}))};}
