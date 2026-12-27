// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Marcas de las correcciones: node test/punto9.mjs foto
import {start} from './lib.mjs';let mal=0;const ok=(n,v,x='')=>{console.log(v?'OK':'FALLA',n,x);if(!v)mal++;},{b,p,go}=await start();await go(process.argv[2]);
// Píxeles dibujados encima de la foto
const tinta=()=>p.evaluate(()=>{const c=document.getElementById('ov'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=4)if(d[i])n++;return n;}),fuera=async()=>{await p.mouse.move(700,20);await p.waitForTimeout(250);},q=()=>p.evaluate(()=>app.cur.st.heal.map(o=>o.t));
const foto=()=>p.evaluate(async()=>{const b=await crypto.subtle.digest('SHA-256',await(await app.develop(app.cur,{type:'png'})).arrayBuffer());return[...new Uint8Array(b)].join();});
await p.click('#t3');const r=await p.locator('#gl').boundingBox(),pt=(x,y)=>[r.x+r.width*x,r.y+r.height*y];
await p.click('#m-heal');await p.mouse.click(...pt(.2,.2));await p.waitForTimeout(300);ok('corrector: se ve su punto con el puntero en la foto',await tinta()>0);await fuera();ok('corrector: sin puntos al salir de la foto',await tinta()===0);
await p.click('#m-borra');await p.mouse.click(...pt(.7,.3));await p.waitForFunction(()=>app.cur.st.heal.length===2,null,{timeout:90000});await p.waitForTimeout(400);await fuera();ok('borrador: sin punto',await tinta()===0,(await q()).join());
const B=p.locator('#m-lista button');ok('lista con las dos, la última arriba',(await B.allTextContents()).join()==='2. Borrador con IA,1. Corrector');
const f0=await foto();await B.nth(0).hover();await p.waitForTimeout(150);const m=await tinta();ok('al señalarla se marca',m>50,m);await p.screenshot({path:'/tmp/punto9.png'});ok('la marca no sale en la foto guardada',await foto()===f0);await fuera();ok('al salir se borra la marca',await tinta()===0);
await B.nth(1).click();ok('elige',await B.nth(1).getAttribute('aria-pressed')==='true');await fuera();await p.click('#m-des1');await p.waitForTimeout(400);ok('deshace solo la elegida',(await q()).join()==='i');ok('ya no hay elegida',await p.isDisabled('#m-des1'));await p.click('#undo');await p.waitForTimeout(400);ok('deshacer la regresa',(await q()).length===2);
await p.click('#m-borra');await fuera();await B.nth(1).hover();ok('también se marca sin herramienta',await tinta()>50);await B.nth(0).focus();await p.keyboard.press('Enter');await p.waitForTimeout(150);ok('se elige con el teclado',await B.nth(0).getAttribute('aria-pressed')==='true');
await p.click('#m-des');await p.waitForTimeout(300);ok('deshacer todas',(await q()).length===0&&!await p.isVisible('#m-lista'));await fuera();ok('foto limpia',await tinta()===0);
console.log(mal?mal+' FALLAS':'TODO BIEN');await b.close();
