// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Abrir (JPG, PNG, TIFF, RAW) y guardar conservando EXIF.
import UTIF from 'utif';import {mk} from './analysis.js';import {shrink,mark,sharpen} from './exportar.js';import {tagJpeg,tagPng,exifParts,conPerfil,iccDeJpeg} from './tiff.js';import {half,codifica,leeIcc,convierte,pixelesAdobe,ADOBE_SRGB} from './espacio.js';import {leeXmp} from './xmp.js';
const RAW=/\.(arw|cr2|cr3|crw|nef|nrw|dng|raf|orf|rw2|pef|srw|x3f|3fr|iiq|erf|mrw|rwl|kdc|dcr)$/i;
export const isRaw=f=>RAW.test(f.name);
export const isPhoto=f=>RAW.test(f.name)||/\.(jpe?g|png|webp|tiff?)$/i.test(f.name);
// Las fotos leídas del disco por la app de escritorio se convierten a Blob al usarlas
const blob0=async f=>f.disco?new Blob([await f.arrayBuffer()],{type:/png$/i.test(f.name)?'image/png':/webp$/i.test(f.name)?'image/webp':'image/jpeg'}):f;
const blob=async f=>{const b=await blob0(f);if(!/jpe?g$/i.test(f.name))return b;const u=new Uint8Array(await b.slice(0,262144).arrayBuffer()),e=getExif(u),h=e&&conPerfil(u,e);if(!h)return b;let at=2;while(u[at]===255&&(u[at+1]===0xE0||u[at+1]===0xE1))at+=2+(u[at+2]<<8|u[at+3]);return new Blob([b.slice(0,at),h,b.slice(at)],{type:'image/jpeg'});};
const put=(d,w,h)=>{const c=mk(w,h);c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(d.buffer||d),w,h),0,0);return c;};
// ancho: conserva los colores que no caben en sRGB
export async function open(file,A,{fijo=false,ancho=false}={}){
 if(RAW.test(file.name))return openRaw(file,A,fijo,ancho);
 if(/\.tiff?$/i.test(file.name)){const b=await file.arrayBuffer(),i=UTIF.decode(b),p=i.reduce((a,c)=>((c.t256?.[0]||0)>(a.t256?.[0]||0)?c:a));UTIF.decodeImage(b,p);const P=leeIcc(p.t34675),h=tiff16in(p,P,ancho);if(h)return h;if(P&&p.t262?.[0]===2){const r=convierte(new Uint8Array(UTIF.toRGBA8(p)),p.width*p.height,4,255,P,ancho);return{canvas:put(r.rgba,p.width,p.height),hdr:{w:p.width,h:p.height,data:r.data,ancho}};}return{canvas:put(UTIF.toRGBA8(p),p.width,p.height)};}
 const B=await blob(file);if(ancho&&/jpe?g$/i.test(file.name)){const r=await jpgAncho(B);if(r){const exif=getExif(new Uint8Array(await B.slice(0,262144).arrayBuffer()));return{...r,exif,date:exifDate(exif)};}}
 const bm=await createImageBitmap(B),c=mk(bm.width,bm.height);c.getContext('2d').drawImage(bm,0,0);bm.close();
 let exif=null;if(/jpe?g$/i.test(file.name))exif=getExif(new Uint8Array(await file.slice(0,262144).arrayBuffer()));return{canvas:c,exif,date:exifDate(exif)};}
// TIFF de 16 bits por canal: conserva toda la profundidad, útil en negativos escaneados
function tiff16in(p,P,ancho){const B=p.t258||[],n=p.t277?.[0]||B.length||1,ph=p.t262?.[0],w=p.width,h=p.height,N=w*h;if(B[0]!==16||ph!==1&&ph!==2||p.t339&&p.t339[0]!==1||p.t284&&p.t284[0]!==1||p.data.length<N*n*2)return null;const s=p.data,hi=1,lo=0,/* UTIF ya entrega los bytes en orden menor a mayor */c=n>=3?[0,1,2]:[0,0,0];if(P&&n>=3){const v=new Uint16Array(N*3);for(let i=0;i<N;i++)for(let j=0;j<3;j++){const q=(i*n+j)*2;v[i*3+j]=s[q+hi]<<8|s[q+lo];}const r=convierte(v,N,3,65535,P,ancho);return{canvas:put(r.rgba,w,h),hdr:{w,h,data:r.data,ancho}};}
 const T=new Uint16Array(65536);for(let i=0;i<65536;i++)T[i]=half(i/65535);
 const d=new Uint16Array(N*3),o=new Uint8ClampedArray(N*4);for(let i=0;i<N;i++){for(let j=0;j<3;j++){const q=(i*n+c[j])*2,v=s[q+hi]<<8|s[q+lo];d[i*3+j]=T[v];o[i*4+j]=v/257;}o[i*4+3]=255;}return{canvas:put(o,w,h),hdr:{w,h,data:d}};}
