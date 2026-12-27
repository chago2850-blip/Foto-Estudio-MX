// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Revisa que un archivo GGUF elegido por la persona sea FLUX.2 klein 4B, el único modelo que entiende borra.dgl.
const fs=require('fs');
// Formatos de número que lee el motor: F32, F16, Q4, Q5, Q8, los «K» y BF16
const TIPOS=new Set([0,1,2,3,6,7,8,10,11,12,13,14,30]);
function encabezado(b){let p=4;const falta=()=>{throw new Error('encabezado incompleto');},n=(k,f)=>{if(p+k>b.length)falta();const v=b[f](p);p+=k;return v;},u4=()=>n(4,'readUInt32LE'),u8=()=>{const v=Number(n(8,'readBigUInt64LE'));if(v>2**48)throw new Error('encabezado dañado');return v;},
  txt=()=>{const k=u8();if(p+k>b.length)falta();const s=b.toString('utf8',p,p+k);p+=k;return s;},TAM={0:1,1:1,2:2,3:2,4:4,5:4,6:4,7:1,10:8,11:8,12:8},
  valor=t=>{if(t===8)return txt();if(t===9){const q=u4(),k=u8();for(let i=0;i<k;i++)valor(q);return null;}if(!TAM[t])throw new Error('encabezado dañado');if(p+TAM[t]>b.length)falta();p+=TAM[t];return null;};
 const version=u4();if(version<2||version>3)throw new Error('versión de GGUF desconocida');const nt=u8(),nk=u8();if(nt>1e5||nk>1e5)throw new Error('encabezado dañado');const kv={},ts=new Map();for(let i=0;i<nk;i++){const k=txt();kv[k]=valor(u4());}
 for(let i=0;i<nt;i++){const k=txt(),d=[];for(let j=u4();j>0;j--)d.push(u8());ts.set(k.replace(/^model\.diffusion_model\./,''),{d,t:u4()});u8();}return{kv,ts};}
// Devuelve null si sirve, o la razón por la que no
async function revisa(f,nombre=''){const h=await fs.promises.open(f);let b;try{b=Buffer.alloc(8<<20);const{bytesRead}=await h.read(b,0,b.length,0);b=b.subarray(0,bytesRead);}finally{await h.close();}
 if(b.toString('latin1',0,4)!=='GGUF')return'no es un modelo GGUF';let e;try{e=encabezado(b);}catch(q){return'no se puede leer: '+q.message;}
 const x=e.ts.get('double_blocks.0.img_attn.qkv.weight');if(!x||x.d[0]!==3072||x.d[1]!==9216||!e.ts.has('double_blocks.4.img_attn.qkv.weight')||e.ts.has('double_blocks.5.img_attn.qkv.weight')||!e.ts.has('single_blocks.19.linear1.weight')||e.ts.has('single_blocks.20.linear1.weight'))return'no es FLUX.2 klein 4B';
 // La variante «base» tiene la misma forma, pero necesita muchos más pasos y otra manera de usarse
 if(/base/i.test(nombre+' '+(e.kv['general.name']||'')))return'es la variante «base», que aquí no da buen resultado';
 // Con dos bits por número la reconstrucción sale borrosa y con fantasmas
 if([...e.ts.values()].filter(t=>t.t===10).length>8)return'está demasiado comprimido (Q2) y da malos resultados';
 for(const t of e.ts.values())if(!TIPOS.has(t.t))return'usa un formato de números que el motor no lee';return null;}
module.exports={revisa,encabezado};
