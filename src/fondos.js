// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Fotos usadas como fondo: se guardan en este equipo para poder retomar la edición.
import {mk} from './analysis.js';import {shrink} from './exportar.js';
const M=new Map(),db=()=>new Promise((ok,no)=>{const r=indexedDB.open('foto-fondos',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}),tx=async(m,f)=>{const d=await db();try{return await new Promise((ok,no)=>{const r=f(d.transaction('f',m).objectStore('f'));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});}finally{d.close();}};
export async function addBg(src){const c=shrink(src,4096),id='f'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);M.set(id,c);let kept=true;try{const b=await new Promise(r=>c.toBlob(r,'image/jpeg',.94));await tx('readwrite',s=>s.put(b,id));}catch{kept=false;}return{id,kept};}
export const bgNow=id=>id?M.get(id)||null:null;
export async function loadBg(id){if(!id)return null;if(M.has(id))return M.get(id);let c=null;try{const b=await tx('readonly',s=>s.get(id));if(b){const i=await createImageBitmap(b);c=mk(i.width,i.height);c.getContext('2d').drawImage(i,0,0);i.close();}}catch{}M.set(id,c);return c;}

// Resultados del borrador con IA, con transparencia
export async function addPatch(c){const id='p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);M.set(id,c);let kept=true;try{const b=await new Promise(r=>c.toBlob(r,'image/png'));await tx('readwrite',s=>s.put(b,id));}catch{kept=false;}return{id,kept};}
export const parches=st=>Promise.all((st?.heal||[]).filter(o=>o.t==='i').map(o=>loadBg(o.id)));
