// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
import {chromium} from 'playwright';import path from 'path';import fs from 'fs';
export async function start(){const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--no-sandbox']});
const p=await b.newPage({viewport:{width:1360,height:860},acceptDownloads:true});p.on('console',m=>['error','warning'].includes(m.type())&&!/GL Driver|TensorFlow/.test(m.text())&&console.log('LOG',m.text().slice(0,300)));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file://'+path.resolve('dist/Foto Estudio MX.html'));await p.evaluate(()=>app.ready);
const go=async f=>{await p.setInputFiles('#file',f);for(let i=0;i<120;i++){await p.waitForTimeout(400);if(!await p.evaluate(()=>/Analizando/.test(document.getElementById('msg').textContent)))break;}await p.waitForTimeout(700);};
const S=async(n,f,g={})=>{const u=await p.evaluate(async([f,g])=>{const c=app.cur;for(const F of c.st.faces){for(const k in F)if(typeof F[k]=='number'&&!['lx','ly'].includes(k))F[k]=k=='textura'?80:0;Object.assign(F,f);}for(const k in c.st.g)if(typeof c.st.g[k]=='number')c.st.g[k]=0;Object.assign(c.st.g,g);const b=await app.develop(c,{type:'png'});const r=new FileReader();return new Promise(k=>{r.onload=()=>k(r.result);r.readAsDataURL(b);});},[f,g]);fs.writeFileSync('/tmp/o_'+n+'.png',Buffer.from(u.split(',')[1],'base64'));};
return{b,p,go,S};}
