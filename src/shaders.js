// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
export const VS=`#version 300 es
in vec2 a;out vec2 v;uniform float uFlip;void main(){v=a*.5+.5;if(uFlip>.5)v.y=1.-v.y;gl_Position=vec4(a,0,1);}`;
const H=`#version 300 es
precision highp float;precision highp sampler2D;in vec2 v;out vec4 o;
uniform float uW; // 1: conserva el color que no cabe en sRGB, guardado como valores negativos
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
vec3 piso(vec3 c){return uW>.5?c:max(c,0.);}vec3 fuera(vec3 c){return uW*(min(c,0.)+max(c-1.,0.)*(1.-clamp(min(c.r,min(c.g,c.b)),0.,1.)));}
`;
export const COPY=H+`uniform sampler2D t;void main(){o=texture(t,v);}`;
// Copia con alfa = máscara de persona
export const INIT=H+`uniform sampler2D t,uPer;void main(){o=vec4(texture(t,v).rgb,texture(uPer,v).r);}`;
// Premultiplica por una máscara: 1 = piel sin ojos/labios/cejas, 2 = fondo
export const PRE=H+`uniform sampler2D t,uM,uF1;uniform vec4 uReg;uniform int uMode;
void main(){vec3 c=texture(t,v).rgb;float m;
if(uMode==1){vec2 r=(v-uReg.xy)/uReg.zw;float e=0.;if(all(greaterThan(r,vec2(0)))&&all(lessThan(r,vec2(1))))e=texture(uF1,r).r;m=texture(uM,v).r*(1.-e);m=max(m*m,1e-4);}
else m=max(pow(1.-texture(uM,v).r,3.),1e-4);
o=vec4(c*m,m);}`;
export const BLUR=H+`uniform sampler2D t;uniform vec2 d;uniform float s;
void main(){vec4 a=texture(t,v);float w=1.;int n=int(ceil(s*2.6));for(int i=1;i<=n;i++){float g=exp(-float(i*i)/(2.*s*s));a+=g*(texture(t,v+d*float(i))+texture(t,v-d*float(i)));w+=2.*g;}o=a/w;}`;

