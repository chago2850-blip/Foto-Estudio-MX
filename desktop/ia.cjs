// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Reconstrucción con IA para «Quitar persona». Descarga el modelo una sola vez, cuando la persona lo pide,
// y lo ejecuta en esta computadora con stable-diffusion.cpp. Las fotos nunca se envían a internet.
const fs=require('fs'),path=require('path'),os=require('os'),https=require('https'),crypto=require('crypto'),{spawn}=require('child_process'),{convierte}=require('./ajuste.cjs');
const G='https://huggingface.co/manishdashsharma/flux2-klein-4b-gguf/resolve/37899b123f28719962abcbd2a259eef6fd28c787/',S='https://huggingface.co/slopshop/erase-v1/resolve/0bb45298a0f4dde0affed10c73f8ad05ad26de48/';
// Cada archivo queda fijo a una versión y se comprueba completo antes de usarlo
const ARCHIVOS=[
 {n:'textos.safetensors',u:S+'prompt_embeds.safetensors',b:7880872,h:'71be1eb20caac35c8e8f3f176316b052b2fc0ccc27b254ba921068cdd00d21bc'},
 {n:'borrar.safetensors',u:S+'erase_v1_diffusers.safetensors',b:192703480,h:'9e368402d994d0b62ee4f2c85aded2d7c26288db95c46456f1aeeb105e06455f',
  // Se guarda ya convertido a los nombres que entiende el motor
  pasa:convierte,n2:'ajuste.safetensors',b2:216289368,h2:'5717184c24b2afb27cf57cc05d2b0556c6bd0b23da7ebf46d5a7ccc7ded50c0a'},
 {n:'imagen.safetensors',u:G+'flux2-vae.safetensors',b:336211292,h:'868fe7b343cc8f3a19dbcfcafbc3d5f888802be3f89bd81b65b3621a066ce8f3'},
 {n:'modelo.gguf',u:G+'flux-2-klein-4b-q4_0.gguf',b:2256889280,h:'9c5939d55e3ac76e3a700029770fcc5e1b873d12c2a6d22c6c3fec217488e718'}];