export {half};
// JPG con perfil más amplio que sRGB: se leen los valores sin convertir y se pasan a sRGB extendido
async function jpgAncho(B){const P=leeIcc(iccDeJpeg(new Uint8Array(await B.slice(0,1048576).arrayBuffer())));if(!P)return null;const bm=await createImageBitmap(B,{colorSpaceConversion:'none'}),w=bm.width,h=bm.height,c=mk(w,h),g=c.getContext('2d',{willReadFrequently:true});g.drawImage(bm,0,0);bm.close();const r=convierte(g.getImageData(0,0,w,h).data,w*h,4,255,P,true);return{canvas:put(r.rgba,w,h),hdr:{w,h,data:r.data,ancho:true}};}
async function withRaw(file,A,set,use){
 const w=new Worker(A.rawWorker());let id=0;const dead=new Promise((_,no)=>w.onerror=e=>no(new Error(e.message||'No se pudo iniciar el lector de RAW')));dead.catch(()=>{});
 const call=(fn,...args)=>new Promise((ok,no)=>{const k=id++;const h=({data:d})=>{if(d.id!==k)return;w.removeEventListener('message',h);d.error?no(new Error(d.error)):ok(d.out);};w.addEventListener('message',h);dead.catch(no);w.postMessage({id:k,fn,args});});
 try{await call('open',new Uint8Array(await file.arrayBuffer()),set);return await use(call);}finally{w.terminate();}}
const openRaw=(file,A,fijo,ancho)=>withRaw(file,A,{useCameraWb:true,outputColor:ancho?2:1,outputBps:16,userQual:3,highlight:2,noAutoBright:true},async call=>{
 const m=await call('metadata',true).catch(()=>null),r=await call('imageData');if(!r?.data)throw new Error('Formato RAW no compatible');return{...develop16(r,fijo,ancho),exif:m&&makeExif(m),info:m&&{make:m.camera_make,model:m.camera_model,lens:m.lens?.Lens||m.lens?.makernotes?.Lens,focal:m.focal_len,aperture:m.aperture},date:m?.timestamp>0?m.timestamp*1000:0};});
const camara=(a='',b='')=>{a=String(a||'').trim();b=String(b||'').trim();return b.toLowerCase().startsWith(a.split(' ')[0].toLowerCase())?b:(a+' '+b).trim();};
// ---- Vista previa rápida: en RAW usa la imagen que la cámara guarda dentro del archivo
const ROT={3:180,5:270,6:90};
async function rawPreview(file,A){return withRaw(file,A,{},async call=>{const m=await call('metadata',true),t=await call('thumbnailData');if(!t?.data||t.format&&t.format!=='jpeg')throw new Error('Sin vista previa');const d=t.data,ex=d[2]===255&&d[3]===0xE1;return{blob:new Blob([d],{type:'image/jpeg'}),rot:ex?0:ROT[m?.flip]||0,date:m?.timestamp>0?m.timestamp*1000:0,cam:m&&camara(m.camera_make,m.camera_model),lens:m?.lens?.Lens||m?.lens?.makernotes?.Lens||''};});}
async function turn(blob,rot,max){let b=await createImageBitmap(blob);const k=max?Math.min(1,max/Math.max(b.width,b.height)):1,w=Math.max(1,Math.round(b.width*k)),h=Math.max(1,Math.round(b.height*k)),o=rot%180,c=mk(o?h:w,o?w:h),g=c.getContext('2d');g.imageSmoothingQuality='high';g.translate(c.width/2,c.height/2);g.rotate(rot*Math.PI/180);g.drawImage(b,-w/2,-h/2,w,h);b.close();return c;}
const exifDate=e=>{if(!e)return 0;const m=new TextDecoder('latin1').decode(e).match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/);return m?Date.UTC(m[1],m[2]-1,m[3],m[4],m[5],m[6]):0;};
export async function preview(file,A,max){if(RAW.test(file.name)){const p=await rawPreview(file,A);return{bitmap:await turn(p.blob,p.rot,max),date:p.date,cam:p.cam,lens:p.lens};}
 if(/\.tiff?$/i.test(file.name))return{bitmap:shrink((await open(file,A)).canvas,max),date:0};
 let date=0,cam='',lens='',kw=[];if(/jpe?g$/i.test(file.name)){const u=new Uint8Array(await file.slice(0,262144).arrayBuffer()),e=getExif(u),P=exifParts(e),t=(L,n)=>{const x=L.find(q=>q[0]===n);return x?new TextDecoder().decode(x[3]).replace(/\0[^]*/,'').trim():'';};date=exifDate(e);cam=camara(t(P.i0,271),t(P.i0,272));lens=t(P.ex,0xA434);kw=leeXmp(u);}return{bitmap:await turn(await blob(file),0,max),date,cam,lens,kw};}
