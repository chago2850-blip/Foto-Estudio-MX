// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Grupo: retoque por rostro y deshacer
import {start} from './lib.mjs';const {b,p,go}=await start();await go('/tmp/grupo.jpg');console.log('rostros',await p.evaluate(()=>app.cur.faces0.length));await p.selectOption('#preset','Belleza');await p.waitForTimeout(400);
await p.locator('#faces button').first().click();await p.locator('#c-suave').fill('10');console.log('solo uno',await p.evaluate(()=>app.cur.st.faces.map(f=>f.suave)));await p.click('#undo');console.log('deshacer',await p.evaluate(()=>app.cur.st.faces.map(f=>f.suave)));await b.close();
