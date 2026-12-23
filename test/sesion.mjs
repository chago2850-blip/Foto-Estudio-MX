// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Biblioteca: calificar, filtrar, copiar ajustes, exportar con marca y tamaño
import {start} from './lib.mjs';import fs from 'fs';const {b,p}=await start();const F=[1,2,3,4,5,6,7].map(i=>`/tmp/ses/IMG_${i}.jpg`);
const ok=(n,c,x='')=>console.log(c?'OK':'FALLA',n,x),ev=f=>p.evaluate(f),wait=async()=>{for(let i=0;i<100;i++){await p.waitForTimeout(300);if(!await ev(()=>/Analizando/.test(document.getElementById('msg').textContent)))break;}await p.waitForTimeout(500);};
await p.setInputFiles('#file',F);await p.waitForTimeout(2500);ok('abre biblioteca',await p.locator('.tile').count()===7);ok('miniaturas',await ev(()=>app.photos.every(p=>p.th)));
await p.keyboard.press('5');await p.keyboard.press('p');await p.keyboard.press('ArrowRight');await p.keyboard.press('3');await p.keyboard.press('ArrowRight');await p.keyboard.press('x');
ok('calificar',await ev(()=>app.photos.slice(0,3).map(p=>p.rate+p.flag).join())==='5si,3,0no');
await p.locator('.tile').nth(3).click();await p.locator('.tile').nth(5).click({modifiers:['Shift']});ok('selección múltiple',/3 sel/.test(await p.textContent('#lsel')));await p.screenshot({path:'/tmp/l1.png'});
await p.keyboard.press('Space');await p.waitForTimeout(600);await p.screenshot({path:'/tmp/l2.png'});await p.keyboard.press('Escape');
await p.selectOption('#lmin','3');ok('filtro',await p.locator('.tile').count()===2);await p.selectOption('#lmin','0');
await p.locator('.tile').first().dblclick();await wait();ok('editar',await ev(()=>app.mode==='edit'&&app.cur.file.name==='IMG_1.jpg'));
await p.selectOption('#preset','Belleza');await ev(()=>{app.cur.st.g.expo=20;app.ui();});await p.click('#t2');await p.locator('#c-temp').fill('30');await p.waitForTimeout(400);await p.click('#t1');
await p.click('#vlib');await p.waitForTimeout(500);await p.locator('.tile').first().click();await p.click('#lcopy');await p.click('#dk');await p.locator('.tile').nth(1).click();await p.locator('.tile').nth(3).click({modifiers:['ControlOrMeta']});await p.click('#lpaste');await p.waitForTimeout(300);
ok('pegar en 2',await p.locator('.tile.has').count()===3);await p.locator('.tile').nth(1).dblclick();await wait();ok('ajustes pegados al abrir',await ev(()=>[app.cur.st.faces[0].suave,app.cur.st.g.temp,app.cur.st.g.expo].join())==='80,30,20',await ev(()=>app.cur.file.name));await p.screenshot({path:'/tmp/l3.png'});
await p.keyboard.press('b');await p.waitForTimeout(300);await ev(()=>{window.showDirectoryPicker=undefined});await p.locator('.tile').nth(0).click();await p.locator('.tile').nth(1).click({modifiers:['ControlOrMeta']});await p.click('#lexp');
const S=i=>p.locator('#db select').nth(i);await S(2).selectOption('1080');await p.locator('#db input[type=text]').first().fill('{sesion}_{n}_{fecha}');await S(5).selectOption('texto');await p.getByPlaceholder('© Tu nombre').fill('© Foto Estudio');await p.waitForTimeout(300);await p.screenshot({path:'/tmp/l4.png'});
const D=[];p.on('download',d=>D.push(d));await p.click('#dk');for(let i=0;i<100&&!/exportadas/.test(await p.textContent('#msg'));i++)await p.waitForTimeout(400);
for(const d of D)await d.saveAs('/tmp/ex_'+d.suggestedFilename());ok('exporta 2',D.length===2,D.map(d=>d.suggestedFilename()).join(' '));
await p.reload();await ev(()=>app.ready);await p.setInputFiles('#file',F);await p.waitForTimeout(1500);ok('calificación y ajustes se conservan',await ev(()=>app.photos[0].rate===5&&app.photos[2].flag==='no')&&await p.locator('.tile.has').count()===3);await b.close();
