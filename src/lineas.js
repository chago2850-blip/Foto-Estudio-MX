// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Líneas rectas que entran en el hueco, como las juntas de unos azulejos o el borde de una pared. Se miden en la foto,
// se comprueba en la propuesta del modelo hasta dónde siguen y se vuelven a dibujar con el trazo real de la foto.
const lee=(I,w,h,x,y,c)=>{x=Math.max(0,Math.min(w-1.001,x));y=Math.max(0,Math.min(h-1.001,y));const a=x|0,b=y|0,u=x-a,v=y-b,i=(b*w+a)*3+c,j=i+(a<w-1?3:0),q=b<h-1?w*3:0;return(I[i]*(1-u)+I[j]*u)*(1-v)+(I[i+q]*(1-u)+I[j+q]*u)*v;};
// En un punto y una dirección normal: trazo delgado (r) y cambio que se mantiene entre un lado y otro (e), con el canal que más lo muestra
function mide(I,w,h,x,y,nx,ny,t){let r=0,e=0;for(let c=0;c<3;c++){const m=lee(I,w,h,x,y,c),a=lee(I,w,h,x-nx*t,y-ny*t,c),b=lee(I,w,h,x+nx*t,y+ny*t,c),q=(a+b)/2-m;if(Math.abs(q)-Math.abs(a-b)/2>Math.abs(r))r=Math.sign(q)*(Math.abs(q)-Math.abs(a-b)/2);if(Math.abs(b-a)>Math.abs(e)){const a2=lee(I,w,h,x-nx*2.2*t,y-ny*2.2*t,c),b2=lee(I,w,h,x+nx*2.2*t,y+ny*2.2*t,c),g=Math.sign(b-a)*Math.max(0,Math.min(Math.abs(b-a),Math.sign(b-a)*(b2-a2)*1.6));if(Math.abs(g)>Math.abs(e))e=g;}}return[r,e];}
// a: foto con el hueco ya propuesto por el modelo, W×H; h0: hueco; v0: gente que se queda
export function busca(a,h0,v0,W,H){const N=W*H,L=Math.max(W,H),NA=360,D=Math.ceil(Math.hypot(W,H)),A=new Float32Array(2*D*NA),P=[],cs=[],sn=[];for(let k=0;k<NA;k++){cs.push(Math.cos(k*Math.PI/NA));sn.push(Math.sin(k*Math.PI/NA));}
 for(let y=4;y<H-4;y++)for(let x=4;x<W-4;x++){const i=y*W+x;if(v0[i])continue;let m=0,mt=0,C=0,Z=0;for(let k=0;k<12;k++){const nx=cs[k*NA/12],ny=sn[k*NA/12],[r,e]=mide(a,W,H,x,y,nx,ny,3),f=Math.max(Math.abs(r)*2,Math.abs(e));C+=f*f*Math.cos(2*k*Math.PI/12);Z+=f*f*Math.sin(2*k*Math.PI/12);if(f<12||f<m)continue;
   // Solo el centro del trazo
   const [r1,e1]=mide(a,W,H,x-nx,y-ny,nx,ny,3),[r2,e2]=mide(a,W,H,x+nx,y+ny,nx,ny,3);if(f<Math.max(Math.abs(r1)*2,Math.abs(e1))||f<Math.max(Math.abs(r2)*2,Math.abs(e2)))continue;m=f;mt=1;}
  if(mt)P.push([x,y,Math.round(Math.atan2(Z,C)/2/Math.PI*NA+NA)%NA,h0[i]?.5:1,1]);}
 const vota=(p,s)=>{for(let q=-22;q<=22;q++){const k=((p[2]+q)%NA+NA)%NA,o=Math.round(p[0]*cs[k]+p[1]*sn[k])+D;A[k*2*D+o]+=s*p[3]*(1-Math.abs(q)/40);}};for(const p of P)vota(p,1);
 const S=[],R=[];for(let it=0;it<140&&S.length<30;it++){let b=0,bi=0;for(let i=0;i<A.length;i++)if(A[i]>b){b=A[i];bi=i;}if(b<L*.04)break;const k=bi/(2*D)|0;let nx=cs[k],ny=sn[k],o=bi%(2*D)-D;
  // Ajuste fino con los puntos de la foto; los del modelo pesan poco
  for(let z=0;z<4;z++){let s=0,mx=0,my=0;const Q=P.filter(p=>p[4]&&Math.abs(p[0]*nx+p[1]*ny-o)<(z<2?2.5:1.6));for(const p of Q){const q=p[3]===1?1:.4;s+=q;mx+=p[0]*q;my+=p[1]*q;}if(s<8)break;mx/=s;my/=s;let xx=0,xy=0,yy=0;for(const p of Q){const q=p[3]===1?1:.4,u=p[0]-mx,v=p[1]-my;xx+=u*u*q;xy+=u*v*q;yy+=v*v*q;}const t=.5*Math.atan2(2*xy,xx-yy);let x=-Math.sin(t),y=Math.cos(t);if(x*nx+y*ny<0){x=-x;y=-y;}nx=x;ny=y;o=mx*nx+my*ny;}
  for(const p of P)if(p[4]&&Math.abs(p[0]*nx+p[1]*ny-o)<3.5){p[4]=0;vota(p,-1);}A[bi]=0;
  const l=tramo({nx,ny,o},a,h0,v0,W,H,L);if(l!==undefined)R.push({nx,ny,o});if(l&&!S.some(q=>Math.abs(q.nx*nx+q.ny*ny)>.998&&Math.abs(q.o*Math.sign(q.nx*nx+q.ny*ny)-o)<(q.borde?16:5)&&q.t1>l.t0&&l.t1>q.t0))S.push(l);}
 // Un trazo delgado termina donde topa con un borde. Si el modelo lo insinúa más allá, sigue hasta ahí o hasta el otro lado del hueco
 for(const l of S){const cr=l.borde?[]:S.filter(q=>q.borde&&Math.abs(q.nx*l.nx+q.ny*l.ny)<.9).map(q=>cruce(l,q)).filter(t=>t!==null);for(const [k,f] of[['t0',-1],['t1',1]]){const c=cr.filter(t=>Math.abs(t-l[k])<L*.04);if(c.length){l[k]=c.reduce((a,b)=>Math.abs(b-l[k])<Math.abs(a-l[k])?b:a);continue;}
   let u=l.E.findIndex(q=>q.t===Math.round(l[k]));if(u<0||!l.E[u].h)continue;const tope=cr.filter(t=>(t-l[k])*f>0).reduce((a,b)=>a===null||Math.abs(b-l[k])<Math.abs(a-l[k])?b:a,null);let n=0,ok=0;while(l.E[u]&&l.E[u].h&&!l.E[u].v&&(tope===null||(tope-l.E[u].t)*f>0)){n++;ok+=l.E[u].f>.12;u+=f;}if(n&&ok>n*.45)l[k]=tope!==null&&(!l.E[u]||l.E[u].h)?tope:l.E[u-f].t;}}
 for(const l of S)l.otras=R;return S;}
