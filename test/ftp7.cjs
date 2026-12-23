// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Prueba el receptor con un cliente que imita a una cámara
const {receptor,local,direcciones}=require('../desktop/ftp.cjs'),net=require('net'),fs=require('fs'),os=require('os'),path=require('path'),crypto=require('crypto');
let mal=0;const ok=(n,x,...r)=>{console.log(x?'OK':'FALLA',n,...r);if(!x)mal++;};
class Cam{constructor(p){this.L=[];this.w=[];this.c=net.connect(p,'127.0.0.1');let b='';this.c.on('error',()=>{});this.c.on('data',d=>{b+=d;for(let i;(i=b.indexOf('\r\n'))>=0;b=b.slice(i+2)){const l=b.slice(0,i);if(/^\d{3} /.test(l)){const f=this.w.shift();f?f(l):this.L.push(l);}}});this.c.on('close',()=>{for(const f of this.w.splice(0))f('cerrado');});}
 lee(){return this.L.length?Promise.resolve(this.L.shift()):new Promise(r=>this.w.push(r));}di(t){this.c.write(t+'\r\n');return this.lee();}
 async entra(u,p){await this.lee();await this.di('USER '+u);return this.di('PASS '+p);}
 async pasv(ext){const r=await this.di(ext?'EPSV':'PASV'),m=ext?/\|\|\|(\d+)\|/.exec(r):/,(\d+),(\d+)\)/.exec(r);return ext?+m[1]:m[1]*256+ +m[2];}
 async manda(n,d,{ext,tarde,activo}={}){let q;if(activo){const s=net.createServer();await new Promise(r=>s.listen(0,'127.0.0.1',r));const p=s.address().port;await this.di(`PORT 127,0,0,1,${p>>8},${p&255}`);s.on('connection',x=>{x.end(d);s.close();});}
  else{const p=await this.pasv(ext),abre=()=>{q=net.connect(p,'127.0.0.1');q.on('error',()=>{});q.end(d);};tarde?setTimeout(abre,300):abre();}
  const a=await this.di('STOR '+n);if(!a.startsWith('150'))return a;return this.lee();}}