export const retouch=ids=>H+`uniform sampler2D uPrev,uSrc,uB1,uB2,uB3,uMask,uF1,uF2,uF3,uN;uniform vec4 uReg;uniform vec3 uL;
uniform float uLipL,uHairL,uIrisL,uSkinL;
uniform vec3 irisColor,labialColor,ruborColor,sombraColor,peloColor;
${ids.map(i=>`uniform float ${i};`).join('')}
vec3 un(sampler2D t){vec4 a=texture(t,v);return a.rgb/max(a.a,1e-5);}
vec3 tint(vec3 col,float y,float ref){float k=y/max(ref,.02);vec3 r=col*pow(k,.85);return mix(r,vec3(1),smoothstep(1.4,3.2,k)*.55);}
void main(){
 vec4 pv=texture(uPrev,v);vec3 src=texture(uSrc,v).rgb,c=src;vec4 m=texture(uMask,v);
 vec2 r=(v-uReg.xy)/uReg.zw;vec4 f1=vec4(0),f2=f1,f3=f1,n=f1;
 if(all(greaterThan(r,vec2(0)))&&all(lessThan(r,vec2(1)))){f1=texture(uF1,r);f2=texture(uF2,r);f3=texture(uF3,r);n=texture(uN,r);}
 float sk=m.r*(1.-f1.r);vec3 b1=texture(uB1,v).rgb,b2=un(uB2),b3=un(uB3),tex=src-b1;
 float y1=lum(b1),y2=lum(b2),y3=lum(b3),d=y2-y1;
 // --- Piel: separa volumen, manchas y poro
 float sg=mix(.018,.075,suave),e=exp(-d*d/(2.*sg*sg));
 float red=max(0.,(b1.r-b1.g)-(b2.r-b2.g));
 float spot=clamp(max(smoothstep(.008,.03,d)*(1.-smoothstep(.16,.32,d)),smoothstep(.012,.04,red)),0.,1.);
 float a=max(suave*e,manchas*spot)*sk;
 vec3 base=mix(b1,b2,max(e,spot*manchas));
 c=mix(src,base+tex*mix(1.,textura,max(suave,manchas*spot)),a);
 c+=((b3-y3)-(b2-y2))*tono*sk*.9;
 c+=(y3-y2)*tono*sk*.25;
 float hi=max(0.,lum(c)-max(y3,.35)-.03);
 c=mix(c,c-(hi*.75)+(b3-y3)*min(hi*3.,.5),brillo*sk);
 c+=max(vec3(0),(b3-b2)+.012)*f2.g*ojeras*m.r*1.1;
 c+=vec3(.07,.012,-.06)*calidez*sk;
 c=mix(c,pow(max(c,0.),vec3(exp2(-claridad*.55))),sk);
 // --- Luz 3D sobre la malla del rostro
 if(n.a>.003){vec3 N=normalize(n.rgb*2.-1.);float k=dot(N,uL)-uL.z*.92;float g=luz*.85*k*n.a*clamp(m.r+m.g,0.,1.);c*=exp2(g);c+=(b3-y3)*max(0.,-g)*.55*m.r;}
 c*=1.+relleno*sk*.75*(1.-smoothstep(.05,max(uSkinL*1.15,.2),y3));
 // --- Maquillaje
 float y=lum(c);
 {vec3 t=c*ruborColor;t*=(y*.93)/max(lum(t),.02);c=mix(c,t,f2.b*rubor*sk*.5);}
 c=mix(c,sombraColor*(.35+y),f2.a*sombra*.75*(1.-f1.g));
 c*=1.-f3.g*contorno*sk*.42;
 c=1.-(1.-c)*(1.-f3.b*iluminador*sk*vec3(.34,.31,.27)*(.4+y));
 c*=1.-f3.a*ceja*.5*smoothstep(.75,.25,y);
 c=mix(c,c*.16,f3.r*delineador*.9);
 // --- Ojos
 float ir=f1.g,ew=f1.b;y=lum(c);
 c=mix(c,tint(irisColor,y,max(uIrisL,.12)*1.15),ir*irisTinte*.8*smoothstep(.06,.17,y));
 c+=c*ir*iris*.7*smoothstep(.04,.2,y);
 c+=tex*nitojo*1.6*max(ir,max(ew,f3.r));
 y=lum(c);c=mix(c,mix(vec3(y),c,.35)*(1.+.22*blanco),ew*blanco);
 // --- Boca
 float lp=f1.a;y=lum(c);
 c=mix(c,mix(vec3(y),c,1.+labioSat*.9),lp);
 c=mix(c,tint(labialColor,y,uLipL),lp*labial*.85);
 c+=lp*gloss*smoothstep(uLipL*1.08,uLipL*1.7,lum(src))*.3;
 y=lum(c);float te=f2.r*smoothstep(.22,.42,y)*smoothstep(.5,.28,(c.r-c.b)/max(c.r,.05));
 c=mix(c,mix(vec3(y),c,.3)*(1.+.2*dientes),te*dientes);
 // --- Cabello
 float h=m.g*(1.-f1.r);y=lum(c);
 c=mix(c,tint(peloColor,y,max(uHairL,.08)*1.25),h*peloTinte*.8);
 c*=1.+h*peloBrillo*1.1*smoothstep(uHairL*.95,uHairL*2.1,y);
 c=mix(c,pow(max(c,0.),vec3(exp2(-peloLuz*.6))),h);
 o=vec4(pv.rgb+(c-src)*m.b,pv.a);
}`;
export const NMAX=48;
export const WARP=H+`uniform sampler2D t;uniform vec4 A[${NMAX}];uniform vec3 B[${NMAX}];uniform int n;uniform float asp;
void main(){vec2 p=vec2(v.x*asp,v.y);for(int i=0;i<n;i++){vec2 q=p-A[i].xy;float w=1.-dot(q,q)/(A[i].z*A[i].z);if(w>0.){w*=w;p-=B[i].xy*w+q*B[i].z*w;}}o=texture(t,vec2(p.x/asp,p.y));}`;
// Reducción de ruido: color en radio amplio y luminancia con comparación de zonas
export const DEN=H+`uniform sampler2D t;uniform vec2 px;uniform float ruidoL,ruidoC;
vec3 me(vec2 u){return(texture(t,u).rgb*2.+texture(t,u+vec2(px.x,0)).rgb+texture(t,u-vec2(px.x,0)).rgb+texture(t,u+vec2(0,px.y)).rgb+texture(t,u-vec2(0,px.y)).rgb)/6.;}
void main(){vec3 s=texture(t,v).rgb,m=me(v);float y0=lum(s),ym=lum(m),wy=0.,sy=0.,wc=0.;vec3 sc=vec3(0);
 float hl=.012+.07*ruidoL,hc=.04+.12*ruidoC;
 for(int j=-3;j<=3;j++)for(int i=-3;i<=3;i++){vec2 d=vec2(i,j);float g=exp(-dot(d,d)/9.);
  if(ruidoL>0.){vec2 u=v+d*px;float y=lum(texture(t,u).rgb),q=lum(me(u))-ym;float w=g*exp(-q*q/(hl*hl));sy+=y*w;wy+=w;}
  if(ruidoC>0.){vec3 c=me(v+d*px*2.5);float q=lum(c)-ym;float w=g*exp(-q*q/(hc*hc));sc+=(c-lum(c))*w;wc+=w;}}
 float y=ruidoL>0.?mix(y0,sy/wy,min(1.,ruidoL*1.4)):y0;vec3 c=s-y0;if(ruidoC>0.)c=mix(c,sc/wc,min(1.,ruidoC*1.6));o=vec4(y+c,1);}`;