const punto=(l,t)=>[l.nx*l.o-l.ny*t,l.ny*l.o+l.nx*t];
function cruce(l,q){const d=-l.ny*q.nx+l.nx*q.ny;if(Math.abs(d)<.1)return null;const t=(q.o-l.o*(l.nx*q.nx+l.ny*q.ny))/d,[x,y]=punto(l,t),s=-q.ny*x+q.nx*y;return s>q.a-20&&s<q.b+20?t:null;}
// null: hay línea, pero no entra al hueco; undefined: no hay línea
// Dónde se ve la línea en la foto (K) y hasta dónde sigue dentro del hueco según el modelo
function tramo(l,a,h0,v0,W,H,L){const T=Math.ceil(Math.hypot(W,H)),E=[];for(let t=-T;t<=T;t++){const [x,y]=punto(l,t);if(x<4||y<4||x>W-5||y>H-5)continue;const i=(y|0)*W+(x|0);let r=0,e=0;for(let R=h0[i]?2.5:1.5,d=-R;d<=R;d+=R/3){const [u,v]=mide(a,W,H,x+l.nx*d,y+l.ny*d,l.nx,l.ny,3);if(Math.abs(u)>Math.abs(r))r=u;if(Math.abs(v)>Math.abs(e))e=v;}E.push({t,h:h0[i],v:v0[i],r,e});}
 const K=E.filter(q=>!q.h&&!q.v);if(K.length<L*.05)return undefined;const med=(k,X)=>{const s=X.map(q=>q[k]).sort((a,b)=>a-b);return s[s.length>>1]||0;},vistos=K.filter(q=>Math.abs(q.r)*2>10||Math.abs(q.e)>14);if(vistos.length<L*.05)return undefined;const mr=med('r',vistos),me=med('e',vistos),borde=Math.abs(me)>Math.abs(mr)*2.2,val=q=>borde?q.e*Math.sign(me):q.r*Math.sign(mr),ref=borde?Math.abs(me):Math.abs(mr);if(ref<(borde?14:8))return undefined;
 for(const q of E){q.f=val(q)/ref;q.si=!q.v&&q.f>(q.h?.25:.4);}let mejor=null;
 // Cada entrada al hueco debe venir de un trozo visible de la línea
 let firme=false;for(const pasa of[.6,.25])for(let i=1;i<E.length;i++)for(const f of[1,-1]){if(pasa<.6&&!firme)break;const de=E[i-(f>0?1:0)],en=E[i-(f>0?0:1)];if(de.h||!en.h||de.v)continue;const p=E.indexOf(de);let s=0,c=0;for(let j=1;j<=60;j++){const q=E[p-f*j];if(!q||q.h||q.v)break;c++;s+=q.si;}if(c<(pasa<.6?4:6)||s<c*pasa)continue;let u=p+f,fin=u,n=0,ok=0;const cola=[];while(E[u]&&E[u].h&&!E[u].v){cola.push(E[u].si?1:0);ok+=cola.at(-1);n++;if(cola.length>28)ok-=cola.shift();if(cola.length>=20&&ok<cola.length*.35)break;if(E[u].si)fin=u;u+=f;}
  if(E[u]&&!E[u].h||!E[u])fin=u-f;const x=Math.min(E[p].t,E[fin].t),y=Math.max(E[p].t,E[fin].t);if(y-x<10)continue;firme=true;mejor=mejor?{t0:Math.min(mejor.t0,x),t1:Math.max(mejor.t1,y)}:{t0:x,t1:y};}
 if(!mejor)return null;const ks=E.filter(q=>q.si&&!q.h&&!q.v).map(q=>q.t);return{...l,...mejor,borde,ks,E,a:Math.min(ks[0],mejor.t0),b:Math.max(ks.at(-1),mejor.t1)};}
