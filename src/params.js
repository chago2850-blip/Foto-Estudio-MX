// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
import {CURVE0,NIV0} from './curve.js';
// Definición de todos los controles. f = por rostro, g = de toda la foto.
const s=(id,label,min=0,max=100,def=0)=>({id,label,min,max,def});
const c=(id,label,def,sw)=>({id,label,color:true,def,sw});
export const BAL0={s:[0,0,0],m:[0,0,0],h:[0,0,0]};
export const SECTIONS=[
 {id:'piel',name:'Piel',scope:'f',items:[
  s('suave','Suavizado'),s('textura','Conservar poros',0,150,80),s('manchas','Imperfecciones'),s('tono','Unificar tono'),
  s('brillo','Quitar brillo'),s('ojeras','Ojeras'),s('calidez','Calidez',-100),s('claridad','Luminosidad',-100)]},
 {id:'pielTodo',name:'Tono de piel, rostro y cuerpo',scope:'g',items:[{id:'pielObj',custom:true,def:null},s('pielTono','Igualar tono'),s('pielSat','Igualar saturación'),s('pielLuz','Igualar luminosidad')]},
 {id:'ojos',name:'Ojos',scope:'f',items:[
  s('iris','Luz del iris'),s('nitojo','Nitidez'),s('blanco','Blanco del ojo'),s('ceja','Definir cejas'),
  s('irisTinte','Color del iris'),c('irisColor','Tono','#4f7fa8',['#4f7fa8','#5d8a57','#8a5a2b','#7b7f86'])]},
 {id:'boca',name:'Boca',scope:'f',items:[
  s('dientes','Blanquear dientes'),s('labioSat','Color natural',-100),s('labial','Labial'),
  c('labialColor','Tono','#b23a48',['#b23a48','#c96f6f','#8c2f39','#d0705a','#a34a78']),s('gloss','Brillo de labios')]},
 {id:'maquillaje',name:'Maquillaje',scope:'f',items:[
  s('rubor','Rubor'),c('ruborColor','Tono','#d9626a',['#d9626a','#e08a6d','#c25b86']),
  s('sombra','Sombra de ojos'),c('sombraColor','Tono','#7a4f45',['#7a4f45','#59506b','#a8743f','#3f3f46']),
  s('delineador','Delineador'),s('contorno','Contorno'),s('iluminador','Iluminador')]},
 {id:'luz',name:'Luz del rostro',scope:'f',items:[
  {id:'pad',pad:true},s('luz','Intensidad'),s('relleno','Aclarar sombras')]},
 {id:'forma',name:'Forma del rostro',scope:'f',items:[
  s('ojosT','Tamaño de ojos',-100),s('cara','Ancho de cara',-100),s('mandibula','Mandíbula',-100),s('menton','Mentón',-100),
  s('frente','Frente',-100),s('narizA','Ancho de nariz',-100),s('narizL','Largo de nariz',-100),
  s('labiosV','Volumen de labios',-100),s('sonrisa','Sonrisa',-100),s('cejaA','Altura de cejas',-100)]},
 {id:'pelo',name:'Cabello',scope:'f',items:[
  s('peloVol','Volumen',-100),s('peloBrillo','Brillo'),s('peloLuz','Luminosidad',-100),s('peloTinte','Tinte'),
  c('peloColor','Tono','#6b3f24',['#6b3f24','#2b1d18','#a8763e','#7d2e22','#c9a46a'])]},
 {id:'sueltosS',name:'Cabellos sueltos',scope:'g',items:[s('sueltos','Quitar cabellos sueltos')]},
 {id:'fondo',name:'Fondo',scope:'g',items:[
  s('desenfoque','Desenfoque'),s('oscurecer','Oscurecer'),{id:'fondoImg',custom:true,def:null},s('reemplazo','Color de fondo'),
  c('fondoColor','Tono','#8b8f94',['#8b8f94','#2c2e31','#f2f0ec','#54616b','#6d5a4c']),{id:'quienUI',custom:true,def:0}]},
 {id:'encuadre',name:'Encuadre',scope:'g',tab:2,items:[{id:'geo',custom:true}]},
 {id:'tonoLuz',name:'Luz',scope:'g',tab:2,items:[{id:'auto',custom:true},
  s('expo','Exposición',-100),s('contraste','Contraste',-100),s('altas','Altas luces',-100),s('bajas','Sombras',-100),
  s('blancos','Blancos',-100),s('negros','Negros',-100),s('definicion','Definición',-100),s('neblina','Quitar neblina',-100)]},
 {id:'tonoColor',name:'Color',scope:'g',tab:2,items:[{id:'gotero',custom:true},
  s('temp','Temperatura',-100),s('matiz','Matiz',-100),s('vibra','Intensidad',-100),s('sat','Saturación',-100),{id:'espacio',custom:true}]},
 {id:'nivelesS',name:'Niveles',scope:'g',tab:2,items:[{id:'niveles',custom:true,def:NIV0}]},
 {id:'curvas',name:'Curva',scope:'g',tab:2,items:[{id:'curva',custom:true,def:CURVE0}]},
 {id:'tonos',name:'Color por tonos',scope:'g',tab:2,items:[{id:'hsl',custom:true,def:{}}]},
 {id:'puntosS',name:'Puntos de color',scope:'g',tab:2,items:[{id:'puntos',custom:true,def:[]}]},
 {id:'balanceS',name:'Balance en tres zonas',scope:'g',tab:2,items:[{id:'balance',custom:true,def:BAL0}]},
 {id:'bnS',name:'Blanco y negro',scope:'g',tab:2,items:[{id:'bnOn',custom:true,def:0},s('bnR','Rojos',-100),s('bnN','Naranjas',-100),s('bnA','Amarillos',-100),s('bnV','Verdes',-100),s('bnZ','Azules',-100),s('bnM','Magentas',-100)]},
 {id:'detalle',name:'Detalle',scope:'g',tab:2,items:[{id:'ruidoIA',custom:true,def:0},s('nitidez','Nitidez'),s('ruidoL','Ruido'),s('ruidoC','Ruido de color'),s('grano','Grano'),s('granoT','Tamaño del grano',0,100,30)]},
 {id:'negS',name:'Negativo escaneado',scope:'g',tab:2,items:[{id:'neg',custom:true,def:null}]},
 {id:'lente',name:'Lente y perspectiva',scope:'g',tab:2,items:[{id:'lenteAuto',custom:true,def:0},s('dist','Distorsión',-100),s('vigLente','Luz de las esquinas',-100),s('vineta','Viñeta'),s('persV','Perspectiva vertical',-100),s('persH','Perspectiva horizontal',-100)]}
];
export const HUES=[['r','Rojos','#d8433b'],['n','Naranjas','#e08a3c'],['a','Amarillos','#d9c33f'],['v','Verdes','#58a745'],['q','Turquesas','#3fb0ae'],['z','Azules','#4674d1'],['m','Violetas','#8a57cf'],['g','Magentas','#c94f9c']].map(([id,name,hex])=>({id,name,hex}));
export const FACE={},GLOBAL={};
for(const S of SECTIONS)for(const i of S.items)if(i.def!==undefined)(S.scope==='f'?FACE:GLOBAL)[i.id]=i.def;
FACE.lx=-0.5;FACE.ly=-0.45;
export const PRESETS=[
 {name:'Sin retoque',f:{},g:{}},
 {name:'Natural',f:{suave:45,textura:90,manchas:55,tono:25,brillo:20,ojeras:35,iris:20,nitojo:25,blanco:20,dientes:25},g:{}},
 {name:'Estudio',f:{suave:65,textura:80,manchas:75,tono:40,brillo:40,ojeras:50,iris:35,nitojo:40,blanco:30,dientes:40,ceja:15,luz:30,contorno:15,iluminador:20,peloBrillo:25},g:{}},
 {name:'Belleza',f:{suave:80,textura:70,manchas:90,tono:55,brillo:35,ojeras:65,iris:40,nitojo:50,blanco:35,ceja:25,dientes:45,labial:45,rubor:35,sombra:30,delineador:35,contorno:25,iluminador:35,peloBrillo:35},g:{}},
 {name:'Piel madura',f:{suave:50,textura:110,manchas:50,tono:35,brillo:20,ojeras:45,iris:25,blanco:20,dientes:30,relleno:20},g:{}},
 {name:'Infantil',f:{suave:10,textura:110,manchas:20,iris:20,blanco:10},g:{}},
 {name:'Ejecutivo',f:{suave:40,textura:95,manchas:60,tono:30,brillo:55,ojeras:40,iris:20,dientes:30,relleno:15},g:{desenfoque:25}}
];