export const FINAL=H+`uniform sampler2D t,uBg,uLb,uLut;uniform vec2 px;uniform float useLut,useHsl,uAsp,
 desenfoque,oscurecer,reemplazo,expo,contraste,altas,bajas,blancos,negros,definicion,temp,matiz,sat,vibra,nitidez,vigLente,neblina;uniform vec3 fondoColor;uniform vec3 hsl[8];uniform sampler2D uImg;uniform float useImg,imgAsp,useV;uniform vec4 lv;
vec3 toH(vec3 c){float a=max(c.r,max(c.g,c.b)),b=min(c.r,min(c.g,c.b)),d=a-b,h=0.;if(d>1e-5){if(a==c.r)h=mod((c.g-c.b)/d,6.);else if(a==c.g)h=(c.b-c.r)/d+2.;else h=(c.r-c.g)/d+4.;}return vec3(h/6.,d,(a+b)*.5);}
vec3 hue(float h){return clamp(abs(mod(h*6.+vec3(0,4,2),6.)-3.)-1.,0.,1.);}
void main(){vec4 a=texture(t,v);vec3 c=a.rgb;
 if(nitidez>0.){vec3 b=(texture(t,v+vec2(px.x,0)).rgb+texture(t,v-vec2(px.x,0)).rgb+texture(t,v+vec2(0,px.y)).rgb+texture(t,v-vec2(0,px.y)).rgb)*.25;c+=clamp((c-b)*nitidez*1.6,-.12,.12);}
 float per=smoothstep(.3,.95,a.a);
 if(desenfoque+oscurecer+reemplazo+useImg>0.){vec4 q=texture(uBg,v);vec3 bl=q.rgb/max(q.a,1e-5);
  // Quita del borde el color del fondo original
  float al=smoothstep(.05,.95,a.a);c=mix(c,max((c-bl*(1.-al))/max(al,.3),0.),smoothstep(1.,.9,a.a));
  vec3 bg=mix(c,bl,smoothstep(0.,.08,desenfoque));vec2 w=v-vec2(.5,.42);
  if(useImg>.5){vec2 k=uAsp>imgAsp?vec2(1.,imgAsp/uAsp):vec2(uAsp/imgAsp,1.);bg=texture(uImg,(v-.5)*k+.5).rgb;}
  bg=mix(bg,fondoColor*(1.12-dot(w,w)*.9),reemplazo);bg*=1.-oscurecer*.85;c=mix(bg,c,per);}
 vec2 z=(v-.5)*vec2(uAsp,1.);c*=1.+vigLente*.9*dot(z,z)/(.25*(uAsp*uAsp+1.));
 if(useV>.5){float r=dot(z,z)/(.25*(uAsp*uAsp+1.))*lv.w*lv.w;c*=pow(1./clamp(1.+r*(lv.x+r*(lv.y+r*lv.z)),.12,1.5),1./2.2);}
 if(neblina>0.){vec3 l=texture(uLb,v).rgb;float dk=min(l.r,min(l.g,l.b)),tr=1.-neblina*.85*smoothstep(.0,.9,max(dk,0.));c=piso((c-.93)/max(tr,.25)+.93);}
 else if(neblina<0.)c=mix(c,vec3(.8),-neblina*.55*(1.-.4*lum(c)));
 vec3 wb=exp2(vec3(.5*temp+.12*matiz,-.24*matiz,-.5*temp+.12*matiz));c*=wb/lum(wb);
 c=piso(c)*exp2(expo);
 if(definicion!=0.)c*=1.+definicion*1.3*clamp(lum(texture(t,v).rgb)-lum(texture(uLb,v).rgb),-.25,.25);
 float y=lum(c);
 c*=1.+bajas*.8*(1.-smoothstep(0.,.55,y))*smoothstep(-.02,.08,y);
 y=lum(c);float hi=max(0.,y-.55);
 if(altas<0.)c*=(min(y,.55)+hi/(1.+hi*(-altas)*2.6))/max(y,1e-4);else c*=1.+altas*.25*smoothstep(.45,1.,y);
 c*=(1.+blancos*.25*smoothstep(.2,1.,lum(c)));
 c+=negros*.12*pow(max(0.,1.-lum(c)),4.);
 {vec3 x=clamp(c,0.,1.);vec3 S=x*x*(3.-2.*x)+fuera(c);c=contraste>0.?mix(c,S,contraste*.9):mix(vec3(.45),c,1.+contraste*.7);}
 if(useLut>.5){vec3 x=clamp(c,0.,1.)*(1023./1024.)+.5/1024.;vec3 z=fuera(c);float y1=lum(clamp(c,0.,1.));c=vec3(texture(uLut,vec2(x.r,.5)).r,texture(uLut,vec2(x.g,.5)).g,texture(uLut,vec2(x.b,.5)).b);c+=z*clamp(lum(c)/max(y1,.01),0.,4.);}
 if(useHsl>.5){vec3 z=fuera(c);c=clamp(c,0.,1.);vec3 h=toH(c);float C[9]=float[9](0.,.083,.167,.333,.5,.625,.75,.875,1.);vec3 k=vec3(0);
  for(int i=0;i<8;i++){float t0=C[i],t1=C[i+1];if(h.x>=t0&&h.x<=t1){float f=smoothstep(0.,1.,(h.x-t0)/(t1-t0));k=mix(hsl[i],hsl[(i+1)%8],f);}}
  float w=smoothstep(.02,.15,h.y);float L=lum(c);vec3 n=hue(fract(h.x+k.x*.085));vec3 r=n-lum(n);vec3 r0=hue(h.x);r0-=lum(r0);
  vec3 ch=c-L;float am=length(ch)/max(length(r0),1e-3);c=mix(c,(L+r*am*(1.+k.y))*(1.+k.z*.55),w)+z*mix(1.,1.+k.y,w);}
 y=lum(c);float sa=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));c=mix(vec3(y),c,(1.+sat)*(1.+vibra*(1.-smoothstep(0.,.6,sa))));
 o=vec4(c,1);}`;
