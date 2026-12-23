// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Conexión por wifi con la cámara: datos para configurarla, estado y avisos. El receptor vive en desktop/ftp.cjs
const PASOS=[
 ['Conecta la computadora y la cámara a la misma red wifi. Si estás fuera del estudio, sirve la red que compartes desde el teléfono.'],
 ['En la cámara entra a MENÚ, pestaña de comunicación, ','Transf. imágenes a serv. FTP',' y elige ','Añadir dispositivo para conectar','.'],
 ['Elige la configuración en línea y tu red wifi, y en ','Modo FTP',' selecciona ','FTP','.'],
 ['En la dirección del servidor escribe la dirección y el puerto de arriba.'],
 ['Pon ','Modo pasivo',' en ','Activ.',' y deja el servidor proxy desactivado.'],
 ['En ','Método de inicio de sesión',' elige entrar con contraseña y escribe el usuario y la contraseña de arriba.'],
 ['En ','Carpeta de destino',' elige ','Carpeta principal','.'],
 ['En ','Ajustes de transferencia FTP',' pon ','Transferencia auto',' en ','Activ.',' y en ','Imágenes para transf.',' elige si mandas JPEG, RAW o ambos.']];
export function camara({el,msg,ask,vigila,para,llego,texto}){const D=globalThis.escritorio;let v=null,est='espera',ult='',n=0;
 const donde=()=>v?.ips[0]?`${v.ips[0].ip}, puerto ${v.port}`:'la red local';
 const T=()=>(est==='dentro'?'Cámara conectada':est==='llega'?'Recibiendo '+ult:est==='foto'?`Recibida: ${ult} · ${n} ${n===1?'foto':'fotos'}`:`Esperando a la cámara en ${donde()}`);
 D?.avisosCamara?.(a=>{if(a.tipo==='dentro'){if(est==='espera')est='dentro';}else if(a.tipo==='recibiendo'){est='llega';ult=a.name;}
  else if(a.tipo==='foto'){est='foto';ult=a.name;if(!a.repetida)n++;if(/\.(hif|heif|heic)$/i.test(a.name))msg('La cámara mandó una foto HEIF. Quedó guardada, pero la app no abre ese formato: elige JPEG o RAW en la cámara.',12000);else llego(a.name,a.size);}
  else if(a.tipo==='error'){est='dentro';msg(a.motivo==='disco'?'El disco está lleno: no se guardó '+a.name+'.':a.motivo==='red'?`Se cortó el envío de ${a.name}. La cámara lo intentará de nuevo; la foto sigue en su tarjeta.`:`No se pudo guardar ${a.name} en la carpeta.`,10000);}
  else if(a.tipo==='clave')msg('La cámara intentó entrar con otro usuario o contraseña. Revisa los datos de conexión.',9000);else if(a.tipo==='fuera'&&est==='dentro')est='espera';texto();});
 async function abre(){if(!D?.camara)return msg('Recibir fotos de la cámara necesita la app de escritorio, para Mac o Windows.',8000);v=await D.camara('ver');
  const box=el('div',{className:'cam'});const pinta=()=>{const fila=(a,b,c='')=>el('div',{},el('span',{textContent:a}),el('b',{textContent:b,className:c})),ip=v.ips[0];
   box.replaceChildren(el('div',{className:'fld'},el('span',{textContent:v.ruta?'Se guardan en «'+v.name+'»':'Elige dónde guardar las fotos'}),el('button',{type:'button',textContent:v.ruta?'Cambiar carpeta':'Elegir carpeta',async onclick(){const a=v.activo;v=await D.camara('carpeta');if(a&&!v.activo&&v.ruta)await empieza();pinta();}})),
    ...(ip?[el('div',{className:'datos'},fila('Dirección del servidor',ip.ip),fila('Puerto',String(v.port).padStart(5,'0')),fila('Usuario',v.user),fila('Contraseña',v.pass)),...(v.ips.length>1?[el('p',{className:'hint',textContent:'Si no conecta, prueba con '+v.ips.slice(1).map(x=>x.ip).join(' o ')+'. Tu computadora está en más de una red.'})]:[]),...(v.antes?[el('p',{className:'hint',textContent:`La dirección cambió: antes era ${v.antes}. Actualízala en la cámara.`})]:[])]:[el('p',{className:'hint',textContent:'Tu computadora no está en una red wifi. Conéctala y vuelve a abrir esta ventana.'})]),
    el('details',{open:!v.antes&&!n},el('summary',{},el('span',{textContent:'Cómo configurar la Canon EOS R6 Mark II, una sola vez'})),el('ol',{},...PASOS.map(p=>el('li',{},...p.map((t,i)=>i%2?el('b',{textContent:t}):t))))),
    el('p',{className:'hint',textContent:'La primera vez, la computadora puede preguntar si permites conexiones entrantes: acepta, y en Windows marca solo redes privadas. Úsalo en tu propia red, no en un wifi público. Las fotos también se quedan en la tarjeta de la cámara.'}));};
  pinta();if(!await ask('Conectar cámara por wifi',[box],v.activo?'Cerrar':'Recibir fotos',v.activo)||v.activo)return;
  if(!v.ruta){v=await D.camara('carpeta');if(!v.ruta)return;}await empieza();}
 async function empieza(){para();try{v=await D.camara('iniciar');}catch(e){console.error(e);return msg('No se pudo empezar a recibir fotos. Cierra otros programas que usen FTP y vuelve a intentar.',9000);}est='espera';n=0;if(!await vigila(v.name,v.ruta,{texto:T,alto:()=>D.camara('parar')}))return void D.camara('parar');if(!v.ips.length)msg('Conecta la computadora a la red wifi de la cámara.',8000);}
 return{abre};}
