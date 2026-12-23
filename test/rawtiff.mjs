// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Exporta un RAW completo a TIFF de 16 bits. Uso: node test/rawtiff.mjs <ruido de color>
import {start} from './lib.mjs';import fs from 'fs';const n=+(process.argv[2]??25),o=`/tmp/raw${n}.tif`,{b,p,go}=await start(),T=Date.now();await go('test/sony.ARW');console.log(n,'abre',Date.now()-T);
await p.evaluate(n=>{app.cur.st.g.ruidoC=n;app.paint();},n);await p.waitForTimeout(500);await p.click('#save');await p.selectOption('#db select','tiff');const t=Date.now();const w=p.waitForEvent('download',{timeout:240000});await p.click('#dk');const d=await w;await d.saveAs(o);console.log(n,'exporta',Date.now()-t,fs.statSync(o).size,await p.textContent('#msg'));await b.close();
