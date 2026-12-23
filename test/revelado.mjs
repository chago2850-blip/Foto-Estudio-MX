// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
import {start} from './lib.mjs';import fs from 'fs';const {b,p,go}=await start();
await go('/tmp/uno.jpg');await p.click('#t2');await p.waitForTimeout(300);await p.selectOption('#rat','4:5');await p.locator('#ang').fill('6');await p.waitForTimeout(600);await p.screenshot({path:'/tmp/v1.png'});
await p.keyboard.press('Escape');await p.click('#cropb');await p.click('#cropb');await p.waitForTimeout(600);await p.click('#pts');
await p.evaluate(()=>{const g=app.cur.st.g;g.temp=0;document.querySelectorAll('#ctl2 details').forEach(d=>d.open=['curvas','tonos'].includes(d.querySelector('summary').textContent.toLowerCase())||/Curva|Color por/.test(d.textContent.slice(0,16)));});
const c=p.locator('#ctl2 .cv');const x=await c.boundingBox();await p.mouse.click(x.x+x.width*.25,x.y+x.height*.82);await p.mouse.click(x.x+x.width*.75,x.y+x.height*.15);await p.waitForTimeout(500);await p.screenshot({path:'/tmp/v2.png'});
const before=await p.evaluate(()=>JSON.stringify(app.cur.st));
console.log('curva',await p.evaluate(()=>app.cur.st.g.curva.m.length),'dim',await p.textContent('#dim'));
await p.click('#save');await p.selectOption('#db select','tiff');const[d]=await Promise.all([p.waitForEvent('download',{timeout:50000}),p.click('#dk')]);await d.saveAs('/tmp/rev.tif');console.log(d.suggestedFilename(),fs.statSync('/tmp/rev.tif').size);
await p.reload();await p.evaluate(()=>app.ready);await go('/tmp/uno.jpg');console.log('se conserva',before===await p.evaluate(()=>JSON.stringify(app.cur.st)),await p.textContent('#msg'));await b.close();