export async function previewUrl(file,A){if(RAW.test(file.name)){const p=await rawPreview(file,A);if(!p.rot)return URL.createObjectURL(p.blob);const c=await turn(p.blob,p.rot);return URL.createObjectURL(await new Promise(r=>c.toBlob(r,'image/jpeg',.9)));}
 if(/\.tiff?$/i.test(file.name)){const c=(await open(file,A)).canvas;return URL.createObjectURL(await new Promise(r=>c.toBlob(r,'image/jpeg',.9)));}return URL.createObjectURL(await blob(file));}
// Crea el bloque EXIF de un RAW con los datos de la cámara
function makeExif(m){const E=new TextEncoder(),z=n=>String(n).padStart(2,'0'),d=m.timestamp>0?new Date(m.timestamp*1000):null,when=d&&`${d.getUTCFullYear()}:${z(d.getUTCMonth()+1)}:${z(d.getUTCDate())} ${z(d.getUTCHours())}:${z(d.getUTCMinutes())}:${z(d.getUTCSeconds())}`;
 const S=(t,v)=>{v=String(v||'').trim();if(!v)return null;const b=E.encode(v+'\0');return[t,2,b.length,b];},H=(t,v)=>v>0&&v<65536?[t,3,1,new Uint8Array([v&255,v>>8,0,0])]:null,R=(t,n,q)=>{if(!(n>0))return null;const v=new DataView(new ArrayBuffer(8));v.setUint32(0,n,true);v.setUint32(4,q,true);return[t,5,1,new Uint8Array(v.buffer)];};
 const sh=m.shutter,L=m.lens||{},ex=[sh>0?sh<.4?R(0x829A,1,Math.round(1/sh)):R(0x829A,Math.round(sh*10),10):null,R(0x829D,Math.round(m.aperture*10),10),H(0x8827,Math.round(m.iso_speed)),when&&S(0x9003,when),R(0x920A,Math.round(m.focal_len*10),10),H(0xA405,Math.round(L.FocalLengthIn35mmFormat||0)),S(0xA434,L.Lens||L.makernotes?.Lens)].filter(Boolean);
 const i0=[S(0x010F,m.camera_make),S(0x0110,m.camera_model),H(0x0112,1),when&&S(0x0132,when),S(0x013B,m.artist),[0x8769,4,1,null]].filter(Boolean);
 const size=I=>2+I.length*12+4+I.reduce((a,x)=>a+(x[3]&&x[3].length>4?x[3].length+x[3].length%2:0),0),o1=8+size(i0),T=new Uint8Array(o1+size(ex)),v=new DataView(T.buffer);T.set([73,73,42,0,8,0,0,0]);i0.find(x=>x[0]===0x8769)[3]=new Uint8Array([o1&255,o1>>8,0,0]);
 const put=(I,at)=>{v.setUint16(at,I.length,true);let x=at+2+I.length*12+4;I.forEach(([t,y,c,b],i)=>{const p=at+2+i*12;v.setUint16(p,t,true);v.setUint16(p+2,y,true);v.setUint32(p+4,c,true);if(b.length>4){v.setUint32(p+8,x,true);T.set(b,x);x+=b.length+b.length%2;}else T.set(b,p+8);});};put(i0,8);put(ex,o1);
 const n=T.length+8,o=new Uint8Array(n+2);o.set([255,0xE1,n>>8,n&255,69,120,105,102,0,0]);o.set(T,10);return o;}
