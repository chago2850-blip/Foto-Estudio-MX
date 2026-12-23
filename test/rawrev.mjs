// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
import {start} from './lib.mjs';const {b,p,go}=await start();const T=Date.now(),l=m=>console.log(Date.now()-T,m);await go('test/sony.ARW');l('abierta');await p.click('#t2');
const G=async(g,n)=>{const r=await p.evaluate(g=>{Object.assign(app.cur.st.g,g);app.ui();app.paint();return new Promise(k=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const c=document.createElement('canvas');c.width=520;c.height=347;const x=c.getContext('2d');x.drawImage(document.getElementById('gl'),0,0,520,347);const d=x.getImageData(0,0,520,347).data;let s=0;for(let i=1;i<d.length;i+=4)s+=d[i];k([s/(d.length/4),c.toDataURL('image/png')]);})));},g);l(n+' media '+r[0].toFixed(1));(await import('fs')).writeFileSync('/tmp/'+n+'.png',Buffer.from(r[1].split(',')[1],'base64'));};
await G({},'w0');await G({altas:-100,bajas:60},'w1');await G({altas:0,bajas:0,hsl:{v:[-60,20,0]},definicion:60},'w2');await b.close();