export const GEO=H+`uniform sampler2D t,uSrc;uniform vec4 crop;uniform vec2 dim;uniform sampler2D uMk;uniform float ang,s,k,split,vineta,dither,useL,lr,uShow,uClip;uniform vec2 pers;uniform float ld[5];uniform int rot,flip,uSal;uniform vec3 uM0,uM1,uM2;
// Salida: 0 sRGB, 1 Adobe RGB, 2 pantalla Display P3
vec3 sal(vec3 c){if(uSal==0)return c;vec3 g=sign(c),a=abs(c);a=g*mix(a/12.92,pow((a+.055)/1.055,vec3(2.4)),step(.04045,a));a=max(vec3(dot(uM0,a),dot(uM1,a),dot(uM2,a)),0.);return uSal==1?pow(a,vec3(256./563.)):mix(a*12.92,1.055*pow(a,vec3(1./2.4))-.055,step(.0031308,a));}
float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
void main(){vec2 f=crop.xy+v*crop.zw;if(flip==1)f.x=1.-f.x;vec2 p=(f-.5)*dim/s;float c=cos(ang),n=sin(ang);p=vec2(p.x*c+p.y*n,-p.x*n+p.y*c);p/=1.+dot(p,pers);
 float m=(1.+k*dot(p,p)/(dot(dim,dim)*.25))/(k>0.?1.+k:1.);if(useL>.5){float r=length(p)*lr;m*=ld[0]+r*(ld[1]+r*(ld[2]+r*(ld[3]+r*ld[4])));}p*=m;p=p/dim+.5;vec2 u=rot==1?vec2(p.y,1.-p.x):rot==2?1.-p:rot==3?vec2(1.-p.y,p.x):p;
 if(v.x<split){o=vec4(sal(texture(uSrc,u).rgb),1);return;}
 vec3 q=texture(t,u).rgb;vec2 z=v-.5;q*=1.-vineta*1.5*smoothstep(.1,.55,dot(z,z)*1.3);if(uShow>.5)q=mix(q,vec3(.95,.2,.15),texture(uMk,u).r*.6);if(uClip>.5){if(max(q.r,max(q.g,q.b))>=.996)q=vec3(1,.12,.1);else if(max(q.r,max(q.g,q.b))<=.006)q=vec3(.15,.35,1);}o=vec4(sal(q)+(hash(gl_FragCoord.xy)-.5)/255.*dither,1);}`;