// Deja la propuesta del modelo sin sus trazos borrosos: junto a cada línea toma el color de más afuera del mismo lado
export function limpia(a,S,h0,W,H,R=6){const o=Float32Array.from(a);for(const l of [...S].sort((p,q)=>p.borde-q.borde)){a=Float32Array.from(o);for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!h0[i])continue;const d=x*l.nx+y*l.ny-l.o;if(Math.abs(d)>R)continue;const t=-x*l.ny+y*l.nx;if(t<l.t0-R||t>l.t1+R)continue;const [u,v]=[x-l.nx*d,y-l.ny*d],s=R+2;for(let c=0;c<3;c++){const p=lee(a,W,H,u-l.nx*s,v-l.ny*s,c),q=lee(a,W,H,u+l.nx*s,v+l.ny*s,c),k=(d+R)/(2*R);o[i*3+c]=l.borde?(d<0?p:q):p*(1-k)+q*k;}}}return o;}
// Puntos de la foto que caen en una junta: no sirven para tejer la superficie
export function trazos(S,W,H,R=2){const m=new Uint8Array(W*H);for(const l of S)if(!l.borde)for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(Math.abs(x*l.nx+y*l.ny-l.o)>R)continue;const t=-x*l.ny+y*l.nx;if(t>l.a-4&&t<l.b+4)m[y*W+x]=1;}return m;}
// Dibuja las líneas en grande, sobre el relleno ya tejido. foto y o: RGB w×h
export function dibuja(o,foto,S,hueco,veto,w,h,W,H){const k=w/W,T0=Math.max(4,Math.round(4*k)),libre=(x,y)=>{x=Math.round(x);y=Math.round(y);return x>=0&&y>=0&&x<w&&y<h&&!hueco[y*w+x]&&!veto[y*w+x];};
 const G=S.map(l=>({...l,o:(l.o+.5*(l.nx+l.ny))*k-.5*(l.nx+l.ny),t0:l.t0*k,t1:l.t1*k,a:l.a*k,b:l.b*k,ks:new Set(l.ks)}));
 for(const l of G)l.otras=(l.otras||[]).map(q=>({...q,o:(q.o+.5*(q.nx+q.ny))*k-.5*(q.nx+q.ny)})).filter(q=>Math.abs(q.nx*l.nx+q.ny*l.ny)<.9).map(q=>{const d=-l.ny*q.nx+l.nx*q.ny;return(q.o-l.o*(l.nx*q.nx+l.ny*q.ny))/d;});
 let liso=null;for(const l of G.sort((p,q)=>q.borde-p.borde)){if(!l.borde)liso??=Uint8Array.from(o);const T=l.borde?2*T0:T0;
  // Trozos visibles y limpios de la línea, con su centro exacto
  const F=[];for(let t=Math.ceil(l.a);t<=l.b;t++){if(!l.ks.has(Math.round(t/k))||l.otras.some(c=>Math.abs(c-t)<T+3))continue;const [x,y]=punto(l,t);let ok=true;for(const d of[-2*T,-T,0,T,2*T])for(const j of[-4,0,4])if(!libre(x+l.nx*d-l.ny*j,y+l.ny*d+l.nx*j))ok=false;if(ok)F.push(t);}if(F.length<12)continue;
  const lado=(I,t,s,c)=>{let z=0,n=0;for(let j=-6;j<=6;j+=3)for(let d=T;d<=2*T;d+=2){const [x,y]=punto(l,t+j);if(I===foto&&!libre(x+l.nx*d*s,y+l.ny*d*s))continue;z+=lee(I,w,h,x+l.nx*d*s,y+l.ny*d*s,c);n++;}return n?z/n:0;};
  const cen=new Map();for(const t of F){const [x,y]=punto(l,t);let b=-1,bd=0;for(let d=-3*k;d<=3*k;d+=.5){const [r,e]=mide(foto,w,h,x+l.nx*d,y+l.ny*d,l.nx,l.ny,Math.max(3,k*1.5)),v=l.borde?Math.abs(e):Math.abs(r);if(v>b){b=v;bd=d;}}cen.set(t,bd);}
  const suav=t=>{const s=[];for(let j=-24;j<=24;j++)if(cen.has(t+j))s.push(cen.get(t+j));s.sort((a,b)=>a-b);const q=s.length>>2,m=s.slice(q,s.length-q);return m.reduce((a,b)=>a+b,0)/m.length;};let Lf=F.map(t=>({t,d:suav(t),p:[0,1,2].map(c=>[lado(foto,t,-1,c),lado(foto,t,1,c)])})).map(f=>({...f,m:mide(foto,w,h,...punto({...l,o:l.o+f.d},f.t),l.nx,l.ny,Math.max(3,k*1.5))[l.borde?1:0]}));
  // Descarta trozos raros: una mancha, un brillo o el cruce con otra línea
  const sg=Math.sign(Lf.reduce((a,f)=>a+f.m,0))||1,mm=sg*Lf.map(f=>f.m*sg).sort((a,b)=>a-b)[Lf.length*.6|0];Lf=Lf.filter(f=>f.m/mm>.45&&f.m/mm<2);if(Lf.length<12)continue;
  // El desvío entre la recta y la línea real, medido en cada entrada al hueco
  const cerca=t=>{let a=Lf[0];for(const q of Lf)if(Math.abs(q.t-t)<Math.abs(a.t-t))a=q;return a;},ini=cerca(l.t0),fin=cerca(l.t1),ia=Math.abs(ini.t-l.t0)<60,fa=Math.abs(fin.t-l.t1)<60,desv=t=>{const z=Math.max(0,Math.min(1,(t-l.t0)/(l.t1-l.t0)));return ia&&fa?ini.d*(1-z)+fin.d*z:ia?ini.d:fa?fin.d:0;};
  const base=Uint8Array.from(o),n=Lf.length,X0=Math.max(0,Math.floor(Math.min(punto(l,l.t0)[0],punto(l,l.t1)[0])-T*3)),X1=Math.min(w-1,Math.ceil(Math.max(punto(l,l.t0)[0],punto(l,l.t1)[0])+T*3)),Y0=Math.max(0,Math.floor(Math.min(punto(l,l.t0)[1],punto(l,l.t1)[1])-T*3)),Y1=Math.min(h-1,Math.ceil(Math.max(punto(l,l.t0)[1],punto(l,l.t1)[1])+T*3)),loc=new Map(),local=t=>{t=Math.round(t/3)*3;if(!loc.has(t))loc.set(t,[0,1,2].map(c=>[lado(base,t,-1,c),lado(base,t,1,c)]));return loc.get(t);};
  for(let y=Y0;y<=Y1;y++)for(let x=X0;x<=X1;x++){const i=y*w+x;if(!hueco[i])continue;const t=-x*l.ny+y*l.nx;if(t<l.t0-(l.borde?T:1)||t>l.t1+(l.borde?T:1))continue;const d=x*l.nx+y*l.ny-l.o-desv(t);if(Math.abs(d)>T)continue;
   // Recorre los trozos visibles de ida y vuelta para no repetir siempre lo mismo
   const z=Math.round(Math.abs(t-l.t0)),q=z%(2*n),f=Lf[q<n?n-1-q:q-n],lo=local(t),[u,v]=punto(l,f.t),e=d+f.d,peso=Math.min(1,(T-Math.abs(d))/(T*.4));
   for(let c=0;c<3;c++){const s=(lee(foto,w,h,u+l.nx*e,v+l.ny*e,c)*2+lee(foto,w,h,u+l.nx*e-l.ny*2,v+l.ny*e+l.nx*2,c)+lee(foto,w,h,u+l.nx*e+l.ny*2,v+l.ny*e-l.nx*2,c))/4,[A,B]=f.p[c],m=Math.max(0,Math.min(1,l.borde?(d+1.5)/3:(d+T)/(2*T)));let r;if(l.borde)r=s+(lo[c][0]-A)*(1-m)+(lo[c][1]-B)*m;else{
    // En el cruce de dos trazos queda el más marcado; sumarlos dejaría un punto oscuro
    const z=liso[i*3+c],v=(s-(A*(1-m)+B*m))*peso;if(Math.abs(v)>Math.abs(o[i*3+c]-z))o[i*3+c]=Math.max(0,Math.min(255,z+v+.5));continue;}o[i*3+c]=Math.max(0,Math.min(255,o[i*3+c]+(r-o[i*3+c])*peso+.5));}}}
 return o;}
