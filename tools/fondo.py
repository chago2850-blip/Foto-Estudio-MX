# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 autores de Foto Estudio MX
# Convierte los pesos públicos de LaMa (big-lama, Apache 2.0) a ONNX para la app: pesos en 8 bits y transformada de Fourier
# escrita como productos de matrices, para que funcione con cualquier tamaño. Uso: python fondo.py big-lama.pt salida.onnx
import sys,numpy as np,torch,torch.nn.functional as F,onnx
from onnx import numpy_helper as nh,helper as oh
S={k.replace('generator.model.',''):v.float() for k,v in torch.jit.load(sys.argv[1],map_location='cpu').state_dict().items()}
def bn(k):s=S[k+'.weight']/torch.sqrt(S[k+'.running_var']+1e-5);return s,S[k+'.bias']-S[k+'.running_mean']*s
def P(x):return torch.nn.Parameter(x,requires_grad=False)
def rc(x,w,b=None,stride=1):
    p=w.shape[-1]//2;return F.conv2d(F.pad(x,(p,p,p,p),mode='reflect') if p else x,w,b,stride=stride)
class Bloque(torch.nn.Module):
    def __init__(s,k,ini=False):
        super().__init__();s.ini=ini;a,b=bn(k+'.bn_l');c,d=bn(k+'.bn_g');v=lambda z:z[:,None,None,None];f=k+'.ffc.'
        s.ll=P(S[f+'convl2l.weight']*v(a));s.bl=P(b);s.lg=P(S[f+'convl2g.weight']*v(c));s.bg=P(d)
        if ini:return
        s.gl=P(S[f+'convg2l.weight']*v(a));g=f+'convg2g.';e,h=bn(g+'conv1.1');s.c1=P(S[g+'conv1.0.weight']*v(e));s.b1=P(h);s.c2=P(S[g+'conv2.weight']*v(c))
        i=torch.cat([torch.arange(0,384,2),torch.arange(1,384,2)]);e,h=bn(g+'fu.bn');s.cf=P((S[g+'fu.conv_layer.weight']*v(e))[i][:,i]);s.bf=P(h[i])
    def forward(s,l,g,M):
        if s.ini:return F.relu(rc(l,s.ll,s.bl,2)),F.relu(rc(l,s.lg,s.bg,2))
        CW,SW,CH,SH,IC,IS=M;x=F.relu(F.conv2d(g,s.c1,s.b1));r=x@CW;i=-(x@SW);R=CH@r+SH@i;I=CH@i-SH@r
        z=F.relu(F.conv2d(torch.cat([R,I],1),s.cf,s.bf));R,I=z[:,:192],z[:,192:];y=(CH@R-SH@I)@IC-(CH@I+SH@R)@IS
        return F.relu(rc(l,s.ll,s.bl)+rc(g,s.gl)),F.relu(rc(l,s.lg,s.bg)+F.conv2d(x+y,s.c2))
class Red(torch.nn.Module):
    def __init__(s):
        super().__init__();v=lambda z:z[:,None,None,None];s.w=torch.nn.ParameterList();s.b=torch.nn.ParameterList()
        for i in(1,2,3):a,b=bn(f'{i}.bn_l');s.w.append(P(S[f'{i}.ffc.convl2l.weight']*v(a)));s.b.append(P(b))
        s.e=Bloque('4',True);s.m=torch.nn.ModuleList([Bloque(f'{i}.conv{j}') for i in range(5,23) for j in(1,2)]);s.tw=torch.nn.ParameterList();s.tb=torch.nn.ParameterList()
        for i in(24,27,30):a,b=bn(str(i+1));s.tw.append(P(S[f'{i}.weight']*a[None,:,None,None]));s.tb.append(P(S[f'{i}.bias']*a+b))
        s.fw=P(S['34.weight']);s.fb=P(S['34.bias'])
    def forward(s,x,*M):
        for i in range(3):x=F.relu(rc(x,s.w[i],s.b[i],1 if i==0 else 2))
        l,g=s.e(x,None,M)
        for i in range(0,36,2):a,b=s.m[i](l,g,M);a,b=s.m[i+1](a,b,M);l,g=l+a,g+b
        x=torch.cat([l,g],1)
        for i in range(3):x=F.relu(F.conv_transpose2d(x,s.tw[i],s.tb[i],stride=2,padding=1,output_padding=1))
        return torch.sigmoid(rc(x,s.fw,s.fb))
def matrices(H,W):
    h,w=H//8,W//8;k=np.arange(w//2+1);a=2*np.pi*np.outer(np.arange(w),k)/w;b=2*np.pi*np.outer(np.arange(h),np.arange(h))/h;q=np.where((k==0)|((w%2==0)&(k==w//2)),1,2)
    return[torch.tensor(m,dtype=torch.float32) for m in(np.cos(a)/w**.5,np.sin(a)/w**.5,np.cos(b)/h**.5,np.sin(b)/h**.5,(np.cos(a)*q).T/w**.5,(np.sin(a)*q).T/w**.5)]
if __name__=='__main__':
    r=Red().eval();x=torch.rand(1,4,128,168);x[:,3]=(x[:,3]>.7).float();x[:,:3]*=1-x[:,3:];M=matrices(128,168);N=['cw','sw','ch','sh','ic','is']
    with torch.no_grad():o=torch.jit.load(sys.argv[1],map_location='cpu').generator(x);print('diferencia con el original',float((o-r(x,*M)).abs().max()))
    torch.onnx.export(r,(x,*M),sys.argv[2],input_names=['x']+N,output_names=['y'],opset_version=17,dynamo=False,dynamic_axes={'x':{2:'H',3:'W'},'cw':{0:'w',1:'f'},'sw':{0:'w',1:'f'},'ch':{0:'h',1:'h2'},'sh':{0:'h',1:'h2'},'ic':{0:'f',1:'w'},'is':{0:'f',1:'w'}})
    m=onnx.load(sys.argv[2]);g=m.graph;I=[];Q=[]
    for t in g.initializer:
        a=nh.to_array(t)
        if a.dtype!=np.float32 or a.size<4096 or t.name.split('.')[0] in('w','tw','fw'): # la entrada y la salida quedan en 32 bits: en 8 cambian el color
           I.append(t);continue
        ax=0;e=np.maximum(abs(a).max(tuple(i for i in range(4) if i!=ax)),1e-8)/127;q=np.clip(np.round(a/e.reshape([-1 if i==ax else 1 for i in range(4)])),-127,127).astype(np.int8)
        n=t.name;I+=[nh.from_array(q,n+'_q'),nh.from_array(e.astype(np.float32),n+'_e'),nh.from_array(np.zeros(len(e),np.int8),n+'_z')];Q.append(oh.make_node('DequantizeLinear',[n+'_q',n+'_e',n+'_z'],[n],axis=ax))
    del g.initializer[:];g.initializer.extend(I);V=list(g.node);del g.node[:];g.node.extend(Q+V);onnx.checker.check_model(m);onnx.save(m,sys.argv[2])