// Corrector y clonado: P = trazo, R = contorno del que se toma la luz
export const HEAL=H+`uniform sampler2D t;uniform vec2 P[64],R[48],off;uniform int n,m,heal;uniform float r,hard,op,asp;
vec2 U(vec2 p){return vec2(p.x/asp,p.y);}
vec3 av(vec2 p){float d=r*.16;return(texture(t,U(p)).rgb*2.+texture(t,U(p+vec2(d,0))).rgb+texture(t,U(p-vec2(d,0))).rgb+texture(t,U(p+vec2(0,d))).rgb+texture(t,U(p-vec2(0,d))).rgb)/6.;}
void main(){vec4 s=texture(t,v);vec2 p=vec2(v.x*asp,v.y);float d=1e9;for(int i=0;i<n;i++){vec2 a=P[max(0,i-1)],b=P[i],e=b-a;float l=dot(e,e),q=l>0.?clamp(dot(p-a,e)/l,0.,1.):0.;d=min(d,length(p-a-e*q));}
 float a=(1.-smoothstep(r*hard,r,d))*op;if(a<=0.){o=s;return;}vec3 c=texture(t,U(p+off)).rgb;
 if(heal==1){vec3 D[48],k=vec3(0),g0=vec3(0);float w=0.;for(int i=0;i<m;i++){D[i]=av(R[i])-av(R[i]+off);g0+=D[i]/float(m);}
  // Resta peso a los puntos raros, como un borde de labio dentro del origen
  vec3 g1=vec3(0);for(int i=0;i<m;i++){vec3 q=(D[i]-g0)/.08;float a=1./(1.+dot(q,q));g1+=D[i]*a;w+=a;}g1/=w;w=0.;
  for(int i=0;i<m;i++){vec2 e=p-R[i];vec3 q=(D[i]-g1)/.08;float g=1./((dot(e,e)+r*r*.02)*(1.+dot(q,q)));k+=D[i]*g;w+=g;}c+=k/w;}
 o=vec4(mix(s.rgb,piso(c),a),s.a);}`;
