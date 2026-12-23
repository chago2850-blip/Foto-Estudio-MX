// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Cuentagotas y arrastre de recorte
import {start} from './lib.mjs';const {b,p,go}=await start();await go('/tmp/gris.png');await p.click('#t2');await p.getByText('Elegir punto neutro').click();await p.mouse.click(500,400);await p.waitForTimeout(400);
console.log(await p.evaluate(()=>{const g=document.getElementById('gl'),c=document.createElement('canvas');c.width=g.width;c.height=g.height;const x=c.getContext('2d');x.drawImage(g,0,0);return[app.cur.st.g.temp,app.cur.st.g.matiz,[...x.getImageData(300,300,1,1).data]];}));
await p.keyboard.press('r');await p.waitForTimeout(300);const v=await p.locator('#gl').boundingBox();await p.mouse.move(v.x+1,v.y+1);await p.mouse.down();await p.mouse.move(v.x+v.width*.25,v.y+v.height*.25,{steps:4});await p.mouse.up();await p.keyboard.press('Enter');await p.waitForTimeout(400);
console.log(await p.evaluate(()=>[app.cur.st.geo.crop,document.getElementById('gl').width,document.getElementById('gl').height]),await p.textContent('#dim'));await p.click('#undo');console.log(await p.evaluate(()=>app.cur.st.geo.crop));await b.close();
