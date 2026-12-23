// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Receptor de fotos por la red local. Es un servidor FTP pequeño que solo guarda fotos en una carpeta:
// no deja leer, borrar ni cambiar nada, y no acepta equipos de fuera de la red local.
const net=require('net'),fs=require('fs'),path=require('path'),os=require('os'),crypto=require('crypto');
const ACEPTA=/\.(jpe?g|png|tiff?|arw|cr2|cr3|crw|nef|nrw|dng|raf|orf|rw2|pef|srw|x3f|3fr|iiq|erf|mrw|rwl|kdc|dcr|hif|heif|heic)$/i;
const limpia=a=>String(a||'').replace(/^::ffff:/i,'');
const local=a=>{a=limpia(a);return/^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a)||a==='::1'||/^fe[89ab]/i.test(a)||/^f[cd]/i.test(a);};
const igual=(a,b)=>{const h=x=>crypto.createHash('sha256').update(String(x)).digest();return crypto.timingSafeEqual(h(a),h(b));};
const VIRTUAL=/^(lo|utun|awdl|llw|bridge|vmnet|vbox|docker|veth|vethernet|tailscale|wg|tun|tap)/i;
function direcciones(){const o=[];for(const [n,L] of Object.entries(os.networkInterfaces()))for(const i of L||[])if((i.family==='IPv4'||i.family===4)&&!i.internal&&local(i.address))o.push({ip:i.address,red:n,raro:VIRTUAL.test(n)||i.address.startsWith('169.254.')});const b=o.filter(x=>!x.raro);return(b.length?b:o).map(({ip,red})=>({ip,red}));}
const huella=f=>new Promise((ok,no)=>{const h=crypto.createHash('sha256');fs.createReadStream(f).on('data',d=>h.update(d)).on('end',()=>ok(h.digest('hex'))).on('error',no);});
// Da nombre definitivo sin tocar lo que ya existe. Si la cámara repite un envío idéntico, no lo duplica
async function coloca(tmp,dir,name){const x=path.extname(name),b=name.slice(0,name.length-x.length),n=(await fs.promises.stat(tmp)).size;let h=null;
 for(let i=1;i<10000;i++){const f=path.join(dir,i===1?name:`${b}_${i}${x}`);try{await fs.promises.writeFile(f,'',{flag:'wx'});}catch(e){if(e.code!=='EEXIST')throw e;const s=await fs.promises.stat(f);if(s.isFile()&&s.size===n){h??=await huella(tmp);if(await huella(f)===h){await fs.promises.unlink(tmp);return{name:path.basename(f),size:n,repetida:true};}}continue;}
  try{await fs.promises.rename(tmp,f);}catch(e){await fs.promises.unlink(f).catch(()=>{});throw e;}return{name:path.basename(f),size:n,repetida:false};}throw new Error('demasiadas fotos con el mismo nombre');}
