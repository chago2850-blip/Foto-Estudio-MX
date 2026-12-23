// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Datos de cámara al exportar un RAW
import {start} from './lib.mjs';const {b,p,go}=await start();await go('test/sony.ARW');await p.evaluate(()=>{app.cur.st.g.ruidoC=0;app.paint();});await p.waitForTimeout(500);await p.click('#save');await p.locator('#db select').nth(2).selectOption('2048');const w=p.waitForEvent('download',{timeout:60000});await p.click('#dk');await (await w).saveAs('/tmp/exif.jpg');await p.click('#vlib');await p.waitForTimeout(500);await p.screenshot({path:'/tmp/l5.png'});await b.close();
