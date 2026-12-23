// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Corrección de lente en RAW, TIFF con tamaño, marca y datos de cámara
import {start} from './lib.mjs';const {b,p,go}=await start();await go('test/sony.ARW');console.log('lente',await p.evaluate(()=>JSON.stringify([app.cur.lens,app.cur.st.g.lenteAuto])));await p.click('#t2');await p.waitForTimeout(400);await p.screenshot({path:'/tmp/n1.png'});
const shot=n=>p.locator('#gl').screenshot({path:n});await shot('/tmp/n_on.png');await p.evaluate(()=>{app.cur.st.g.lenteAuto=0;app.paint();});await p.waitForTimeout(600);await shot('/tmp/n_off.png');
await p.evaluate(()=>{app.cur.st.g.lenteAuto=1;app.cur.st.g.ruidoC=0;app.paint();});await p.click('#save');const S=p.locator('#db select');await S.nth(0).selectOption('tiff');await S.nth(2).selectOption('2048');await S.nth(5).selectOption('texto');await p.locator('#db input[type=text]').nth(1).fill('© Prueba');await p.waitForTimeout(200);const w=p.waitForEvent('download',{timeout:60000});await p.click('#dk');await (await w).saveAs('/tmp/lente.tif');console.log('tiff listo');await b.close();
