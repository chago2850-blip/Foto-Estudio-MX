#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 autores de Foto Estudio MX
"""Arma la app a partir del Electron oficial descargado.
Uso: empaquetar.py mac|win|linux ELECTRON.zip DESTINO [RCODESIGN]"""
import sys,os,shutil,subprocess,plistlib,json,pathlib
so,z,out=sys.argv[1],sys.argv[2],pathlib.Path(sys.argv[3]);root=pathlib.Path(__file__).resolve().parent.parent
ver=json.loads((root/'package.json').read_text())['version'];N='Foto Estudio MX'
out.mkdir(parents=True);subprocess.run(['unzip','-q',z,'-d',out],check=True)
app=out/f'{N}.app';res=out/'resources'
if so=='mac':(out/'Electron.app').rename(app);res=app/'Contents/Resources'
a=res/'app';a.mkdir();(res/'default_app.asar').unlink(missing_ok=True)
for f in('main.cjs','preload.cjs','ftp.cjs','ia.cjs','ajuste.cjs','modelo.cjs','borra.dgl'):shutil.copy(root/'desktop'/f,a)
shutil.copy(root/'docs/Manual del usuario.pdf',a)
# El motor de la IA se compila con .github/workflows/motor.yml y se deja en desktop/motor/mac o desktop/motor/win
x={'mac':'mac/sd-cli','win':'win/sd-cli.exe'}.get(so)
if x:(a/'motor').mkdir();shutil.copy(root/'desktop/motor'/x,a/'motor');(a/'motor'/pathlib.Path(x).name).chmod(0o755)
shutil.copy(root/'dist'/f'{N}.html',a);(a/'package.json').write_text(json.dumps({'name':'foto-estudio-mx','productName':N,'version':ver,'main':'main.cjs'}))
lic=res/'licencias';lic.mkdir()
for f in('LICENSE','LICENSES.chromium.html'):shutil.move(out/f,lic/('Electron-'+f if f=='LICENSE' else f))
for f in(root/'desktop/licencias').glob('*'):shutil.copy(f,lic)
shutil.copy(root/'LICENSE',lic/'GPL-3.0.txt')
sys.path.insert(0,str(root/'tools'));import fuentes;fuentes.reune(lic/'codigo-fuente.zip')
if so=='mac':
    c=app/'Contents';(c/'MacOS/Electron').rename(c/'MacOS'/N);p=plistlib.loads((c/'Info.plist').read_bytes())
    for k in list(p):
        if k.startswith('NS') and k.endswith('UsageDescription') or k in('ElectronAsarIntegrity','NSAppTransportSecurity'):del p[k]
    (res/'electron.icns').unlink();shutil.copy(root/'desktop/icono.icns',res/'icono.icns')
    p.update(CFBundleName=N,CFBundleDisplayName=N,CFBundleExecutable=N,CFBundleIdentifier='mx.fotoestudio.app',CFBundleIconFile='icono.icns',CFBundleShortVersionString=ver,CFBundleVersion=ver,LSApplicationCategoryType='public.app-category.photography',CFBundleDevelopmentRegion='es',
        CFBundleDocumentTypes=[dict(CFBundleTypeName='Fotografía',CFBundleTypeRole='Viewer',LSHandlerRank='Alternate',LSItemContentTypes=['public.jpeg','public.png','public.tiff','public.camera-raw-image'])])
    # Los programas auxiliares no traen el nombre de su ejecutable y sin él no se firman bien
    for h in (c/'Frameworks').glob('*.app'):
        i=h/'Contents/Info.plist';q=plistlib.loads(i.read_bytes());q.update(CFBundleExecutable=h.stem,CFBundleName=h.stem,CFBundleIdentifier='mx.fotoestudio.app.helper'+''.join(x for x in h.stem.replace('Electron Helper','') if x.isalpha()).lower().join(['.','']) .rstrip('.'),CFBundleVersion=ver,CFBundleShortVersionString=ver);i.write_bytes(plistlib.dumps(q))
    (c/'Info.plist').write_bytes(plistlib.dumps(p));(out/'version').unlink()
    if len(sys.argv)>4:subprocess.run([sys.argv[4],'sign',app],check=True,stdout=subprocess.DEVNULL)
if so=='win':
    (out/'version').unlink();subprocess.run(['node',root/'desktop/recursos-win.mjs',out/'electron.exe',out/f'{N}.exe',root/'desktop/icono.ico',ver],check=True);(out/'electron.exe').unlink()
print(app if so=='mac' else out)