export const LAYER=H+`uniform sampler2D t,uM,uB,uB2,uLut;uniform float useLut,op,expo,contraste,luces,sombras,temp,matiz,sat,definicion,desenf,tinte;uniform vec3 color;uniform vec2 rg;
void main(){vec4 s=texture(t,v);float a=texture(uM,v).r*op,y0=lum(s.rgb);a*=smoothstep(rg.x-.1,rg.x+.02,y0+step(rg.x,.001))*(1.-smoothstep(rg.y-.02,rg.y+.1,y0-step(.999,rg.y)));if(a<=0.){o=s;return;}vec3 c=s.rgb;
 if(desenf>0.)c=mix(c,texture(uB,v).rgb,smoothstep(0.,.12,desenf));
 if(definicion!=0.)c*=1.+definicion*1.4*clamp(lum(s.rgb)-lum(texture(uB2,v).rgb),-.25,.25);
 vec3 wb=exp2(vec3(.5*temp+.12*matiz,-.24*matiz,-.5*temp+.12*matiz));c*=wb/lum(wb);c*=exp2(expo);float y=lum(c);
 c*=1.+sombras*.8*(1.-smoothstep(0.,.55,y));y=lum(c);c*=1.+luces*.35*smoothstep(.4,1.,y);
 vec3 x=clamp(c,0.,1.);c=contraste>0.?mix(c,x*x*(3.-2.*x)+fuera(c),contraste*.9):mix(vec3(.45),c,1.+contraste*.7);
 if(useLut>.5){x=clamp(c,0.,1.)*(1023./1024.)+.5/1024.;vec3 z=fuera(c);float y1=lum(clamp(c,0.,1.));c=vec3(texture(uLut,vec2(x.r,.5)).r,texture(uLut,vec2(x.g,.5)).g,texture(uLut,vec2(x.b,.5)).b);c+=z*clamp(lum(c)/max(y1,.01),0.,4.);}
 y=lum(c);c=mix(vec3(y),c,1.+sat);if(tinte>0.){vec3 k=color*(y/max(lum(color),.05));c=mix(c,k,tinte*.85);}
 o=vec4(mix(s.rgb,c,a),s.a);}`;

