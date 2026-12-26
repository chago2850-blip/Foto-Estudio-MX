// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// App de escritorio: abre la misma página de Foto Estudio MX en su propia ventana.
const {app,BrowserWindow,Menu,dialog,ipcMain,session,powerSaveBlocker}=require('electron'),path=require('path'),fs=require('fs'),crypto=require('crypto'),{receptor,direcciones}=require('./ftp.cjs'),{ia}=require('./ia.cjs');
const PAGE=path.join(__dirname,'Foto Estudio MX.html'),FOTO=/\.(jpe?g|png|webp|tiff?|arw|cr2|cr3|crw|nef|nrw|dng|raf|orf|rw2|pef|srw|x3f|3fr|iiq|erf|mrw|rwl|kdc|dcr)$/i;
let win=null,ready=false,queue=[];const dirs=new Set();
app.setName('Foto Estudio MX');if(process.platform==='win32')app.setAppUserModelId('mx.fotoestudio.app');app.commandLine.appendSwitch('disable-component-update');
// Ningún nombre de internet se resuelve, tampoco para el propio navegador interno
app.commandLine.appendSwitch('host-resolver-rules','MAP * ~NOTFOUND');app.commandLine.appendSwitch('no-proxy-server');
if(!app.requestSingleInstanceLock())app.quit();
const send=async list=>{queue.push(...list.filter(f=>FOTO.test(f)));if(!ready||!win)return;const L=queue;queue=[];const o=[];for(const f of L)try{const s=await fs.promises.stat(f);o.push({name:path.basename(f),mtime:Math.floor(s.mtimeMs),data:await fs.promises.readFile(f)});}catch(e){console.error(e.message);}if(o.length){win.show();win.webContents.send('fotos',o);}};
app.on('open-file',(e,f)=>{e.preventDefault();send([f]);if(app.isReady()&&!win)open();});app.on('second-instance',(_,a)=>{if(win){if(win.isMinimized())win.restore();win.focus();}send(a.slice(1));});
function open(){ready=false;win=new BrowserWindow({width:1440,height:900,minWidth:900,minHeight:600,backgroundColor:'#191919',title:'Foto Estudio MX',webPreferences:{preload:path.join(__dirname,'preload.cjs'),contextIsolation:true,sandbox:true,nodeIntegration:false,spellcheck:false}});
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));win.webContents.on('will-navigate',e=>e.preventDefault());win.on('closed',()=>{win=null;ready=false;paraCam();IA?.para();});win.webContents.on('did-start-navigation',d=>{if(d.isMainFrame&&!d.isSameDocument)paraCam();});win.loadFile(PAGE);}
const mine=e=>win&&e.sender===win.webContents;
ipcMain.handle('listo',e=>{if(mine(e)){ready=true;send([]);}});
ipcMain.handle('guardar',async(e,name,data)=>{if(!mine(e))return null;const r=await dialog.showSaveDialog(win,{title:'Guardar foto',buttonLabel:'Guardar',defaultPath:path.join(app.getPath('pictures'),path.basename(String(name))),filters:[{name:'Foto',extensions:[path.extname(String(name)).slice(1)||'jpg']}]});if(r.canceled||!r.filePath)return null;await fs.promises.writeFile(r.filePath,Buffer.from(data));return path.basename(r.filePath);});
ipcMain.handle('guardarUnion',async(e,name,data,dir)=>{if(!mine(e))return null;const R=recientes(),d=R.includes(dir)?dir:R[0]||app.getPath('pictures'),r=await dialog.showSaveDialog(win,{title:'Guardar foto unida',buttonLabel:'Guardar',defaultPath:path.join(d,path.basename(String(name))),filters:[{name:'TIFF',extensions:['tif']}]});if(r.canceled||!r.filePath)return null;await fs.promises.writeFile(r.filePath,Buffer.from(data));const s=await fs.promises.stat(r.filePath);const c=path.dirname(r.filePath);return{name:path.basename(r.filePath),ruta:R.includes(c)?c:'',mtime:Math.floor(s.mtimeMs)};});
ipcMain.handle('carpeta',async e=>{if(!mine(e))return null;const r=await dialog.showOpenDialog(win,{title:'Carpeta para las fotos exportadas',buttonLabel:'Exportar aquí',properties:['openDirectory','createDirectory']});if(r.canceled||!r.filePaths[0])return null;dirs.add(r.filePaths[0]);return r.filePaths[0];});
// Carpetas de sesión: la página solo puede leer fotos de carpetas que la persona eligió
const LISTA=()=>path.join(app.getPath('userData'),'carpetas.json'),recientes=()=>{try{return JSON.parse(fs.readFileSync(LISTA(),'utf8')).filter(x=>typeof x==='string').slice(0,500);}catch{return[];}},leibles=new Set();
ipcMain.handle('recientes',e=>mine(e)?recientes().slice(0,4).map(ruta=>({ruta,name:path.basename(ruta)})):[]);
ipcMain.handle('sesion',async(e,ruta)=>{if(!mine(e))return null;let d=ruta;if(d){if(!recientes().includes(d)&&!leibles.has(d))throw new Error('carpeta no autorizada');}else{const r=await dialog.showOpenDialog(win,{title:'Abrir carpeta de fotos',buttonLabel:'Abrir',properties:['openDirectory']});d=!r.canceled&&r.filePaths[0];if(!d)return null;}
 const files=[];for(const n of await fs.promises.readdir(d))if(!n.startsWith('.')&&FOTO.test(n))try{const s=await fs.promises.stat(path.join(d,n));if(s.isFile())files.push({name:n,size:s.size,lastModified:Math.floor(s.mtimeMs)});}catch{}
 leibles.add(d);if(files.length&&recientes()[0]!==d)fs.writeFileSync(LISTA(),JSON.stringify([d,...recientes().filter(x=>x!==d)].slice(0,500)));return{ruta:d,name:path.basename(d)||d,files};});