function receptor({dir,user,pass,port=2121,aviso=()=>{},reposo=15*60e3,espera=60e3}){
 const socks=new Set(),malos=new Map(),vistos=new Map();let sesiones=0;
 const srv=net.createServer(c=>{const ip=limpia(c.remoteAddress);if(!local(ip)||sesiones>=8){c.destroy();return;}sesiones++;sesion(c,ip);});
 srv.maxConnections=64;
 function sesion(c,ip){let buf='',nombre=null,dentro=false,cwd='/',pasv=null,activo=null,cola=Promise.resolve(),fin=false;socks.add(c);c.setNoDelay(true);c.setTimeout(reposo);
  const di=t=>{if(!c.destroyed)c.write(t+'\r\n');},cierraPasv=()=>{if(pasv){pasv.srv.close();pasv.sock?.destroy();pasv=null;}};
  c.on('error',()=>{});c.on('timeout',()=>{di('421 Tiempo agotado');c.end();});c.on('close',()=>{fin=true;sesiones--;socks.delete(c);cierraPasv();if(dentro)aviso({tipo:'fuera',ip});});
  const donde=a=>path.posix.normalize(path.posix.join('/',a.startsWith('/')?'':cwd,a.replace(/\\/g,'/'))).replace(/(.)\/$/,'$1');
  // Un puerto por foto; solo entra el mismo equipo que inició sesión
  const abrePasv=()=>new Promise((ok,no)=>{cierraPasv();const s=net.createServer({pauseOnConnect:true}),p={srv:s,sock:null,llega:null};s.maxConnections=1;s.on('connection',q=>{if(limpia(q.remoteAddress)!==ip||p.sock){q.destroy();return;}socks.add(q);q.on('close',()=>socks.delete(q));q.on('error',()=>{});p.sock=q;p.llega?.(q);});s.on('error',no);s.listen(0,limpia(c.localAddress),()=>{pasv=p;activo=null;ok(s.address().port);});});
  const datos=()=>new Promise((ok,no)=>{const t=setTimeout(()=>no(new Error('sin conexión de datos')),Math.min(espera,20e3)),va=q=>{clearTimeout(t);ok(q);};
   if(pasv){const p=pasv;pasv=null;const listo=q=>{p.srv.close();va(q);};setTimeout(()=>p.srv.close(),Math.min(espera,20e3)).unref();if(p.sock)listo(p.sock);else p.llega=listo;}
   else if(activo){const q=net.connect({host:activo.host,port:activo.port,localAddress:limpia(c.localAddress)});activo=null;socks.add(q);q.on('close',()=>socks.delete(q));q.once('connect',()=>va(q));q.once('error',e=>{clearTimeout(t);no(e);});}else{clearTimeout(t);no(new Error('sin PASV'));}});
  async function recibe(arg){const full=donde(arg),name=path.posix.basename(full).normalize('NFC').replace(/[\u0000-\u001f<>:"|?*\\/]/g,'_').replace(/^\.+/,'').replace(/[. ]+$/,'').slice(-180);
   if(!ACEPTA.test(name)){cierraPasv();return di('553 Solo se reciben fotos');}if(!pasv&&!activo)return di('425 Falta PASV o PORT');
   const tmp=path.join(dir,`.recibiendo-${crypto.randomBytes(6).toString('hex')}.part`);di('150 Enviar');let q,ws,corta;
   try{q=await datos();}catch{cierraPasv();return di('425 No se abrió la conexión de datos');}
   aviso({tipo:'recibiendo',name});
   try{ws=fs.createWriteStream(tmp,{flags:'wx'});c.setTimeout(0);await new Promise((ok,no)=>{let acabo=false;q.setTimeout(espera,()=>no(Object.assign(new Error('se cortó el envío'),{red:1})));q.on('error',e=>no(Object.assign(e,{red:1})));q.on('end',()=>acabo=true);q.on('close',()=>acabo||no(Object.assign(new Error('se cortó el envío'),{red:1})));c.once('close',corta=()=>acabo||no(Object.assign(new Error('se perdió la cámara'),{red:1})));ws.on('error',no);ws.on('finish',ok);q.pipe(ws);q.resume();});
    if(!(await fs.promises.stat(tmp)).size)throw Object.assign(new Error('llegó vacía'),{red:1});
    const r=await coloca(tmp,dir,name);vistos.set(full,r.size);if(vistos.size>5000)vistos.delete(vistos.keys().next().value);di('226 Recibida');aviso({tipo:'foto',...r});}
   catch(e){q.destroy();ws?.destroy();await fs.promises.unlink(tmp).catch(()=>{});di(e.red?'426 Envío interrumpido':e.code==='ENOSPC'?'452 Disco lleno':'451 No se pudo guardar');aviso({tipo:'error',name,motivo:e.red?'red':e.code==='ENOSPC'?'disco':'guardar'});}
   finally{c.off('close',corta);if(!c.destroyed)c.setTimeout(reposo);}}
  async function lista(arg,corta){if(!pasv&&!activo)return di('425 Falta PASV o PORT');const d=donde(arg.replace(/^-\S+\s*/,'')||'.'),z=x=>String(x).padStart(2,'0'),t=new Date(),M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][t.getMonth()];di('150 Lista');let q;try{q=await datos();}catch{return di('425 No se abrió la conexión de datos');}
   const L=[...vistos].filter(([f])=>path.posix.dirname(f)===d).map(([f,n])=>corta?path.posix.basename(f):`-rw-r--r-- 1 foto foto ${n} ${M} ${z(t.getDate())} ${z(t.getHours())}:${z(t.getMinutes())} ${path.posix.basename(f)}`);q.end(L.map(x=>x+'\r\n').join(''));q.resume();di('226 Fin');}
  const C={USER(a){nombre=a;dentro=false;di('331 Falta la contraseña');},
   async PASS(a){const m=malos.get(ip);if(m&&m.n>=6&&Date.now()-m.t<5*60e3){di('421 Demasiados intentos');return c.end();}const ok=igual(nombre??'',user)&igual(a,pass);if(ok){malos.delete(ip);dentro=true;di('230 Listo');return aviso({tipo:'dentro',ip});}malos.set(ip,{n:(m&&Date.now()-m.t<5*60e3?m.n:0)+1,t:Date.now()});await new Promise(r=>setTimeout(r,400));aviso({tipo:'clave',ip});di('530 Usuario o contraseña incorrectos');},
   QUIT(){di('221 Adiós');c.end();},FEAT(){di('211-Funciones\r\n EPSV\r\n PASV\r\n SIZE\r\n UTF8\r\n211 Fin');},SYST(){di('215 UNIX Type: L8');},NOOP(){di('200 OK');},OPTS(){di('200 OK');},AUTH(){di('502 Usa el modo FTP');}};
  const D={TYPE(){di('200 OK');},MODE(a){di(/^s$/i.test(a)?'200 OK':'504 No disponible');},STRU(a){di(/^f$/i.test(a)?'200 OK':'504 No disponible');},ALLO(){di('202 OK');},SITE(){di('202 OK');},ABOR(){cierraPasv();di('226 OK');},REST(a){di(a==='0'?'350 OK':'502 No disponible');},STAT(){di('211 Foto Estudio MX');},
   PWD(){di(`257 "${cwd.replace(/"/g,'""')}"`);},CWD(a){cwd=donde(a||'/').slice(0,500);di('250 OK');},CDUP(){cwd=donde('..');di('250 OK');},MKD(a){di(`257 "${donde(a).replace(/"/g,'""')}"`);},
   async PASV(){const l=limpia(c.localAddress);if(!net.isIPv4(l))return di('425 Usa EPSV');const p=await abrePasv();di(`227 Entrando en modo pasivo (${l.replace(/\./g,',')},${p>>8},${p&255})`);},async EPSV(){const p=await abrePasv();di(`229 Entrando en modo pasivo (|||${p}|)`);},
   PORT(a){const n=a.split(',').map(Number),h=n.slice(0,4).join('.'),p=n[4]*256+n[5];if(n.length!==6||h!==ip||!(p>=1024&&p<65536))return di('501 Dirección no válida');cierraPasv();activo={host:h,port:p};di('200 OK');},
   EPRT(a){const m=/^(.)([12])\1([^|]+)\1(\d+)\1$/.exec(a);if(!m||limpia(m[3])!==ip||!(+m[4]>=1024&&+m[4]<65536))return di('501 Dirección no válida');cierraPasv();activo={host:ip,port:+m[4]};di('200 OK');},
   SIZE(a){const n=vistos.get(donde(a));di(n===undefined?'550 No existe':'213 '+n);},LIST:a=>lista(a,false),NLST:a=>lista(a,true),STOR:recibe};
  Object.assign(D,{XPWD:D.PWD,XCWD:D.CWD,XMKD:D.MKD,XCUP:D.CDUP});
  async function orden(l){const m=/^([A-Za-z]{3,4})(?: (.*))?$/.exec(l);if(!m)return di('500 No entiendo');const k=m[1].toUpperCase(),f=Object.hasOwn(C,k)?C[k]:Object.hasOwn(D,k)?D[k]:null;if(!f)return di('502 No disponible');if(!Object.hasOwn(C,k)&&!dentro)return di('530 Falta iniciar sesión');await f(m[2]??'');}
  c.setEncoding('utf8');c.on('data',d=>{buf+=d;for(let i;(i=buf.indexOf('\n'))>=0;){const l=buf.slice(0,i).replace(/\r$/,'');buf=buf.slice(i+1);cola=cola.then(()=>fin||orden(l)).catch(()=>di('451 Error'));}if(buf.length>2048)c.destroy();});
  di('220 Foto Estudio MX');}
 return{async inicia(){for(const f of await fs.promises.readdir(dir))if(/^\.recibiendo-[0-9a-f]{12}\.part$/.test(f))await fs.promises.unlink(path.join(dir,f)).catch(()=>{});
   for(let p=port;;p++)try{await new Promise((ok,no)=>{srv.once('error',no);srv.listen(p,'0.0.0.0',()=>{srv.removeListener('error',no);ok();});});srv.on('error',()=>{});return p;}catch(e){if(e.code!=='EADDRINUSE'||p>=port+10)throw e;}},
  para(){srv.close();for(const s of socks)s.destroy();}};}
module.exports={receptor,direcciones,local};
