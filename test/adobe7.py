# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 autores de Foto Estudio MX
# Prepara (sin argumentos) o revisa (con "ver") las fotos de la prueba de Adobe RGB. La referencia es LittleCMS, no la app
import sys,struct,io,numpy as np
from PIL import Image,ImageCms
D='/tmp/ad/';ad=ImageCms.ImageCmsProfile(D+'adobe.icc');sr=ImageCms.createProfile('sRGB')
C=[(0,255,0),(0,200,120),(40,230,60),(0,180,190),(255,0,0),(200,40,30),(30,30,200),(255,255,255),(128,128,128),(20,20,20),(200,160,130),(90,140,60),(240,220,40),(120,60,160),(0,120,60),(60,200,220)]
a=np.zeros((400,800,3),np.uint8)
for i,c in enumerate(C):a[(i//8)*200:(i//8)*200+200,(i%8)*100:(i%8)*100+100]=c
P=[((i//8)*200+100,(i%8)*100+50) for i in range(16)]
if len(sys.argv)<2:
 icc=open(D+'adobe.icc','rb').read();im=Image.fromarray(a);im.save(D+'a.jpg',quality=98,subsampling=0,icc_profile=icc);im.save(D+'a8.tif',icc_profile=icc);im.save(D+'s.png')
 e=Image.Exif();e[271]='Canon';x=e.get_ifd(0x8769);x[0xA001]=65535;x[0xA005]={1:'R03',2:b'0100'};im.save(D+'r03.jpg',quality=98,subsampling=0,exif=e)
 b=(a.astype(np.uint16)*257).tobytes();T=[(256,4,1,800),(257,4,1,400),(258,3,3,None),(259,3,1,1),(262,3,1,2),(273,4,1,None),(277,3,1,3),(278,4,1,400),(279,4,1,len(b)),(34675,7,len(icc),None)];o=8+2+12*len(T)+4;ex=struct.pack('<3H',16,16,16)+b'\0\0'+icc;ex+=b'\0'*(len(ex)%2);v={258:o,34675:o+8,273:o+len(ex)}
 open(D+'a16.tif','wb').write(b'II*\0'+struct.pack('<IH',8,len(T))+b''.join(struct.pack('<HHII',t,y,n,v.get(t,x)) for t,y,n,x in T)+b'\0'*4+ex+b);sys.exit()
bad=0
def ok(n,x,*r):
 global bad;bad+=not x;print('OK' if x else 'FALLA',n,*r)
def rd(f):
 i=Image.open(D+f);return np.array(i.convert('RGB'))[tuple(np.array(P).T)].astype(int),i.info.get('icc_profile')
A=np.array(C);S=np.array(ImageCms.profileToProfile(Image.fromarray(a),ad,sr,renderingIntent=1))[tuple(np.array(P).T)].astype(int);AS=np.array(ImageCms.profileToProfile(Image.fromarray(a),sr,ad,renderingIntent=1))[tuple(np.array(P).T)].astype(int)
print('perfil:',ImageCms.getProfileDescription(ad).strip())
for f in('a_jpg','a8_tif','a16_tif','r03_jpg'):
 r,i=rd('s_%s_adobe.png'%f);d=abs(r-A).max();ok(f+' ida y vuelta en Adobe RGB',d<=4 and i and b'Adobe' in i.replace(b'\0',b''),d)
 r,i=rd('s_%s_srgb.png'%f);d=abs(r-S).max();ok(f+' a sRGB como LittleCMS',d<=3,d)
r,_=rd('s_s_png_srgb.png');ok('sRGB sin perfil no cambia',abs(r-A).max()<=1,abs(r-A).max());r,_=rd('s_s_png_adobe.png');ok('sRGB a Adobe RGB como LittleCMS',abs(r-AS).max()<=2,abs(r-AS).max())
r,i=rd('s_jpg.jpg');ok('JPG Adobe',abs(r-A).max()<=5 and i and b'Adobe' in i.replace(b'\0',b''),abs(r-A).max())
b=open(D+'s_tiff.tif','rb').read();n=struct.unpack('<H',b[8:10])[0];T={struct.unpack('<H',b[10+i*12:12+i*12])[0]:struct.unpack('<II',b[14+i*12:22+i*12]) for i in range(n)};o=T[273][1];t=np.frombuffer(b[o:o+800*400*6],'<u2').reshape(400,800,3)[tuple(np.array(P).T)]/257;ok('TIFF de 16 bits Adobe',abs(t-A).max()<=4.5 and b'\0A\0d\0o\0b\0e' in b[T[34675][1]:T[34675][1]+T[34675][0]],round(abs(t-A).max(),2))
r,_=rd('s_neutro.png');ok('curva, tonos, puntos, balance y capas casi neutros conservan el color',abs(r-A).max()<=12,abs(r-A).max(),r[0],r[3]);r,_=rd('s_trabajo_srgb.png');q,_=rd('s_a_jpg_srgb.png');ok('exportar sRGB no depende del modo de trabajo',(r==q).all())
m=np.array(Image.open(D+'s_marca.png').convert('RGB')).astype(int);ok('marca blanca sigue blanca',(m.min(2)>=254).sum()>200*100+500,(m.min(2)>=254).sum())
print('TODO BIEN' if not bad else f'{bad} FALLAS')
