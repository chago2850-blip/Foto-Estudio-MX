// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Arma un GGUF de mentira con la forma de FLUX.2 klein 4B: gguf({d,bloques,solos,tipo,nombre,relleno})
exports.gguf=({d=3072,bloques=5,solos=20,tipo=2,nombre='',relleno=1000}={})=>{const P=[],u4=n=>{const b=Buffer.alloc(4);b.writeUInt32LE(n);P.push(b);},u8=n=>{const b=Buffer.alloc(8);b.writeBigUInt64LE(BigInt(n));P.push(b);},s=t=>{u8(Buffer.byteLength(t));P.push(Buffer.from(t));};
 P.push(Buffer.from('GGUF'));u4(3);const T=[];for(let i=0;i<bloques;i++)T.push([`double_blocks.${i}.img_attn.qkv.weight`,[d,d*3]]);for(let i=0;i<solos;i++)T.push([`single_blocks.${i}.linear1.weight`,[d,d*9]]);u8(T.length);u8(2);s('general.name');u4(8);s(nombre);s('lista');u4(9);u4(4);u8(2);u4(1);u4(2);for(const[n,q]of T){s(n);u4(q.length);q.forEach(u8);u4(tipo);u8(0);}P.push(Buffer.alloc(relleno,7));return Buffer.concat(P);};