// Pasa el RAW a 16 bits flotantes y fija un brillo inicial; lo que rebasa el blanco se conserva para recuperarlo con Altas luces
function develop16(r,fijo,ancho){const w=r.width,h=r.height,n=w*h,s=r.data instanceof Uint16Array?r.data:new Uint16Array(r.data.buffer,r.data.byteOffset,r.data.byteLength>>1),k=Math.round(s.length/n);if(k<3)ancho=false;const H=new Uint32Array(1024);let c=0;
 const g1=k>2?1:0,b1=k>2?2:0,M=ADOBE_SRGB,l9=x=>x<.081?x/4.5:((x+.099)/1.099)**2.2222,e9=x=>x<.018?Math.max(0,x)*4.5:Math.min(1,1.099*x**.45-.099);for(let i=0;i<n;i+=17){let y;if(ancho){/* el brillo inicial se mide en sRGB para que la foto se vea igual */const [a,b,q]=[0,g1,b1].map(j=>l9(s[i*k+j]/65535));y=65535*(e9(M[0]*a+M[1]*b+M[2]*q)*.2126+e9(M[3]*a+M[4]*b+M[5]*q)*.7152+e9(M[6]*a+M[7]*b+M[8]*q)*.0722);}else y=s[i*k]*.2126+s[i*k+g1]*.7152+s[i*k+b1]*.0722;H[y>>6]++;c++;}let a=0,i=1023;for(;i>0&&a<c*.01;i--)a+=H[i];
 let m=0;for(let q=0;m<1023&&q<c*.5;m++)q+=H[m];
 // La ganancia se aplica en luz lineal, como una exposición real
 const lin=x=>x<.081?x/4.5:((x+.099)/1.099)**2.2222,enc=x=>x<=.0031308?x*12.92:1.055*x**(1/2.4)-.055,g99=.88/lin((i+1)/1024),gain=fijo?1:Math.min(10,Math.max(1,g99,Math.min(g99*1.6,.13/lin(Math.max(1,m)/1024)))),L=new Uint16Array(65536),B=new Uint8ClampedArray(65536);for(let j=0;j<65536;j++){const x=enc(lin(j/65535)*gain);L[j]=half(x);B[j]=x*255;}
 if(ancho){const C=x=>lin(x)*gain,q=convierte(s,n,k,65535,{M:ADOBE_SRGB,C:[C,C,C]},true);return{canvas:put(q.rgba,w,h),hdr:{w,h,data:q.data,ancho:true},raw:true};}
 const d=new Uint16Array(n*3),o=new Uint8ClampedArray(n*4);for(let j=0;j<n;j++){const x=s[j*k],y=s[j*k+g1],z=s[j*k+b1];d[j*3]=L[x];d[j*3+1]=L[y];d[j*3+2]=L[z];o[j*4]=B[x];o[j*4+1]=B[y];o[j*4+2]=B[z];o[j*4+3]=255;}
 return{canvas:put(o,w,h),hdr:{w,h,data:d},raw:true};}
function getExif(b){let i=2;while(i<b.length-4&&b[i]===255){const m=b[i+1],n=b[i+2]<<8|b[i+3];if(m===0xE1&&b[i+4]===69&&b[i+5]===120&&i+2+n<=b.length){const e=b.slice(i,i+2+n),t=10,le=e[t]===73,r=(p,z)=>{let v=0;for(let k=0;k<z;k++)v+=e[p+(le?k:z-1-k)]*2**(8*k);return v;};
   const d=t+r(t+4,4);if(d+2>e.length)return null;const c=r(d,2);for(let k=0;k<c;k++){const p=d+2+k*12;if(p+10<=e.length&&r(p,2)===0x112){e[p+8]=le?1:0;e[p+9]=le?0:1;}}return e;}if(m===0xDA)break;i+=2+n;}return null;}
export async function encode(img,{type='jpeg',q=.95,exif,xm=null,max=0,logo=null,nit=0,esp='srgb',...wm}={}){let c=mk(img.width,img.height);c.getContext('2d').putImageData(img,0,0);c=shrink(c,max);if(nit){const g=c.getContext('2d'),d=g.getImageData(0,0,c.width,c.height);sharpen(d.data,c.width,c.height,4,nit,255);g.putImageData(d,0,0);}if(esp==='adobe'&&wm.wm&&wm.wm!=='no'){const m=mark(mk(c.width,c.height),wm,logo),g=m.getContext('2d'),d=g.getImageData(0,0,m.width,m.height);pixelesAdobe(d.data);g.putImageData(d,0,0);c.getContext('2d').drawImage(m,0,0);}else c=mark(c,{wm:'no',...wm},logo);
 const b=await new Promise(r=>c.toBlob(r,'image/'+type,q));if(!b)throw new Error('No hubo memoria para guardar la foto');return type==='jpeg'?tagJpeg(b,exif,xm,esp):type==='png'?tagPng(b,exif,xm,esp):b;}
export function save(blob,name){const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);}