const TOTAL=ARCHIVOS.reduce((a,x)=>a+x.b,0),PERMITIDO=h=>h==='huggingface.co'||h.endsWith('.huggingface.co')||h.endsWith('.hf.co'),FUERZA=.5,PASOS=4;
const tam=f=>{try{return fs.statSync(f).size;}catch{return-1;}};
// dir: donde se guarda el modelo. motor: ejecutable. guion: borra.dgl. pide: https.get, o uno de prueba
function ia({dir,motor,guion,avisa=()=>{},pide=https.get,archivos=ARCHIVOS,espera=2000}){const total=archivos===ARCHIVOS?TOTAL:archivos.reduce((a,x)=>a+x.b,0),ruta=x=>path.join(dir,x.n),fin=x=>path.join(dir,x.n2||x.n),listo=x=>tam(fin(x))===(x.b2||x.b);let baja=null,corre=null,sinGrafica=false;
 const lista=()=>archivos.every(listo),hechos=()=>archivos.reduce((a,x)=>a+(listo(x)?x.b:Math.max(0,tam(ruta(x)),tam(ruta(x)+'.parte'))),0);
 const estado=()=>({motor:tam(motor)>0,lista:lista(),bajando:!!baja,total,hechos:hechos(),ocupada:!!corre});
 const abre=(u,desde,s,saltos=0)=>new Promise((ok,no)=>{const d=new URL(u);if(d.protocol!=='https:'||!PERMITIDO(d.hostname))return no(Object.assign(new Error('dirección no permitida'),{fin:true}));const r=pide(d,{headers:{'User-Agent':'FotoEstudioMX',...(desde?{Range:`bytes=${desde}-`}:{})},signal:s},q=>{if([301,302,303,307,308].includes(q.statusCode)&&q.headers.location){q.resume();if(saltos>5)return no(new Error('demasiadas redirecciones'));return abre(new URL(q.headers.location,d).href,desde,s,saltos+1).then(ok,no);}ok(q);});r.setTimeout(60000,()=>r.destroy(new Error('la conexión dejó de responder')));r.on('error',no);});
 const suma=(f,s)=>new Promise((ok,no)=>{const h=crypto.createHash('sha256'),r=fs.createReadStream(f,{highWaterMark:1<<20,signal:s});r.on('data',d=>h.update(d));r.on('end',()=>ok(h.digest('hex')));r.on('error',no);});
 async function uno(x,s){const f=ruta(x),t=f+'.parte';if(listo(x))return;
  for(let fallas=0;tam(t)<x.b;){const desde=Math.max(0,tam(t));try{const q=await abre(x.u,desde,s);if(desde&&q.statusCode===200){fs.rmSync(t,{force:true});}else if(q.statusCode!==(desde?206:200)){q.resume();const e=new Error(q.statusCode===429?'el servidor pide esperar unos minutos':'el servidor respondió '+q.statusCode);e.fin=q.statusCode<500&&q.statusCode!==429;throw e;}
    let ya=q.statusCode===206?desde:0,ult=0;const o=fs.createWriteStream(t,{flags:q.statusCode===206?'a':'w'});try{for await(const d of q){ya+=d.length;if(ya>x.b){const e=new Error('el archivo no tiene el tamaño esperado');e.fin=true;e.mal=true;throw e;}if(!o.write(d))await new Promise((ok,no)=>{o.once('drain',ok);o.once('error',no);});const n=Date.now();if(n-ult>400){ult=n;avisa({tipo:'baja',hechos:Math.min(total,hechos()),total});}}}finally{await new Promise(ok=>{o.on('error',ok);o.end(ok);});}
    if(tam(t)<x.b)throw new Error('la conexión se cortó');fallas=0;}
   catch(e){if(e.mal)fs.rmSync(t,{force:true});if(s.aborted||e.fin||e.code==='ENOSPC'||++fallas>5)throw e;await new Promise((ok,no)=>{const w=setTimeout(ok,espera*2**fallas);s.addEventListener('abort',()=>{clearTimeout(w);no(new Error('detenida'));},{once:true});});}}
  avisa({tipo:'comprueba',hechos:hechos(),total});if(await suma(t,s)!==x.h){fs.rmSync(t,{force:true});throw new Error('un archivo llegó dañado; vuelve a intentarlo');}if(x.pasa){const o=x.pasa(await fs.promises.readFile(t));if(o.length!==x.b2||crypto.createHash('sha256').update(o).digest('hex')!==x.h2)throw new Error('no se pudo preparar un archivo');await fs.promises.writeFile(fin(x)+'.parte',o);fs.renameSync(fin(x)+'.parte',fin(x));fs.rmSync(t,{force:true});return;}fs.renameSync(t,f);}
 async function descarga(){if(baja)return estado();if(lista())return estado();const c=baja=new AbortController();try{await fs.promises.mkdir(dir,{recursive:true});try{const d=await fs.promises.statfs(dir),falta=total-hechos();if(d.bavail*d.bsize<falta+1e9)throw Object.assign(new Error(`falta espacio en el disco: se necesitan ${((falta+1e9)/1e9).toFixed(1)} GB libres`),{espacio:1});}catch(e){if(e.espacio)throw e;}
   for(const x of archivos)await uno(x,c.signal);}catch(e){if(c.signal.aborted)return{...estado(),bajando:false,detenida:true};throw e;}finally{baja=null;}return estado();}
 // Reconstruye: recibe los PNG de la página y devuelve otro PNG. Los archivos de paso se borran siempre
 async function genera({foto,oculta,chica,semilla}){if(corre)throw new Error('ya hay una reconstrucción en marcha');if(!lista())throw new Error('falta descargar la IA');const est=corre={};let t=null;
  try{t=await fs.promises.mkdtemp(path.join(os.tmpdir(),'foto-estudio-'));const f=n=>path.join(t,n);for(const [n,d] of [['foto',foto],['oculta',oculta],['chica',chica]])await fs.promises.writeFile(f(n+'.png'),Buffer.from(d),{mode:0o600});
   const g=await fs.promises.readFile(guion,'utf8'),i=g.indexOf('\nfn pixels')+1,pasa=equipo=>{const v={model_path:ruta(archivos[3]),lora_path:fin(archivos[1]),vae_path:ruta(archivos[2]),text_path:ruta(archivos[0]),photo:f('foto.png'),hidden:f('oculta.png'),small:f('chica.png'),output_path:f('sale.png'),equipo,seed:Math.abs(semilla|0)||1,steps:PASOS,fuerza:FUERZA};
    fs.writeFileSync(f('pasos.dgl'),g.slice(0,i)+'var {\n'+Object.entries(v).map(([k,x])=>`    ${k} = ${JSON.stringify(x)}\n`).join('')+'}\n\n'+g.slice(i));if(est.para)throw new Error('detenida');
    return new Promise((ok,no)=>{const p=est.p=spawn(motor,['-M','dgl','--script',f('pasos.dgl')],{cwd:t,windowsHide:true,stdio:['ignore','pipe','pipe']});let log='';const lee=d=>{const x=String(d);log=(log+x).slice(-6000);for(const m of x.matchAll(/(\d+)\/(\d+)\s*-\s*[\d.]+\s*(?:s\/it|it\/s)/g))if(+m[2]===PASOS)avisa({tipo:'paso',paso:+m[1],pasos:PASOS});};p.stdout.on('data',lee);p.stderr.on('data',lee);p.on('error',no);p.on('close',(c,sig)=>{if(est.para)return no(new Error('detenida'));if(c===0&&tam(f('sale.png'))>0)return ok();console.error(log);const e=log.match(/\[E\][^\n]*/g);no(new Error((sig==='SIGKILL'||/fail\w*[^\n]*alloc|alloc\w*[^\n]*fail|(out of|insufficient|too less|device|host) memory/i.test(log))&&c!==0?'no alcanzó la memoria; cierra otras apps y vuelve a intentarlo':`la IA se detuvo (${sig||c})${e?': '+e[e.length-1].slice(4,200):''}`));});});};
   // Si la tarjeta gráfica no puede, se repite con el procesador, que tarda más
   if(sinGrafica)await pasa('cpu');else try{await pasa('');}catch(e){if(est.para)throw e;console.error('sin tarjeta gráfica:',e.message);avisa({tipo:'procesador'});await pasa('cpu');sinGrafica=!/memoria/.test(e.message);}
   return await fs.promises.readFile(f('sale.png'));}
  finally{corre=null;if(t)await fs.promises.rm(t,{recursive:true,force:true}).catch(()=>{});}}
 const para=()=>{if(corre){corre.para=true;corre.p?.kill('SIGKILL');}},paraBaja=()=>baja?.abort();
 async function borra(){paraBaja();para();for(const x of archivos)for(const f of [ruta(x),fin(x)])for(const s of ['','.parte'])await fs.promises.rm(f+s,{force:true});return estado();}
 return{estado,descarga,genera,para,paraBaja,borra};}
module.exports={ia,ARCHIVOS,TOTAL};
