// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Ruido con IA (contra una foto limpia conocida), borrador con IA y cabellos sueltos
import {start} from './lib.mjs';import fs from 'fs';const {b,p,go}=await start();const ok=(n,v,x='')=>console.log(v?'OK':'FALLA',n,x),w=ms=>p.waitForTimeout(ms);
await go('/tmp/ia/ruido.png');const t0=Date.now();
const S=await p.evaluate(async()=>{const c=app.cur;for(const F of c.st.faces)for(const k in F)if(typeof F[k]=='number'&&!['lx','ly','textura'].includes(k))F[k]=0;const S=c.S;app.cur.st.g.ruidoIA=100;app.ui();app.paint();return[S.W,S.H];});
await p.waitForFunction(()=>app.cur.S.den,null,{timeout:200000});const seg=(Date.now()-t0)/1000;await w(400);
const save=async(f,o)=>{const u=await p.evaluate(async o=>{const b=await app.develop(app.cur,{type:'png',...o}),u=new Uint8Array(await b.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);},o);fs.writeFileSync(f,Buffer.from(u,'base64'));};
console.log('tamaño',S,'segundos',seg,'ruido medido',await p.evaluate(()=>[...app.cur.S.den.sg].map(x=>(x*255).toFixed(1)).join(' ')));await p.screenshot({path:'/tmp/ia/a.png'});
await p.evaluate(()=>{const g=app.E.gl;const px=app.E.read(app.E.render(app.cur.S,app.cur.st,{toScreen:false,all:1}));window.R=px;});
fs.writeFileSync('/tmp/ia/limpia.rgba',Buffer.from(await p.evaluate(()=>{let s='';const u=R.data;for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);}),'base64'));
ok('sin errores de WebGL',await p.evaluate(()=>app.E.gl.getError())===0);await b.close();