const LAB=`
vec3 toLab(vec3 c){vec3 g=uW>.5?sign(c):vec3(1);c=uW>.5?abs(c):max(c,0.);c=g*mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));vec3 k=pow(max(vec3(0),vec3(dot(c,vec3(.4122214708,.5363325363,.0514459929)),dot(c,vec3(.2119034982,.6806995451,.1073969566)),dot(c,vec3(.0883024619,.2817188376,.6299787005)))),vec3(1./3.));
 return vec3(dot(k,vec3(.2104542553,.793617785,-.0040720468)),dot(k,vec3(1.9779984951,-2.428592205,.4505937099)),dot(k,vec3(.0259040371,.7827717662,-.808675766)));}
vec3 toRgb(vec3 q){vec3 k=vec3(q.x+.3963377774*q.y+.2158037573*q.z,q.x-.1055613458*q.y-.0638541728*q.z,q.x-.0894841775*q.y-1.291485548*q.z);k=k*k*k;vec3 c=piso(vec3(dot(k,vec3(4.0767416621,-3.3077115913,.2309699292)),dot(k,vec3(-1.2684380046,2.6097574011,-.3413193965)),dot(k,vec3(-.0041960863,-.7034186147,1.707614701))));vec3 g=uW>.5?sign(c):vec3(1);c=abs(c);return g*mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
float wr(float a){return atan(sin(a),cos(a));}`;
// Puntos de color y tono de piel. Actúa antes del revelado, así la selección no cambia al mover la luz
export const PUNTOS=H+LAB+`uniform sampler2D t,uSk,uLow;uniform vec4 P[8],D[8];uniform int n,ver;uniform vec3 piel;uniform vec3 pt;
float neu(int i){return smoothstep(.015,.075,P[i].y);} // 0: color casi gris, se compara y mueve por distancia; 1: color vivo, por tono
float peso(int i,vec3 k){float e=neu(i),d=wr(k.z-P[i].z)/mix(.1,1.3,P[i].w)*e,R=.05+.16*P[i].w,c=mix(length(k.y*vec2(cos(k.z),sin(k.z))-P[i].y*vec2(cos(P[i].z),sin(P[i].z)))/R,(k.y-P[i].y)/R,e),l=(k.x-P[i].x)/((.22+.7*P[i].w)*mix(.5,1.,e));return exp(-d*d-c*c-l*l)*mix(1.,smoothstep(.006,.025,k.y),e);}
void main(){vec4 s=texture(t,v);vec3 q=toLab(s.rgb);
 if(piel.x+piel.y+piel.z>0.){float m=texture(uSk,v).r;float h=wr(atan(q.z,q.y)-atan(pt.z,pt.y));m*=1.-smoothstep(.9,1.5,abs(h));float C=length(q.yz),T=length(pt.yz),r=clamp(q.x/max(pt.x,.05),.4,1.25);
  if(m>0.){vec3 lo=toLab(texture(uLow,v).rgb);float C2=mix(C,clamp(C+(T*mix(1.,r,.5)-length(lo.yz))*.9,0.,.4),piel.y*m);float a=atan(q.z,q.y),b=atan(lo.z,lo.y);a+=wr(atan(pt.z,pt.y)-b)*piel.x*m*.95;q.yz=vec2(cos(a),sin(a))*C2;q.x+=(pt.x-lo.x)*piel.z*m*.7;}}
 vec3 k=q,o0=vec3(q.x,length(q.yz),atan(q.z,q.y));float w0=0.;
 for(int i=0;i<n;i++){float w=peso(i,o0);if(i==ver)w0=w;vec3 z=k;vec2 e=P[i].y*vec2(cos(P[i].z),sin(P[i].z));z.yz+=(e-q.yz)*D[i].w;z.x+=(P[i].x-q.x)*D[i].w*.7;
  float A=max(P[i].y,.002),T=max(0.,A*(1.+D[i].y)+max(0.,D[i].y)*.06),cs=cos(D[i].x),sn=sin(D[i].x);mat2 R=mat2(cs,sn,-sn,cs);z.yz=mix(z.yz+R*(e/A*T)*step(.002,P[i].y)-e,R*z.yz*(T/A),neu(i));z.x+=D[i].z;k+=(z-k)*w;}
 vec3 c=toRgb(k);if(ver>=0)c=mix(vec3(lum(s.rgb)*.6),c,w0);
 o=vec4(n>0||piel.x+piel.y+piel.z>0.?c:s.rgb,s.a);}`;
// Acabado: blanco y negro, balance en tres zonas y grano
export const ACABADO=H+LAB+`uniform sampler2D t;uniform float bn,grano,granoT,uAsp;uniform float mx[6];uniform vec4 bs,bm,bh;
float hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}
void main(){vec4 s=texture(t,v);vec3 c=s.rgb;
 if(bn>.5){vec3 q=toLab(c);float h=atan(q.z,q.y),C=length(q.yz),k=0.,w=0.;float H6[6]=float[6](.51,1.01,1.83,2.49,-1.68,-.42);for(int i=0;i<6;i++){float d=wr(h-H6[i])/.5,g=exp(-d*d);k+=mx[i]*g;w+=g;}c=vec3(max(0.,lum(c))*exp2(k/max(w,.05)*1.4*smoothstep(0.,.075,C)));}
 float y=clamp(lum(c),0.,1.),a=1.-smoothstep(0.,.5,y),b=smoothstep(.45,1.,y),m=1.-a-b;m=max(m,0.);
 c*=exp2(bs.w*a+bm.w*m+bh.w*b);c+=(bs.rgb*a*(.25+y)+bm.rgb*m*.55+bh.rgb*b*.5)*.45;
 if(grano>0.){vec2 p=vec2(v.x*uAsp,v.y)*mix(1500.,420.,granoT);float g=(vn(p)+vn(p*1.93+17.)*.7)/1.7-.5;c+=g*grano*.32*(.35+.65*(1.-abs(2.*clamp(lum(c),0.,1.)-1.)));}
 o=vec4(c,s.a);}`;
