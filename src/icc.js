// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Perfiles mínimos, creados aquí con los valores públicos de la norma IEC 61966-2-1 (sRGB) y de Adobe RGB (1998)
export const srgb=()=>perfil(false),adobe=()=>perfil(true);
function perfil(A){const s=x=>Math.round(x*65536),T={},be=(n)=>new DataView(new ArrayBuffer(n)),str=(v,o,t)=>[...t].forEach((c,i)=>v.setUint8(o+i,c.charCodeAt(0)));
 const xyz=a=>{const v=be(20);str(v,0,'XYZ ');a.forEach((x,i)=>v.setInt32(8+i*4,s(x)));return v;},ml=t=>{const v=be(28+t.length*2);str(v,0,'mluc');v.setUint32(8,1);v.setUint32(12,12);str(v,16,'enUS');v.setUint32(20,t.length*2);v.setUint32(24,28);[...t].forEach((c,i)=>v.setUint16(28+i*2,c.charCodeAt(0)));return v;};
 const par=be(32);str(par,0,'para');par.setUint16(8,3);[2.4,1/1.055,.055/1.055,1/12.92,.04045].forEach((x,i)=>par.setInt32(12+i*4,s(x)));const ch=be(44);str(ch,0,'sf32');[1.0479,.0229,-.0502,.0296,.9905,-.0171,-.0092,.0151,.7517].forEach((x,i)=>ch.setInt32(8+i*4,s(x)));
 const gm=be(14);str(gm,0,'curv');gm.setUint32(8,1);gm.setUint16(12,563);const tr=A?gm:par,K=A?[[.60974,.31111,.01947],[.20528,.62567,.06087],[.14919,.06322,.74457]]:[[.4361,.2225,.0139],[.3851,.7169,.0971],[.1431,.0606,.7139]];
 const L=[['desc',ml(A?'Compatible with Adobe RGB (1998)':'sRGB')],['cprt',ml('CC0')],['wtpt',xyz([.9642,1,.8249])],['chad',ch],['rXYZ',xyz(K[0])],['gXYZ',xyz(K[1])],['bXYZ',xyz(K[2])],['rTRC',tr],['gTRC',tr],['bTRC',tr]];
 let o=128+4+L.length*12;const at=new Map();for(const [,v] of L)if(!at.has(v)){at.set(v,o);o+=v.byteLength+(4-v.byteLength%4)%4;}const d=be(o);d.setUint32(0,o);d.setUint32(8,0x04300000);str(d,12,'mntrRGB XYZ ');[2026,1,1,0,0,0].forEach((x,i)=>d.setUint16(24+i*2,x));str(d,36,'acsp');[.9642,1,.8249].forEach((x,i)=>d.setInt32(68+i*4,s(x)));d.setUint32(128,L.length);
 L.forEach(([t,v],i)=>{str(d,132+i*12,t);d.setUint32(136+i*12,at.get(v));d.setUint32(140+i*12,v.byteLength);new Uint8Array(d.buffer).set(new Uint8Array(v.buffer),at.get(v));});return new Uint8Array(d.buffer);}
