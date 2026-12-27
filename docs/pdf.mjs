// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Convierte docs/manual.html en PDF: node docs/pdf.mjs
import {chromium} from 'playwright';import path from 'path';
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']}),p=await b.newPage();await p.goto('file://'+path.resolve('docs/manual.html'));
const mal=await p.evaluate(()=>[...document.images].filter(i=>!i.naturalWidth).map(i=>i.src));if(mal.length)throw new Error('faltan imágenes: '+mal);
await p.pdf({path:'docs/Manual del usuario.pdf',format:'Letter',preferCSSPageSize:true,printBackground:true,tagged:true,outline:true,displayHeaderFooter:true,headerTemplate:'<span></span>',footerTemplate:'<div style="width:100%;font:8px Inter,sans-serif;color:#8a8276;padding:0 18mm;display:flex;justify-content:space-between"><span>Foto Estudio MX · Manual del usuario</span><span class="pageNumber"></span></div>'});await b.close();
