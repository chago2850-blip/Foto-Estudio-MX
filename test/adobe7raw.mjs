// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// RAW en Adobe RGB: se ve igual que en sRGB y conserva más color
import {start} from './lib.mjs';import fs from 'fs';const {b,p,go}=await start();await go(process.argv[2]||'test/sony.ARW');console.log(await p.evaluate(()=>app.cur.file.name+' '+JSON.stringify(app.cur.full)));
for(const [n,g] of [['base',{}],['viva',{sat:70,contraste:30}]])for(const esp of ['srgb','adobe']){const t=Date.now(),u=await p.evaluate(async([esp,g])=>{const c=app.cur,k=JSON.stringify(c.st);Object.assign(c.st.g,g);const b=await app.develop(c,{type:'png',esp,max:2000});c.st=JSON.parse(k);const r=new FileReader();return new Promise(k=>{r.onload=()=>k(r.result);r.readAsDataURL(b);});},[esp,g]);console.log(n,esp,Date.now()-t,'ms');fs.writeFileSync(`/tmp/ad/raw_${n}_${esp}.png`,Buffer.from(u.split(',')[1],'base64'));}await b.close();
