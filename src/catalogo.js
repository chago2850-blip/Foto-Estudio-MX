// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Catálogo: recuerda todas las fotos que han pasado por la app, con sus palabras clave, para buscarlas sin abrir su carpeta.
const M=new Map();let lista=null;
const db=()=>new Promise((ok,no)=>{const r=indexedDB.open('foto-catalogo',1);r.onupgradeneeded=()=>r.result.createObjectStore('fotos',{keyPath:'k'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);});
const tx=async(m,f)=>{const d=await db();try{return await new Promise((ok,no)=>{const t=d.transaction('fotos',m),r=f(t.objectStore('fotos'));t.oncomplete=()=>ok(r?.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error);});}finally{d.close();}};
export const abre=()=>lista??=tx('readonly',s=>s.getAll()).then(L=>{for(const r of L)if(!M.has(r.k))M.set(r.k,r);}).catch(e=>console.error(e));
export const plano=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export const limpiaKw=s=>s.split(/[,;\n]/).map(x=>x.trim().replace(/\s+/g,' ').slice(0,60)).filter(Boolean);
export const claves=k=>M.get(k)?.kw||[];
export const usadas=()=>{const c=new Map();for(const r of M.values())for(const w of r.kw)c.set(w,(c.get(w)||0)+1);return[...c].sort((a,b)=>b[1]-a[1]).map(x=>x[0]);};
const guarda=L=>tx('readwrite',s=>{for(const r of L)s.put(r);});
// Registra o completa una foto; nunca borra palabras clave ya puestas
export async function registra(k,d){await abre();const a=M.get(k),r={k,kw:[],...a,...Object.fromEntries(Object.entries(d).filter(([,v])=>v)),t:Date.now()};r.kw=a?.kwm?a.kw:[...new Set([...(a?.kw||[]),...(d.kw||[])])];if(a&&['name','dir','ruta','date','cam','lens'].every(q=>a[q]===r[q])&&a.th&&a.kw.length===r.kw.length)return;M.set(k,r);await guarda([r]);}
// Alta rápida de una carpeta completa; la miniatura llega después
export async function altas(L){await abre();const N=L.filter(d=>{const a=M.get(d.k);return!a||!a.name||d.dir&&a.dir!==d.dir||d.ruta&&a.ruta!==d.ruta;}).map(d=>{const a=M.get(d.k),r={kw:[],t:Date.now(),...d,...a,dir:d.dir||a?.dir||'',ruta:d.ruta||a?.ruta||''};r.name??=d.name;M.set(d.k,r);return r;});if(N.length)await guarda(N);}
export async function ponClaves(ks,agrega,quita){await abre();const q=new Set(quita.map(plano)),L=ks.map(k=>{const r={k,name:k.split('|')[0],...M.get(k)},kw=(r.kw||[]).filter(w=>!q.has(plano(w)));for(const w of agrega)if(!kw.some(x=>plano(x)===plano(w)))kw.push(w);r.kw=kw;r.kwm=1;M.set(k,r);return r;});await guarda(L);}
const texto=r=>plano([r.name,r.dir,r.cam,r.lens,...(r.kw||[]),r.date?new Date(r.date).toISOString().slice(0,10):''].join(' '));
export const coincide=(r,q)=>{const T=plano(q).split(/\s+/).filter(Boolean);if(!T.length)return true;const s=texto(r);return T.every(t=>s.includes(t));};
export const dato=k=>M.get(k);
export async function busca(q){await abre();return[...M.values()].filter(r=>r.name&&coincide(r,q)).sort((a,b)=>(b.date||0)-(a.date||0)||a.name.localeCompare(b.name,'es',{numeric:true}));}
export async function olvida(k){M.delete(k);await tx('readwrite',s=>s.delete(k));}
export const total=()=>M.size;
