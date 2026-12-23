// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Reducción de ruido con red neuronal (FFDNet, licencia MIT) calculada en la tarjeta gráfica con WebGL2.
// Trabaja a media resolución con 96 canales, en cuadros que se solapan para que no se vean uniones.
const CAN=96,CAPAS=12,PAD=13;
const VS=`#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`,CAB=`#version 300 es
precision highp float;precision highp int;precision highp sampler2D;precision highp sampler2DArray;
`;
const out=n=>Array.from({length:n},(_,i)=>`layout(location=${i}) out vec4 o${i};`).join('');
// Entrada: junta cada bloque de 2x2 píxeles y agrega el ruido esperado según la luz
const ENT=CAB+out(4)+`uniform sampler2D t;uniform ivec2 org,dim;uniform float sg[8];
vec3 g(ivec2 p){return clamp(texelFetch(t,clamp(p,ivec2(0),dim-1),0).rgb,0.,1.);}
void main(){ivec2 p=(org+ivec2(gl_FragCoord.xy))*2;vec3 A=g(p),B=g(p+ivec2(1,0)),C=g(p+ivec2(0,1)),D=g(p+ivec2(1,1));
 float y=clamp(dot(A+B+C+D,vec3(.2126,.7152,.0722))*.25,0.,1.)*7.;int i=min(6,int(y));
 o0=vec4(A.r,B.r,C.r,D.r);o1=vec4(A.g,B.g,C.g,D.g);o2=vec4(A.b,B.b,C.b,D.b);o3=vec4(mix(sg[i],sg[i+1],y-float(i)),0,0,0);}`;
const CONV=(ent,sal,relu)=>CAB+out(sal)+`uniform sampler2DArray t;layout(std140) uniform W{mat4 w[${ent*sal*9}];vec4 b[${sal}];};
void main(){ivec2 p=ivec2(gl_FragCoord.xy),m=textureSize(t,0).xy-1;vec4 r[${sal}];for(int o=0;o<${sal};o++)r[o]=b[o];int k=0;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ivec2 q=clamp(p+ivec2(x,y),ivec2(0),m);for(int i=0;i<${ent};i++){vec4 v=texelFetch(t,ivec3(q,i),0);for(int o=0;o<${sal};o++)r[o]+=w[k++]*v;}}
 ${Array.from({length:sal},(_,i)=>`o${i}=${relu?`max(r[${i}],0.)`:`r[${i}]`};`).join('')}}`;
