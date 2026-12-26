// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// El ajuste para borrar (LoRA) viene con los nombres de la biblioteca Diffusers. stable-diffusion.cpp solo reconoce una parte:
// aquí se pasan todos a los nombres del modelo original, y las tres partes de cada atención (q, k, v) se unen en una.
const BLOQUES=5;
function convierte(d){const n=Number(d.readBigUInt64LE(0)),J=JSON.parse(d.toString('utf8',8,8+n)),b0=8+n,S=k=>{const t=J[k];if(!t||t.dtype!=='F32')throw new Error('el ajuste no tiene la forma esperada: '+k);return{s:t.shape,d:d.subarray(b0+t.data_offsets[0],b0+t.data_offsets[1])};},O=[];
 for(const k of Object.keys(J).sort())if(k.includes('.single_transformer_blocks.'))O.push([k.replace('transformer.single_transformer_blocks.','diffusion_model.single_blocks.').replace('.attn.to_qkv_mlp_proj.','.linear1.').replace('.attn.to_out.','.linear2.'),S(k)]);
 for(let i=0;i<BLOQUES;i++){const p=`transformer.transformer_blocks.${i}.`,q=`diffusion_model.double_blocks.${i}.`;
  for(const [a,b] of [['attn.to_out.0','img_attn.proj'],['attn.to_add_out','txt_attn.proj'],['ff.linear_in','img_mlp.0'],['ff.linear_out','img_mlp.2'],['ff_context.linear_in','txt_mlp.0'],['ff_context.linear_out','txt_mlp.2']])for(const x of 'AB')O.push([`${q}${b}.lora_${x}.weight`,S(`${p}${a}.lora_${x}.weight`)]);
  for(const [L,b] of [[['to_q','to_k','to_v'],'img_attn.qkv'],[['add_q_proj','add_k_proj','add_v_proj'],'txt_attn.qkv']]){const A=L.map(m=>S(`${p}attn.${m}.lora_A.weight`)),B=L.map(m=>S(`${p}attn.${m}.lora_B.weight`)),r=A.reduce((a,t)=>a+t.s[0],0),f=B.reduce((a,t)=>a+t.s[0],0),u=Buffer.alloc(f*r*4);let y=0,x=0;
   O.push([`${q}${b}.lora_A.weight`,{s:[r,A[0].s[1]],d:Buffer.concat(A.map(t=>t.d))}]);for(const t of B){for(let j=0;j<t.s[0];j++)t.d.copy(u,((y+j)*r+x)*4,j*t.s[1]*4,(j+1)*t.s[1]*4);y+=t.s[0];x+=t.s[1];}O.push([`${q}${b}.lora_B.weight`,{s:[f,r],d:u}]);}}
 let o=0;const H={};for(const [k,t] of O){H[k]={dtype:'F32',shape:t.s,data_offsets:[o,o+=t.d.length]};}let h=JSON.stringify(H);h+=' '.repeat((8-h.length%8)%8);const l=Buffer.alloc(8);l.writeBigUInt64LE(BigInt(h.length));return Buffer.concat([l,Buffer.from(h),...O.map(x=>x[1].d)]);}
module.exports={convierte};
