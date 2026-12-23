// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Corrección automática de lente con datos de Lensfun (CC BY-SA 3.0).
let DB=null;export const setDB=d=>{DB=d;};
const nrm=s=>String(s||'').toLowerCase().replace(/f\/(?=\d)/g,'f').replace(/\bf(?=\d)/g,'f').replace(/[()+,]/g,' ').replace(/(\d)\s*mm/g,'$1mm ').replace(/\b(rf-s|ef-s|ef-m|rf|ef)(?=\d)/g,'$1 ').replace(/\b(f\d+(?:\.\d+)?(?:-\d+(?:\.\d+)?)?)l\b/g,'$1 l').replace(/\s+/g,' ').trim();
// Lentes de montura anterior, usados con el adaptador de la marca
const ADAP={'Canon RF':['Canon EF','Canon EF-S'],'Nikon Z':['Nikon F AF','Nikon F AI-S','Nikon F'],'Sony E':['Sony Alpha','Minolta AF']};
const toks=s=>new Set(nrm(s).split(/[\s|]+/).filter(Boolean)),nums=s=>(nrm(s).match(/\d+(\.\d+)?/g)||[]).map(Number);
export function findLens(info){if(!DB||!info?.lens||!info.model)return null;const mk=nrm(info.make).split(' ')[0],md=nrm(info.model);let cam=null;
 for(const k in DB.c){const [a,b]=k.split('|');if(a.split(' ')[0]===mk&&(nrm(b)===md||nrm(a+' '+b)===md||nrm(mk+' '+b)===md)){cam=DB.c[k];break;}}if(!cam)return null;
 const T=toks(info.lens),N=nums(info.lens);if(N.length<2)return null;let best=null,bs=0;
 for(const l of DB.l){if(cam[1]&&l[2].length&&![cam[1],...(ADAP[cam[1]]||[])].some(m=>l[2].includes(m)))continue;if(l[3]>cam[0]*1.06)continue;for(const n of l[1]){const m=nums(n);if(m.length<2||m.length!==N.length||m.some((x,i)=>Math.abs(x-N[i])>.051))continue;
   const t=toks(n);if(!T.has(mk))t.delete(mk);let c=0;for(const x of t)if(T.has(x))c++;const s=c/Math.max(t.size,T.size)+(nrm(info.lens).includes(nrm(l[0]))?.05:0)-Math.abs(l[3]-cam[0])*.05;if(s>bs){bs=s;best=l;}}}
 if(!best||bs<.6)return null;const f=info.focal,ap=info.aperture||8,q=best[3]/cam[0],D=best[5].slice().sort((a,b)=>a[0]-b[0]);let d=null,v=null;
 if(D.length&&f>0){let i=D.findIndex(x=>x[0]>=f);if(i<0)i=D.length-1;const a=D[Math.max(0,i-1)],b=D[i],t=b[0]===a[0]?1:Math.max(0,Math.min(1,(f-a[0])/(b[0]-a[0])));d=[1,2,3,4,5].map(j=>a[j]*(1-t)+b[j]*t);}
 if(best[6].length&&f>0){let w=0;v=[0,0,0];for(const x of best[6]){const e=1/(1e-4+(Math.log(x[0]/f)*3)**2+Math.log(x[1]/ap)**2)**2;w+=e;for(let j=0;j<3;j++)v[j]+=x[2+j]*e;}v=v.map(x=>x/w);}
 return d||v?{name:best[1][0],d:d||[1,0,0,0,0],v:v||[0,0,0],q}:null;}
