// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Fondo nuevo sin cabello ajeno. Uso: node test/quien6.mjs foto fondo prefijo-de-salida [x,y de quien se quita]
import {start} from './lib.mjs';const [F,G,O,Q]=process.argv.slice(2),{b,p,go}=await start(),w=ms=>p.waitForTimeout(ms);
const fin=async()=>{for(let i=0;i<300;i++){await w(400);if(!/Separando/.test(await p.textContent('#msg')))break;}await w(900);};
await go(F);await p.evaluate(()=>document.querySelectorAll('#ctl details').forEach(d=>d.open=/fondo/i.test(d.textContent.slice(0,14))));const t=Date.now();await p.locator('#ctl input[type=file]').setInputFiles(G);await w(1200);await p.screenshot({path:O+'_0.png'});await fin();console.log('separar',(Date.now()-t)/1000,'s',await p.textContent('#msg'));await p.screenshot({path:O+'_1.png'});
const save=async n=>{const u=await p.evaluate(async()=>{const B=await app.develop(app.cur,{type:'jpeg',q:.95}),u=new Uint8Array(await B.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);});(await import('fs')).writeFileSync(n,Buffer.from(u,'base64'));};await save(O+'.jpg');
if(Q){const [x,y]=Q.split(',').map(Number);await p.getByText('Quitar a alguien').click();const r=await p.locator('#gl').boundingBox();await p.mouse.click(r.x+r.width*x,r.y+r.height*y);await fin();await p.screenshot({path:O+'_2.png'});await save(O+'_q.jpg');await p.click('#undo');await fin();console.log('deshacer',await p.evaluate(()=>app.cur.st.quien.menos.length)===0);}
await p.evaluate(()=>[...document.querySelectorAll('button')].find(x=>x.textContent==='Quitar a alguien').scrollIntoView({block:'center'}));await p.screenshot({path:O+'_u.png'});await b.close();