ipcMain.handle('leer',async(e,dir,name,a,b)=>{if(!mine(e)||!leibles.has(dir)||path.basename(name)!==name||!FOTO.test(name))throw new Error('archivo no autorizado');const f=path.join(dir,name);if(a===undefined)return fs.promises.readFile(f);const h=await fs.promises.open(f);try{const u=Buffer.alloc(Math.max(0,b-a)),{bytesRead}=await h.read(u,0,u.length,a);return u.subarray(0,bytesRead);}finally{await h.close();}});
// Escribe solo en carpetas elegidas en el diálogo y nunca encima de otro archivo
ipcMain.handle('escribir',async(e,dir,name,data,sub)=>{if(!mine(e)||!dirs.has(dir))throw new Error('carpeta no autorizada');if(sub){const q=path.basename(String(sub));if(q!==sub||/^\.+$/.test(q))throw new Error('nombre de carpeta no válido');dir=path.join(dir,q);await fs.promises.mkdir(dir,{recursive:true});}const n=path.basename(String(name)),x=path.extname(n),b=n.slice(0,n.length-x.length);for(let i=1;;i++){const f=path.join(dir,i===1?n:`${b}_${i}${x}`);try{await fs.promises.writeFile(f,Buffer.from(data),{flag:'wx'});return path.basename(f);}catch(q){if(q.code!=='EEXIST')throw q;}}});
// Fotos por wifi: la página puede iniciar y parar el receptor; la carpeta siempre se elige en el diálogo
const CAM=()=>path.join(app.getPath('userData'),'camara.json');let rx=null;
const clave=()=>Array.from({length:8},()=>'abcdefghjkmnpqrstuvwxyz23456789'[crypto.randomInt(31)]).join('');
function camara(){let c={};try{c=JSON.parse(fs.readFileSync(CAM(),'utf8'))||{};}catch{}const o={dir:typeof c.dir==='string'?c.dir:'',user:'foto',pass:typeof c.pass==='string'&&/^[a-z0-9]{8,}$/.test(c.pass)?c.pass:clave(),port:c.port>=1024&&c.port<65000?c.port:2121,ip:typeof c.ip==='string'?c.ip:''};if(o.pass!==c.pass)recuerda(o);return o;}
const recuerda=o=>fs.writeFileSync(CAM(),JSON.stringify(o),{mode:0o600});
const verCam=()=>{const c=camara(),ips=direcciones();return{ruta:c.dir&&fs.existsSync(c.dir)?c.dir:'',name:path.basename(c.dir),user:c.user,pass:c.pass,port:rx?.port||c.port,ips,antes:c.ip&&ips.length&&!ips.some(x=>x.ip===c.ip)?c.ip:'',activo:!!rx};};
const paraCam=()=>{if(!rx)return;rx.r.para();if(powerSaveBlocker.isStarted(rx.luz))powerSaveBlocker.stop(rx.luz);rx=null;};
ipcMain.handle('camara',async(e,que)=>{if(!mine(e))return null;
 if(que==='carpeta'){const r=await dialog.showOpenDialog(win,{title:'Carpeta para las fotos de la cámara',buttonLabel:'Guardar aquí',properties:['openDirectory','createDirectory']});if(!r.canceled&&r.filePaths[0]){paraCam();recuerda({...camara(),dir:r.filePaths[0]});}}
 else if(que==='parar')paraCam();
 else if(que==='iniciar'&&!rx){const c=camara();if(!verCam().ruta)throw new Error('falta la carpeta');const r=receptor({...c,aviso:a=>{if(a.tipo==='dentro'){const ips=direcciones();if(ips[0]&&!ips.some(x=>x.ip===camara().ip))recuerda({...camara(),ip:ips[0].ip});}win?.webContents.send('camara',a);}}),port=await r.inicia();rx={r,port,luz:powerSaveBlocker.start('prevent-app-suspension')};leibles.add(c.dir);}
 return verCam();});