const SAL=CAB+`out vec4 o;uniform sampler2DArray t;uniform ivec2 org;void main(){ivec2 p=ivec2(gl_FragCoord.xy),q=p/2-org;int k=(p.y&1)*2+(p.x&1);o=vec4(texelFetch(t,ivec3(q,0),0)[k],texelFetch(t,ivec3(q,1),0)[k],texelFetch(t,ivec3(q,2),0)[k],1);}`;
const f16=h=>{const e=h>>10&31,m=h&1023,s=h&32768?-1:1;return e?s*2**(e-15)*(1+m/1024):s*m*2**-24;};
const ceder=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0);});
export class Ruido{
 constructor(gl,peso){this.gl=gl;const lim=gl.getParameter(gl.MAX_UNIFORM_BLOCK_SIZE),n=this.n=lim>=4*24*9*64+64?4:1,H=new Uint16Array(peso),T=new Float32Array(65536);for(let i=0;i<65536;i++)T[i]=f16(i);
  this.fb=gl.createFramebuffer();this.pr={};this.L=[];let at=0;
  for(let c=0;c<CAPAS;c++){const ei=c?CAN:13,so=c<CAPAS-1?CAN:12,E=Math.ceil(ei/4),S=so/4,w0=at,b0=at+so*ei*9;at=b0+so;const G=[];
   for(let s=0;s<S;s+=n){const q=Math.min(n,S-s),d=new Float32Array(E*q*9*16+q*4);let k=0;
    for(let t=0;t<9;t++)for(let i=0;i<E;i++)for(let o=0;o<q;o++,k+=16)for(let r=0;r<4;r++)for(let j=0;j<4;j++)if(i*4+j<ei)d[k+j*4+r]=T[H[w0+(((s+o)*4+r)*ei+i*4+j)*9+t]];
    for(let o=0;o<q*4;o++)d[k+o]=T[H[b0+s*4+o]];const u=gl.createBuffer();gl.bindBuffer(gl.UNIFORM_BUFFER,u);gl.bufferData(gl.UNIFORM_BUFFER,d,gl.STATIC_DRAW);G.push({u,s,q,p:this.prog(`${E}|${q}|${c<CAPAS-1}`,()=>CONV(E,q,c<CAPAS-1))});}this.L.push(G);}
  this.ent=this.prog('ent',()=>ENT);this.sal=this.prog('sal',()=>SAL);}
 prog(k,f){if(this.pr[k])return this.pr[k];const gl=this.gl,p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,f()]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(h));gl.attachShader(p,h);}
  gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));const b=gl.getUniformBlockIndex(p,'W');if(b!==gl.INVALID_INDEX)gl.uniformBlockBinding(p,b,0);return this.pr[k]={p,u:n=>gl.getUniformLocation(p,n)};}
 capa(w,h,n){const gl=this.gl,t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D_ARRAY,t);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,1,gl.RGBA16F,w,h,n);for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D_ARRAY,a,gl.NEAREST);return t;}
 // Mide el ruido por nivel de luz en las zonas más lisas de la foto
 medir(raw,W,H){const gl=this.gl,n=96,B=Array.from({length:8},()=>[]),f=new Float32Array(n*n*4);gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,raw,0);gl.readBuffer(gl.COLOR_ATTACHMENT0);const byte=gl.checkFramebufferStatus(gl.FRAMEBUFFER)===gl.FRAMEBUFFER_COMPLETE&&gl.getParameter(gl.IMPLEMENTATION_COLOR_READ_TYPE)===gl.UNSIGNED_BYTE,u=new Uint8Array(n*n*4);
  for(let j=0;j<7;j++)for(let i=0;i<7;i++){const x=Math.round((W-n)*(i+.5)/7),y=Math.round((H-n)*(j+.5)/7);if(x<0||y<0)continue;if(byte){gl.readPixels(x,y,n,n,gl.RGBA,gl.UNSIGNED_BYTE,u);for(let k=0;k<f.length;k++)f[k]=u[k]/255;}else gl.readPixels(x,y,n,n,gl.RGBA,gl.FLOAT,f);
   for(let by=4;by+16<=n-4;by+=12)for(let bx=4;bx+16<=n-4;bx+=12){let m=0,cl=0;for(let q=0;q<256;q++){const k=((by+(q>>4))*n+bx+(q&15))*4,y0=f[k]*.2126+f[k+1]*.7152+f[k+2]*.0722;m+=y0/256;if(Math.max(f[k],f[k+1],f[k+2])>.985||Math.min(f[k],f[k+1],f[k+2])<.004)cl++;}if(cl>25)continue;
    let best=0;for(const d of [1,2]){let v=0;for(let c=0;c<3;c++)for(let q=0;q<256;q++){const k=((by+(q>>4))*n+bx+(q&15))*4+c,a=d*4,z=d*n*4,l=4*f[k]-2*(f[k-a]+f[k+a]+f[k-z]+f[k+z])+f[k-a-z]+f[k+a-z]+f[k-a+z]+f[k+a+z];v+=l*l;}best=Math.max(best,Math.sqrt(v/(768*36)));}
    B[Math.min(7,Math.round(m*7))].push(best);}}
  gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,null,0);
  const S=B.map(a=>a.length>5?a.sort((x,y)=>x-y)[a.length*.2|0]:null);if(S.every(x=>x===null))return new Float32Array(8).fill(.012);for(let i=0;i<8;i++)if(S[i]===null){let b=null,d=9;for(let j=0;j<8;j++)if(B[j].length>5&&Math.abs(j-i)<d){d=Math.abs(j-i);b=S[j];}S[i]=b;}
  return Float32Array.from(S,(x,i)=>Math.min(.3,Math.max(.002,(S[Math.max(0,i-1)]+2*x+S[Math.min(7,i+1)])/4*1.08)));}
 // Devuelve una textura con la foto limpia. avisa(0..1) devuelve true para detener
 async limpiar(raw,W,H,avisa=()=>false,lado=256){const gl=this.gl,sg=this.medir(raw,W,H),w2=Math.ceil(W/2),h2=Math.ceil(H/2),tw=Math.min(lado,w2+2*PAD),th=Math.min(lado,h2+2*PAD),cw=tw-2*PAD,chh=th-2*PAD,nx=Math.ceil(w2/cw),ny=Math.ceil(h2/chh);
  const res=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,res);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA16F,W,H,0,gl.RGBA,gl.HALF_FLOAT,null);for(const a of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,a,gl.LINEAR);for(const a of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,a,gl.CLAMP_TO_EDGE);res.w=W;res.h=H;
  const en=this.capa(tw,th,4),A=[this.capa(tw,th,24),this.capa(tw,th,24)];let par=false;
  const dest=(t,s,n)=>{gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);gl.bindTexture(gl.TEXTURE_2D_ARRAY,null);const D=[];for(let i=0;i<4;i++){if(i<n){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,t,0,s+i);D.push(gl.COLOR_ATTACHMENT0+i);}else gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,null,0,0);}gl.drawBuffers(D);gl.viewport(0,0,tw,th);},suelta=()=>{gl.bindFramebuffer(gl.FRAMEBUFFER,this.fb);for(let i=0;i<4;i++)gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0+i,null,0,0);gl.drawBuffers([gl.COLOR_ATTACHMENT0]);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,null);};
  try{for(let y=0,c=0;y<ny&&!par;y++)for(let x=0;x<nx&&!par;x++,c++){const ox=x*cw-PAD,oy=y*chh-PAD;gl.activeTexture(gl.TEXTURE0);
    dest(en,0,4);gl.useProgram(this.ent.p);gl.bindTexture(gl.TEXTURE_2D,raw);gl.uniform1i(this.ent.u('t'),0);gl.uniform2i(this.ent.u('org'),ox,oy);gl.uniform2i(this.ent.u('dim'),W,H);gl.uniform1fv(this.ent.u('sg'),sg);gl.drawArrays(gl.TRIANGLES,0,3);
    let src=en,k=0;for(const G of this.L){const to=A[k^=1];for(const g of G){dest(to,g.s,g.q);gl.useProgram(g.p.p);gl.bindTexture(gl.TEXTURE_2D_ARRAY,src);gl.uniform1i(g.p.u('t'),0);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,g.u);gl.drawArrays(gl.TRIANGLES,0,3);}gl.flush();src=to;}
    suelta();gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,res,0);const X=x*cw*2,Y=y*chh*2;gl.viewport(0,0,W,H);gl.enable(gl.SCISSOR_TEST);gl.scissor(X,Y,cw*2,chh*2);gl.useProgram(this.sal.p);gl.bindTexture(gl.TEXTURE_2D_ARRAY,src);gl.uniform1i(this.sal.u('t'),0);gl.uniform2i(this.sal.u('org'),ox,oy);gl.drawArrays(gl.TRIANGLES,0,3);gl.disable(gl.SCISSOR_TEST);
    // Espera a que termine el cuadro para no saturar la tarjeta ni congelar la ventana
    suelta();const f=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);gl.flush();for(;;){const s=gl.clientWaitSync(f,0,0);if(s===gl.ALREADY_SIGNALED||s===gl.CONDITION_SATISFIED||s===gl.WAIT_FAILED)break;await(document.hidden?ceder():new Promise(r=>setTimeout(r,4)));}gl.deleteSync(f);par=!!avisa((c+1)/(nx*ny));}}
  finally{suelta();gl.deleteTexture(en);A.forEach(t=>gl.deleteTexture(t));}
  if(par){gl.deleteTexture(res);return null;}res.sg=sg;return res;}
}