// Vista de la máscara de una capa con su rango de luz
export const RANGO=H+`uniform sampler2D t,uM;uniform vec2 rg;void main(){float y=lum(texture(t,v).rgb);o=vec4(vec3(texture(uM,v).r*smoothstep(rg.x-.1,rg.x+.02,y+step(rg.x,.001))*(1.-smoothstep(rg.y-.02,rg.y+.1,y-step(.999,rg.y)))),1);}`;

// Mezcla la foto con su versión sin ruido y conserva lo que rebasa el blanco
export const MEZCLA=H+`uniform sampler2D t,uD;uniform float am;void main(){vec4 s=texture(t,v);o=vec4(s.rgb+(texture(uD,v).rgb-clamp(s.rgb,0.,1.))*am,s.a);}`;
// Pega el resultado del borrador con IA en su recuadro
export const PARCHE=H+`uniform sampler2D t,uP;uniform vec4 box;uniform float op;void main(){vec4 s=texture(t,v);vec2 u=(v-box.xy)/box.zw;if(any(lessThan(u,vec2(0)))||any(greaterThan(u,vec2(1)))){o=s;return;}vec4 q=texture(uP,u);o=vec4(mix(s.rgb,q.rgb,q.a*op),s.a);}`;
// Cabellos sueltos: máximo o mínimo en una línea, para separar lo delgado de lo que tiene cuerpo
export const EXTREMO=H+`uniform sampler2D t;uniform vec2 d;uniform int r;uniform float sig;void main(){vec3 c=texture(t,v).rgb*sig;for(int i=1;i<=r;i++){c=max(c,max(texture(t,v+d*float(i)).rgb*sig,texture(t,v-d*float(i)).rgb*sig));}o=vec4(c*sig,1);}`;
const FINO=`uniform sampler2D t,uC,uH,uHs,uHb,uSk,uPe;uniform float pol;
float fino(){return pol*(lum(texture(uC,v).rgb)-lum(texture(t,v).rgb));}
float cuerpo(){return smoothstep(.6,.92,texture(uHs,v).r);}
`;
export const SUELTO1=H+FINO+`void main(){float ot=max(0.,texture(uPe,v).r-texture(uH,v).r),k=(1.-smoothstep(.006,.024,fino()))*(1.-cuerpo())*(1.-smoothstep(.2,.7,max(ot,texture(uSk,v).r)))+1e-4;o=vec4(texture(t,v).rgb*k,k);}`;
export const SUELTO2=H+FINO+`uniform sampler2D uF;uniform float am,ver;void main(){vec4 s=texture(t,v),f=texture(uF,v);float ot=max(0.,texture(uPe,v).r-texture(uH,v).r),b=smoothstep(.003,.04,texture(uHb,v).r)*(1.-cuerpo())*(1.-smoothstep(.15,.6,max(ot,texture(uSk,v).r)))*smoothstep(.002,.02,f.a);
 float w=smoothstep(mix(.03,.008,am),mix(.075,.028,am),fino())*b*smoothstep(0.,.35,am);vec3 q=texture(uC,v).rgb;
 // Lejos del cabello usa el fondo suavizado; junto al contorno, el valor vecino, que conserva el borde nítido
 o=vec4(mix(s.rgb,mix(q,f.rgb/max(f.a,1e-5),smoothstep(.45,.75,f.a)),w),s.a);}`;
