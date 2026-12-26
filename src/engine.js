// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Motor de imagen (WebGL2). No depende de la interfaz: recibe una foto, sus máscaras y un estado JSON.
import {VS,COPY,INIT,PRE,BLUR,retouch,WARP,FINAL,DEN,GEO,HEAL,LAYER,PUNTOS,ACABADO,RANGO,MEZCLA,PARCHE,EXTREMO,SUELTO1,SUELTO2,NMAX} from './shaders.js';import {Ruido} from './ruido.js';import {boxf} from './analysis.js';
import {FACE,GLOBAL,HUES} from './params.js';import {geo} from './geo.js';import {lut,isLin,isNiv} from './curve.js';import {SRGB_ADOBE,SRGB_P3} from './espacio.js';import {lch,skinTone,tintOf} from './color.js';import {ring,layerMask,to8} from './manual.js';
const numF=Object.keys(FACE).filter(k=>typeof FACE[k]==='number'&&k!=='lx'&&k!=='ly');
const colF=Object.keys(FACE).filter(k=>typeof FACE[k]==='string');
const rango=l=>(l.rango||[0,100]).map(x=>x/100);
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
export class Engine{
 constructor(canvas){
  this.c=canvas;const gl=this.gl=canvas.getContext('webgl2',{preserveDrawingBuffer:true,alpha:false,antialias:false});
  if(!gl)throw new Error('Este navegador no ofrece WebGL2.');
  this.float=!!gl.getExtension('EXT_color_buffer_float');gl.getExtension('OES_texture_float_linear');
  this.max=Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE),gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  this.P={};for(const [k,f] of Object.entries({copy:COPY,init:INIT,pre:PRE,blur:BLUR,ret:retouch(numF),warp:WARP,final:FINAL,den:DEN,geo:GEO,heal:HEAL,layer:LAYER,puntos:PUNTOS,acabado:ACABADO,rango:RANGO,mezcla:MEZCLA,parche:PARCHE,extremo:EXTREMO,suelto1:SUELTO1,suelto2:SUELTO2}))this.P[k]=this.prog(f);
  this.fb=gl.createFramebuffer();gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 }
 prog(fs){const gl=this.gl,p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,fs]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}
  gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
  const u={};for(let i=0,n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(p,i);u[a.name.replace('[0]','')]={l:gl.getUniformLocation(p,a.name),t:a.type};}return{p,u};}
 tex(w,h,fmt='f',data=null){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);
  for(const [a,b] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,a,b);
  if(data&&data.getContext)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,data);
  else if(fmt==='f'&&this.float)gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.HALF_FLOAT,null);
  else if(fmt==='h')gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB16F,w,h,0,gl.RGB,gl.HALF_FLOAT,data);
  else if(fmt==='l')gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,w,h,0,gl.RGBA,gl.FLOAT,data);
  else if(fmt==='r')gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,w,h,0,gl.RED,gl.UNSIGNED_BYTE,data);
  else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,data);
  t.w=w;t.h=h;return t;}
 del(...a){for(const t of a.flat())if(t)this.gl.deleteTexture(t);}
 draw(name,out,un,flip=0){const gl=this.gl,P=this.P[name];gl.useProgram(P.p);
  if(out){gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,out,0);gl.viewport(0,0,out.w,out.h);}
  else{gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,this.c.width,this.c.height);}
  let k=0;un.uFlip=flip;un.uW=this.uW||0;
  for(const n in P.u){const {l,t}=P.u[n],x=un[n];if(x===undefined||x===null){if(t===gl.SAMPLER_2D)throw new Error('Falta textura '+n);continue;}
   if(t===gl.SAMPLER_2D){gl.activeTexture(gl.TEXTURE0+k);gl.bindTexture(gl.TEXTURE_2D,x);gl.uniform1i(l,k++);}
   else if(t===gl.INT)gl.uniform1i(l,x);else if(t===gl.FLOAT)x.length?gl.uniform1fv(l,x):gl.uniform1f(l,x);
   else if(t===gl.FLOAT_VEC2)gl.uniform2fv(l,x);else if(t===gl.FLOAT_VEC3)gl.uniform3fv(l,x);else gl.uniform4fv(l,x);}
  // En fotos grandes, el filtro de ruido se calcula por franjas para no bloquear la tarjeta gráfica
  if(name==='den'&&out.w*out.h>6e6){gl.enable(gl.SCISSOR_TEST);const n=12,q=Math.ceil(out.h/n);for(let i=0;i<n;i++){gl.scissor(0,i*q,out.w,q);gl.drawArrays(gl.TRIANGLES,0,3);gl.flush();}gl.disable(gl.SCISSOR_TEST);}
  else gl.drawArrays(gl.TRIANGLES,0,3);}
 // Desenfoque gaussiano: reduce por mitades hasta que sigma quede en ~3-6 px
 blur(src,sigma,pre){let w=src.w,h=src.h,s=sigma,cur=src,own=false;
  if(pre){if(s>6){w=Math.ceil(w/2);h=Math.ceil(h/2);s/=2;}const t=this.tex(w,h);this.draw('pre',t,{...pre,t:src});cur=t;own=true;}
  while(s>6){w=Math.max(1,Math.ceil(w/2));h=Math.max(1,Math.ceil(h/2));s/=2;const t=this.tex(w,h);this.draw('copy',t,{t:cur});if(own)this.del(cur);cur=t;own=true;}
  s=Math.max(s,.4);const a=this.tex(w,h),b=this.tex(w,h);
  this.draw('blur',a,{t:cur,d:[1/w,0],s});this.draw('blur',b,{t:a,d:[0,1/h],s});this.del(a);if(own)this.del(cur);return b;}
 // hdr: datos RAW de 16 bits {w,h,data}; se reducen en la tarjeta gráfica al tamaño pedido
 scene(canvas,data,hdr){const W=canvas.width,H=canvas.height;let src;
  if(hdr&&hdr.w<=this.max&&hdr.h<=this.max){src=this.tex(hdr.w,hdr.h,'h',hdr.data);src=this.half(src,W,H);}
  else src=this.tex(W,H,'8',canvas);return{ancho:!!hdr?.ancho,raw:src,org:src,den:null,am:0,src,W,H,data,cache:[],bg:null,lb:null,nk:'0|0|0',fix:null,ops:[],lm:new Map()};}
 clear(S){S.cache.forEach(c=>c&&this.del(c));S.cache=[];this.del(S.bg,S.lb);S.bg=S.lb=null;}
 setData(S,d){this.clear(S);this.dropMasks(S);S.data=d;S.nk='';}
 dropMasks(S){this.del(S.show);S.show=null;for(const t of S.lm.values())this.del(t);S.lm.clear();}
 // Aplica corrector y clonado sobre la foto; si solo hay trazos nuevos, continúa desde lo ya hecho
 heal(S,L,par=()=>null){L=L.filter(o=>o.t!=='i'||par(o.id));const K=L.map(o=>JSON.stringify(o)),same=S.ops.every((k,i)=>k===K[i])&&S.ops.length<=K.length;if(same&&S.ops.length===K.length)return false;const {W,H}=S,gl=this.gl,asp=W/H;
  if(!same||!S.fix){this.del(S.fix);S.fix=null;S.ops=[];if(L.length){S.fix=this.tex(W,H);this.draw('copy',S.fix,{t:S.raw});}}
  if(L.length){const T=this.tex(W,H);gl.enable(gl.SCISSOR_TEST);for(let i=S.ops.length;i<L.length;i++){const o=L[i];if(o.t==='i'){const c=par(o.id),q=this.tex(c.width,c.height,'8',c),[x,y,w,h]=o.box;gl.scissor(Math.floor(x*W),Math.floor(y*H),Math.ceil(w*W)+1,Math.ceil(h*H)+1);this.draw('parche',T,{t:S.fix,uP:q,box:o.box,op:o.o??1});this.draw('copy',S.fix,{t:T});this.del(q);continue;}const P=new Float32Array(128),Q=new Float32Array(96),R=ring(o,asp);let a=9,b=9,c=0,d=0;o.p.forEach((q,j)=>{P.set([q[0]*asp,q[1]],j*2);a=Math.min(a,q[0]*asp);b=Math.min(b,q[1]);c=Math.max(c,q[0]*asp);d=Math.max(d,q[1]);});R.forEach((q,j)=>Q.set(q,j*2));
   const x=Math.max(0,Math.floor((a-o.r)*H)-1),y=Math.max(0,Math.floor((b-o.r)*H)-1),w=Math.min(W,Math.ceil((c+o.r)*H)+1)-x,h=Math.min(H,Math.ceil((d+o.r)*H)+1)-y;if(w<1||h<1)continue;gl.scissor(x,y,w,h);
   this.draw('heal',T,{t:S.fix,P,R:Q,n:o.p.length,m:R.length,off:[o.s[0]*asp,o.s[1]],heal:o.t==='s'?1:0,r:o.r,hard:o.h*.95,op:o.o??1,asp});this.draw('copy',S.fix,{t:T});}gl.disable(gl.SCISSOR_TEST);this.del(T);}
  S.ops=K;return true;}
 mask(S,l){const k=JSON.stringify([l.kind,l.geo,l.inv,l.p,l.mix]);let t=S.lm.get(k);if(!t){const g=S.data.seg;t=this.tex(g.w,g.h,'r',layerMask(l,g));if(S.lm.size>24){const f=S.lm.keys().next().value;this.del(S.lm.get(f));S.lm.delete(f);}S.lm.set(k,t);}return t;}
 // Máscara de una capa para verla en pantalla, con su rango de luz ya aplicado
 layerShow(S,l){this.del(S.show);S.show=this.tex(S.W,S.H,'8');this.draw('rango',S.show,{t:S.fix||S.raw,uM:this.mask(S,l),rg:rango(l)});return S.show;}
 // Máscara suelta para verla en rojo; se sube otra vez solo si cambió
 rojo(M,w,h){if(this.rj?.M!==M){this.del(this.rj?.t);this.rj={M,t:this.tex(w,h,'r',M.map(x=>x*255))};}return this.rj.t;}
 segMask(S,k){const g=S.data.seg,q='seg:'+k;let t=S.lm.get(q);if(!t){t=this.tex(g.w,g.h,'r',to8(g[k]||new Float32Array(g.w*g.h)));S.lm.set(q,t);}return t;}
 half(t,w,h){while(t.w!==w||t.h!==h){const big=t.w>=w*2,a=big?Math.ceil(t.w/2):w,b=big?Math.ceil(t.h/2):h,n=this.tex(a,b);this.draw('copy',n,{t});this.del(t);t=n;}return t;}
 dropScene(S){if(!S)return;this.clear(S);this.dropMasks(S);if(S.src!==S.raw&&S.src!==S.fix)this.del(S.src);if(S.raw!==S.org)this.del(S.raw);this.del(S.fix,S.org,S.den);S.raw=S.org=S.src=S.fix=S.den=null;}
 // Calcula una vez la versión sin ruido; después el control solo cambia cuánto se mezcla
 async limpiar(S,peso,avisa){if(S.den||!S.org)return true;this.rd??=new Ruido(this.gl,peso());const t=await this.rd.limpiar(S.org,S.W,S.H,x=>!S.org||avisa?.(x));if(t&&S.org){S.den=t;return true;}this.del(t);return false;}
 mezcla(S,am){if(!S.den)am=0;if(am===S.am)return;this.clear(S);if(S.src!==S.raw&&S.src!==S.fix)this.del(S.src);if(S.raw!==S.org)this.del(S.raw);this.del(S.fix);S.fix=null;S.ops=[];S.raw=S.org;if(am){S.raw=this.tex(S.W,S.H);this.draw('mezcla',S.raw,{t:S.org,uD:S.den,am});}S.src=S.raw;S.am=am;S.nk='0|0|0';}
 // Cabellos sueltos: cambia los trazos delgados de alrededor del cabello por el fondo que los rodea
 suelto(S,t,am){const {W,H}=S,fw=Math.max(.08,...S.data.faces.map(f=>f.fw)),r=Math.max(2,Math.min(16,Math.round(fw*W*.011))),ex=(sig,a)=>{const q=Math.max(1,Math.round(r*.6)),w=Math.max(1,Math.round(r*.42));let c=a;for(const [x,y,n] of [[1,0,q],[0,1,q],[1,1,w],[1,-1,w]]){const b=this.tex(W,H);this.draw('extremo',b,{t:c,d:[x/W,y/H],r:n,sig});if(c!==a)this.del(c);c=b;}return c;};
  // ¿El cabello es más oscuro o más claro que el fondo que lo rodea?
  if(S.data.pol===undefined){const g=S.data.seg;let p=0,q=0,x=0,y=0;const B=boxf(g.hair,g.w,g.h,Math.max(2,g.w*fw*.12|0));for(let i=0;i<g.hair.length;i+=3){if(g.hair[i]>.8){p+=g.g[i];q++;}else if(g.person[i]<.2&&B[i]>.02){x+=g.g[i];y++;}}S.data.pol=!y||!q||x/y>=p/q?1:-1;}
  const pol=S.data.pol,a=ex(pol,t),c=ex(-pol,a),C=this.blur(c,Math.max(.6,r*.14));this.del(a,c);const h=this.segMask(S,'hair'),U={t,pol,uC:C,uH:h,uHs:this.blur(h,Math.max(1,h.w*fw*.02)),uHb:this.blur(h,h.w*fw*.17),uSk:this.segMask(S,'skin'),uPe:this.segMask(S,'person')},k=this.tex(W,H),n=this.tex(W,H);this.draw('suelto1',k,U);const f=this.blur(k,r*1.8);this.draw('suelto2',n,{...U,uF:f,am});this.del(C,U.uHs,U.uHb,k,f);return n;}
 dropData(d){if(d)this.del(d.per,d.faces.map(f=>[f.mask,f.f1,f.f2,f.f3,f.n]).flat());}
 uploadData(m){return{seg:m.seg,per:this.tex(m.w,m.h,'r',m.person),faces:m.faces.map(f=>({mask:this.tex(m.w,m.h,'8',f.mask),f1:this.tex(f.s,f.s,'8',f.f1),f2:this.tex(f.s,f.s,'8',f.f2),f3:this.tex(f.s,f.s,'8',f.f3),n:this.tex(f.ns,f.ns,'8',f.n),reg:f.reg,fw:f.fw,stats:f.stats,ido:f.ido}))};}
 render(S,st,{ops,split=0,toScreen=true,keep=true,all=1,noCrop=false,scale=1,deep=false,par=undefined,img=null,show=null,clip=false,ver=-1,sal=null}={}){
  // La pantalla usa P3 cuando la foto conserva color de más; el navegador lo ajusta a cada monitor
  this.uW=S.ancho||sal==='adobe'?1:0;if(toScreen){const q=S.ancho&&'drawingBufferColorSpace'in this.gl?'display-p3':'srgb';if((this.gl.drawingBufferColorSpace||'srgb')!==q)this.gl.drawingBufferColorSpace=q;sal=q==='srgb'?null:'p3';}const mx=sal==='adobe'?SRGB_ADOBE:SRGB_P3;
  this.mezcla(S,(st.g.ruidoIA||0)/100);
  const {W,H}=S,D=S.data,nd=(st.g.ruidoL||0)+'|'+(st.g.ruidoC||0),nk=nd+'|'+(st.g.sueltos||0);
  const old=S.src,prev=S.fix||S.raw,ch=this.heal(S,st.heal||[],par),base=S.fix||S.raw;
  if(ch||nk!==S.nk){this.clear(S);if(old!==S.raw&&old!==prev)this.del(old);S.src=base;if(st.g.sueltos)S.src=this.suelto(S,base,st.g.sueltos/100);if(nd!=='0|0'){const t=this.tex(W,H),q=Math.max(.45,1/scale),b=S.src;this.draw('den',t,{t:b,px:[q/W,q/H],ruidoL:(st.g.ruidoL||0)/100,ruidoC:(st.g.ruidoC||0)/100});if(b!==base)this.del(b);S.src=t;}S.nk=nk;}
  let cur=this.tex(W,H);this.draw('init',cur,{t:S.src,uPer:D.per});
  D.faces.forEach((f,i)=>{const p=st.faces[i];if(!p||f.ido)return;const U={};let any=false;
   for(const k of numF){U[k]=p[k]/100*(k==='textura'?1:all);if(k!=='textura'&&U[k])any=true;}
   if(!any)return;for(const k of colF)U[k]=hex(p[k]);
   let B=S.cache[i];if(!B){const s=f.fw*W,pre={uM:f.mask,uF1:f.f1,uReg:f.reg,uMode:1};
    B=[this.blur(S.src,Math.max(.6,s*.0045)),this.blur(S.src,s*.02,pre),this.blur(S.src,s*.085,pre)];if(keep)S.cache[i]=B;}
   const l=[p.lx,p.ly,Math.sqrt(Math.max(.08,1-p.lx*p.lx-p.ly*p.ly))],q=Math.hypot(...l);
   const nx=this.tex(W,H);this.draw('ret',nx,{...U,uPrev:cur,uSrc:S.src,uB1:B[0],uB2:B[1],uB3:B[2],uMask:f.mask,uF1:f.f1,uF2:f.f2,uF3:f.f3,uN:f.n,uReg:f.reg,uL:l.map(x=>x/q),...f.stats});
   if(!keep)this.del(B);this.del(cur);cur=nx;});
  for(let i=0;ops&&i<ops.length;i+=NMAX){const g=ops.slice(i,i+NMAX),A=new Float32Array(NMAX*4),B=new Float32Array(NMAX*3);
   g.forEach((o,j)=>{A.set([o.x,o.y,o.r,0],j*4);B.set([o.dx||0,o.dy||0,o.s||0],j*3);});
   const nx=this.tex(W,H);this.draw('warp',nx,{t:cur,A,B,n:g.length,asp:W/H});this.del(cur);cur=nx;}
  // Puntos de color y tono de piel
  {const g=st.g,L=(g.puntos||[]).slice(0,8),sk=[g.pielTono,g.pielSat,g.pielLuz].map(x=>(x||0)/100),us=sk.some(x=>x),pt=us&&(g.pielObj||(D.st===undefined?D.st=skinTone(D.seg):D.st));if(L.length||pt){const P=new Float32Array(32),Q=new Float32Array(32);L.forEach((p,i)=>{const [l,c,h]=lch(p.c);P.set([l,c,h,p.r/100],i*4);Q.set([p.h/100*Math.PI,p.s/100,p.l/100*.35,p.u/100],i*4);});
   const lo=pt?this.blur(cur,Math.max(W,H)*.008):null,n=this.tex(W,H);this.draw('puntos',n,{t:cur,uSk:pt?this.segMask(S,'skin'):S.src,uLow:lo||cur,P,D:Q,n:L.length,ver,piel:pt?sk:[0,0,0],pt:pt||[1,1,1]});this.del(cur,lo);cur=n;}}
  const G={};for(const k in GLOBAL)if(typeof GLOBAL[k]!=='object')G[k]=typeof st.g[k]==='string'?hex(st.g[k]):(st.g[k]||0)/100;
  let bg=S.src;if(G.desenfoque+G.reemplazo+G.oscurecer>0||img){const s=Math.max(W,H)*(.006+.03*G.desenfoque);if(!S.bg||S.bgS!==s){this.del(S.bg);S.bg=this.blur(S.src,s,{uM:D.per,uF1:D.per,uReg:[0,0,1,1],uMode:2});S.bgS=s;}bg=S.bg;}
  if((G.definicion||G.neblina>0)&&!S.lb)S.lb=this.blur(S.src,Math.max(W,H)*.012);
  const cv=st.g.curva,ul=cv&&(!isLin(cv)||!isNiv(st.g.niveles)),L=ul?this.tex(1024,1,'l',lut(cv,st.g.niveles)):null,hs=st.g.hsl,uh=hs&&HUES.some(h=>hs[h.id]?.some(x=>x));
  // La foto de fondo se sube una vez y se reutiliza mientras no cambie
  let it=null;if(img){const q=G.desenfoque;if(this.bi?.img!==img||this.bi.q!==q){this.del(this.bi?.t);let t=this.tex(img.width,img.height,'8',img);if(q>0){const b=this.blur(t,Math.max(img.width,img.height)*(.002+.025*q));this.del(t);t=b;}this.bi={img,q,t};}it=this.bi.t;}
  const k=Math.max(1,Math.max(W,H)/2560),ln=st.g.lenteAuto?st.lens:null;let fin=this.tex(W,H);
  this.draw('final',fin,{...G,uImg:it||S.src,useImg:it?1:0,imgAsp:img?img.width/img.height:1,useV:ln?1:0,lv:ln?[...ln.v,ln.q]:[0,0,0,1],t:cur,uBg:bg,uLb:S.lb||S.src,uLut:L||S.src,useLut:ul?1:0,useHsl:uh?1:0,hsl:new Float32Array(HUES.flatMap(h=>(hs?.[h.id]||[0,0,0]).map(x=>x/100))),px:[k/W,k/H],uAsp:W/H});this.del(cur,L);
  {const g=st.g,b=g.balance,any=b&&['s','m','h'].some(k=>b[k].some(x=>x));if(any||g.bnOn||g.grano){const n=this.tex(W,H),z=k=>any?[...tintOf(b[k]),b[k][2]/100]:[0,0,0,0];this.draw('acabado',n,{t:fin,bn:g.bnOn?1:0,mx:new Float32Array(['R','N','A','V','Z','M'].map(k=>(g['bn'+k]||0)/100)),bs:z('s'),bm:z('m'),bh:z('h'),grano:(g.grano||0)/100,granoT:(g.granoT??30)/100,uAsp:W/H});this.del(fin);fin=n;}}
  for(const l of st.layers||[]){if(!l.on||!l.op)continue;const V=l.a;if(!Object.entries(V).some(([k,x])=>k!=='color'&&x))continue;const U={};for(const k in V)if(k!=='curva')U[k]=k==='color'?hex(V[k]):V[k]/100;const cl=V.curva?this.tex(1024,1,'l',lut(V.curva)):null;const bl=U.desenf>0?this.blur(fin,Math.max(W,H)*(.001+.02*U.desenf)):null,b2=U.definicion?this.blur(fin,Math.max(W,H)*.012):null,n=this.tex(W,H);this.draw('layer',n,{...U,t:fin,uM:this.mask(S,l),uB:bl||fin,uB2:b2||fin,uLut:cl||fin,useLut:cl?1:0,op:l.op/100,rg:rango(l)});this.del(fin,bl,b2,cl);fin=n;}
  const g=geo(st,W,H,noCrop);if(toScreen&&(this.c.width!==g.w||this.c.height!==g.h)){this.c.width=g.w;this.c.height=g.h;}
  const out=toScreen?null:this.tex(g.w,g.h,deep?'f':'8');
  this.draw('geo',out,{uSal:sal==='adobe'?1:sal==='p3'?2:0,uM0:mx.slice(0,3),uM1:mx.slice(3,6),uM2:mx.slice(6,9),useL:g.L?1:0,lr:g.lr,ld:new Float32Array(g.L||5),uMk:show||S.src,uShow:show?1:0,uClip:clip?1:0,pers:[g.px,g.py],t:fin,uSrc:S.org,crop:g.c,dim:[g.Wo,g.Ho],ang:g.a,s:g.s,k:g.k,rot:g.rot,flip:g.flip?1:0,split,vineta:noCrop?0:G.vineta,dither:deep?0:1},toScreen?1:0);this.del(fin);return out;}
 // Lee en 16 bits por canal, por franjas
 read16(t){const gl=this.gl,o=new Uint16Array(t.w*t.h*3),n=256,f=new Float32Array(t.w*n*4);gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  for(let y=0;y<t.h;y+=n){const h=Math.min(n,t.h-y);gl.readPixels(0,y,t.w,h,gl.RGBA,gl.FLOAT,f);for(let i=0,j=y*t.w*3,m=t.w*h;i<m;i++){o[j++]=Math.min(1,Math.max(0,f[i*4]))*65535+.5;o[j++]=Math.min(1,Math.max(0,f[i*4+1]))*65535+.5;o[j++]=Math.min(1,Math.max(0,f[i*4+2]))*65535+.5;}}return{width:t.w,height:t.h,data:o};}
 read(t){const gl=this.gl,d=new ImageData(t.w,t.h);gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
  gl.readPixels(0,0,t.w,t.h,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(d.data.buffer));return d;}
}