(async()=>{const dir=fs.mkdtempSync(path.join(os.tmpdir(),'ftp7-')),V=[];fs.writeFileSync(path.join(dir,'.recibiendo-aabbccddeeff.part'),'x');
 const R=receptor({dir,user:'canon',pass:'clave123',port:22121,aviso:e=>V.push(e),espera:1500}),port=await R.inicia(),foto=crypto.randomBytes(24e6),f2=crypto.randomBytes(9e6),lee=n=>fs.readFileSync(path.join(dir,n));
 ok('limpia restos',!fs.readdirSync(dir).length);const R2=receptor({dir,user:'a',pass:'b',port:22121}),p2=await R2.inicia();ok('puerto ocupado: usa el siguiente',p2===port+1);R2.para();
 let c=new Cam(port);ok('sin sesión no recibe',(await c.lee())&&/^530/.test(await c.di('STOR a.jpg'))&&/^530/.test(await c.di('PASV')));ok('contraseña mala',/^530/.test((await c.di('USER canon'),await c.di('PASS no'))));ok('contraseña buena',/^230/.test((await c.di('USER canon'),await c.di('PASS clave123'))));
 for(const x of ['SYST','TYPE I','PWD','MKD /DCIM/100EOSR6','CWD /DCIM/100EOSR6','NOOP','OPTS UTF8 ON','FEAT'])ok(x,/^2/.test(await c.di(x)));
 ok('RAW por PASV',/^226/.test(await c.manda('IMG_0001.CR3',foto))&&lee('IMG_0001.CR3').equals(foto));ok('SIZE',await c.di('SIZE IMG_0001.CR3')==='213 24000000');
 ok('JPG por EPSV',/^226/.test(await c.manda('IMG_0001.JPG',f2,{ext:1}))&&lee('IMG_0001.JPG').equals(f2));ok('conexión tardía',/^226/.test(await c.manda('IMG_0002.JPG',f2,{tarde:1})));ok('modo activo',/^226/.test(await c.manda('IMG_0003.JPG',f2,{activo:1})));
 ok('repetida idéntica no se duplica',/^226/.test(await c.manda('IMG_0001.JPG',f2))&&!fs.existsSync(path.join(dir,'IMG_0001_2.JPG')));ok('mismo nombre, otra foto: conserva ambas',/^226/.test(await c.manda('IMG_0001.JPG',foto))&&lee('IMG_0001.JPG').equals(f2)&&lee('IMG_0001_2.JPG').equals(foto));
 ok('no sale de la carpeta',/^226/.test(await c.manda('../../../fuera.jpg',f2))&&fs.existsSync(path.join(dir,'fuera.jpg'))&&!fs.existsSync(path.join(dir,'../fuera.jpg')));ok('rechaza lo que no es foto',/^553/.test(await c.manda('virus.sh',f2)));ok('rechaza PORT a otro equipo',/^501/.test(await c.di('PORT 192,168,1,1,20,20')));ok('no deja leer ni borrar',/^502/.test(await c.di('RETR IMG_0001.JPG'))&&/^502/.test(await c.di('DELE IMG_0001.JPG')));
 {const p=await c.pasv(),q=net.connect(p,'127.0.0.1');q.on('error',()=>{});q.write(f2.subarray(0,1e6));await c.di('STOR IMG_0009.JPG');setTimeout(()=>q.resetAndDestroy(),200);ok('envío cortado',/^426/.test(await c.lee()));ok('no deja archivo a medias',!fs.readdirSync(dir).some(x=>/0009|part/.test(x)));}
 {const p=await c.pasv(),q=net.connect(p,'127.0.0.1');q.on('error',()=>{});q.write('abc');await c.di('STOR IMG_0010.JPG');ok('envío detenido: vence',/^426/.test(await c.lee()));q.destroy();}
 ok('sigue sirviendo después',/^226/.test(await c.manda('IMG_0011.JPG',f2)));{const p=await c.pasv(),q=net.connect(p,'127.0.0.1');let t='';q.on('data',d=>t+=d);await c.di('LIST');await c.lee();await new Promise(r=>setTimeout(r,100));ok('LIST',t.includes('IMG_0011.JPG'));}
 {const cs=[1,2,3].map(()=>new Cam(port));await Promise.all(cs.map(x=>x.entra('canon','clave123')));const r=await Promise.all(cs.map((x,i)=>x.manda(`P${i}.JPG`,foto)));ok('tres a la vez',r.every(x=>/^226/.test(x))&&[0,1,2].every(i=>lee(`P${i}.JPG`).equals(foto)));cs.forEach(x=>x.c.destroy());}
 {const b=new Cam(port);await b.lee();let r;for(let i=0;i<8;i++){await b.di('USER canon');r=await b.di('PASS mal'+i);if(!/^530/.test(r))break;}ok('bloquea tras varios intentos',/^421|cerrado/.test(r),r);}
 ok('avisos',V.filter(e=>e.tipo==='foto').length===11&&V.some(e=>e.tipo==='dentro')&&V.some(e=>e.tipo==='clave'),V.filter(e=>e.tipo==='foto').length);
 ok('solo red local',local('192.168.1.5')&&local('::ffff:10.0.0.2')&&local('172.20.10.3')&&!local('8.8.8.8')&&!local('172.32.0.1')&&!local('100.64.0.1'));console.log('   direcciones',JSON.stringify(direcciones()));
 R.para();ok('se detiene',await new Promise(r=>{const q=net.connect(port,'127.0.0.1');q.on('error',()=>r(true));q.on('connect',()=>r(false));}));fs.rmSync(dir,{recursive:true});console.log(mal?`${mal} FALLAS`:'TODO BIEN');process.exit(mal?1:0);})();