app.on('will-quit',paraCam);
// Reconstrucción con IA: solo sale a internet para bajar el modelo, y solo cuando la persona pulsa «Descargar»
let IA=null;const laIA=()=>IA??=ia({dir:path.join(app.getPath('userData'),'ia'),motor:path.join(__dirname,'motor',process.platform==='win32'?'sd-cli.exe':'sd-cli'),guion:path.join(__dirname,'borra.dgl'),avisa:a=>{if(win&&!win.isDestroyed())win.webContents.send('ia',a);}});
ipcMain.handle('ia',async(e,que,d)=>{if(!mine(e))return null;const x=laIA(),luz=que==='bajar'||que==='genera'?powerSaveBlocker.start('prevent-app-suspension'):-1;try{if(que==='bajar')return await x.descarga();if(que==='genera')return await x.genera(d);if(que==='parar')x.para();if(que==='pararBaja')x.paraBaja();if(que==='borrar')return await x.borra();return x.estado();}finally{if(luz>=0)powerSaveBlocker.stop(luz);}});
app.on('will-quit',()=>{IA?.para();IA?.paraBaja();});
const click=id=>()=>win?.webContents.executeJavaScript(`(()=>{const b=document.getElementById('${id}');if(b&&!b.disabled&&b.offsetParent)b.click();})()`,true);
const it=(label,accelerator,id)=>({label,accelerator,click:click(id)});
function menu(){const mac=process.platform==='darwin',acerca={label:'Acerca de Foto Estudio MX',click:()=>win?.webContents.executeJavaScript('app.about()')};
 Menu.setApplicationMenu(Menu.buildFromTemplate([...(mac?[{label:'Foto Estudio MX',submenu:[acerca,{type:'separator'},{role:'hide',label:'Ocultar Foto Estudio MX'},{role:'hideOthers',label:'Ocultar otros'},{role:'unhide',label:'Mostrar todo'},{type:'separator'},{role:'quit',label:'Salir de Foto Estudio MX'}]}]:[]),
  {label:'Archivo',submenu:[{label:'Abrir fotos…',accelerator:'CmdOrCtrl+Shift+O',click:()=>win?.webContents.executeJavaScript("document.getElementById('file').click()",true)},{label:'Abrir carpeta…',accelerator:'CmdOrCtrl+Alt+O',click:()=>win?.webContents.executeJavaScript('app.LB.folder()',true)},it('Conectar cámara por wifi…',undefined,'lcam'),{type:'separator'},it('Guardar foto…','CmdOrCtrl+S','save'),it('Exportar fotos visibles…','CmdOrCtrl+E','batch'),...(mac?[{type:'separator'},{role:'close',label:'Cerrar ventana'}]:[{type:'separator'},{role:'quit',label:'Salir'}])]},
  {label:'Edición',submenu:[it('Deshacer','CmdOrCtrl+Z','undo'),it('Rehacer','CmdOrCtrl+Shift+Z','redo'),{type:'separator'},{role:'cut',label:'Cortar'},{role:'copy',label:'Copiar'},{role:'paste',label:'Pegar'},{role:'selectAll',label:'Seleccionar todo'}]},
  {label:'Ver',submenu:[{label:'Biblioteca',click:click('vlib')},{label:'Editar',click:click('vedit')},{type:'separator'},it('Encajar foto','CmdOrCtrl+0','fit'),{role:'togglefullscreen',label:'Pantalla completa'}]},
  {label:'Ventana',role:'windowMenu',submenu:[{role:'minimize',label:'Minimizar'},{role:'zoom',label:'Ampliar'},...(mac?[{role:'front',label:'Traer todo al frente'}]:[])]},...(mac?[]:[{label:'Ayuda',submenu:[acerca]}])]));}
app.whenReady().then(()=>{const s=session.defaultSession;s.setSpellCheckerEnabled(false);
 // La página no usa internet: se bloquea cualquier conexión. La descarga de la IA la hace ia.cjs, aparte
 s.webRequest.onBeforeRequest((d,ok)=>ok({cancel:/^(https?|wss?|ftp):/i.test(d.url)}));
 const page=u=>String(u||'').startsWith('file:');s.setPermissionRequestHandler((w,p,ok,d)=>ok(p==='fileSystem'&&page(d.requestingUrl)||p==='fullscreen'));s.setPermissionCheckHandler((w,p,o)=>p==='fileSystem'&&page(o));
 menu();open();send(process.argv.slice(1));app.on('activate',()=>win?win.show():open());});
app.on('window-all-closed',()=>app.quit());
