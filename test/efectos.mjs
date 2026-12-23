// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
import {start} from './lib.mjs';const {b,go,S}=await start();await go('test/business-person.png');
await S('maq',{labial:60,rubor:70,sombra:60,delineador:50,contorno:50,iluminador:50,iris:60});await S('luz',{luz:100,lx:-.8,ly:-.2});await S('luz2',{luz:60,lx:.7,ly:-.5});await S('fondo',{},{reemplazo:100,fondoColor:'#54616b'});await b.close();
