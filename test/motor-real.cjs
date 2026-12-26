// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Descarga verdadera y una reconstrucción con el motor: node test/motor-real.cjs motor carpeta (con foto.png, oculta.png y chica.png)
const {ia}=require('../desktop/ia.cjs'),fs=require('fs'),path=require('path'),[motor,d]=process.argv.slice(2).map(x=>path.resolve(x));let t=Date.now(),u=0;const s=()=>Math.round((Date.now()-t)/1000)+' s';
const x=ia({dir:path.join(d,'ia'),motor,guion:path.join(__dirname,'../desktop/borra.dgl'),avisa:a=>{if(a.tipo!=='baja'||Date.now()-u>15000){u=Date.now();console.log(s(),JSON.stringify(a));}}});
(async()=>{console.log('descarga',JSON.stringify(await x.descarga()),s());t=Date.now();const l=n=>fs.readFileSync(path.join(d,n+'.png'));fs.writeFileSync(path.join(d,'sale.png'),await x.genera({foto:l('foto'),oculta:l('oculta'),chica:l('chica'),semilla:1}));console.log('reconstruida en',s());})().catch(e=>{console.error(e);process.exit(1);});
