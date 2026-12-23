# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 autores de Foto Estudio MX
# Convierte la base de datos abierta Lensfun (CC BY-SA 3.0) a un JSON compacto: python3 lentes.py <carpeta db> <salida>
import sys,glob,json,xml.etree.ElementTree as X
cams={};lenses=[]
f=lambda e,k,d=0:round(float(e.get(k,d)),6)
for p in sorted(glob.glob(sys.argv[1]+'/*.xml')):
    r=X.parse(p).getroot()
    for c in r.findall('camera'):
        crop=c.find('cropfactor')
        if crop is None:continue
        mk=[m.text for m in c.findall('maker') if not m.get('lang')];
        for m in c.findall('model'):
            if not m.get('lang') or m.get('lang')=='en':cams[(mk[0]+'|'+m.text).lower()]=[float(crop.text),c.find('mount').text if c.find('mount') is not None else '']
    for l in r.findall('lens'):
        k=l.find('calibration')
        if k is None:continue
        crop=l.find('cropfactor');D=[];V=[]
        for d in k.findall('distortion'):
            t=d.get('model')
            if t=='ptlens':a,b,c=f(d,'a'),f(d,'b'),f(d,'c');D.append([f(d,'focal'),round(1-a-b-c,6),c,b,a,0])
            elif t=='poly3':q=f(d,'k1');D.append([f(d,'focal'),round(1-q,6),0,q,0,0])
            elif t=='poly5':D.append([f(d,'focal'),1,0,f(d,'k1'),0,f(d,'k2')])
        for v in k.findall('vignetting'):
            if v.get('model')=='pa' and float(v.get('distance',1000))>=10:V.append([f(v,'focal'),f(v,'aperture'),f(v,'k1'),f(v,'k2'),f(v,'k3')])
        if not D and not V:continue
        names=sorted({m.text for m in l.findall('model') if m.text and (not m.get('lang') or m.get('lang')=='en')})
        mk=l.find('maker').text;lenses.append([mk,names,[m.text for m in l.findall('mount')],float(crop.text) if crop is not None else 1,l.findtext('aspect-ratio') or '',D,V])
json.dump({'c':cams,'l':lenses},open(sys.argv[2],'w'),separators=(',',':'),ensure_ascii=False);print(len(cams),'cámaras',len(lenses),'lentes')
