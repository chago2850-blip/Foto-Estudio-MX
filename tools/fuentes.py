#!/usr/bin/env python3
# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 autores de Foto Estudio MX
"""Junta el código fuente completo en un zip, para entregarlo junto con la app (GPL, sección 6).
Uso: python3 tools/fuentes.py DESTINO.zip"""
import sys,zipfile,pathlib
R=pathlib.Path(__file__).resolve().parent.parent
FUERA={'node_modules','models','dist','motor','.git','__pycache__'}
# Las fotos de prueba no se reparten: no todas tienen licencia libre
FOTOS={'.png','.jpg','.jpeg','.arw','.cr3'}
def reune(dest):
    n=0
    with zipfile.ZipFile(dest,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
        for p in sorted(R.rglob('*')):
            q=p.relative_to(R)
            if not p.is_file() or set(q.parts)&FUERA or q.parts[0]=='test' and p.suffix.lower() in FOTOS:continue
            z.write(p,pathlib.Path('foto-estudio-mx')/q);n+=1
    return n
if __name__=='__main__':print(reune(sys.argv[1]),'archivos')
