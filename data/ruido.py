# SPDX-License-Identifier: GPL-3.0-or-later
# Copyright (C) 2026 autores de Foto Estudio MX
# Pasa los pesos de ffdnet_color.pth a 16 bits: python3 ruido.py ffdnet_color.pth models/ruido.bin
# Lee el archivo de PyTorch sin instalar PyTorch y sin ejecutar nada de lo que contenga.
import collections,pickle,struct,sys,numpy as np
class U(pickle.Unpickler):
    def find_class(s,m,n):
        if (m,n)==('collections','OrderedDict'):return collections.OrderedDict
        if n=='_rebuild_tensor_v2':return lambda st,off,size,stride,*a:(st,off,size,stride)
        if n=='_rebuild_parameter':return lambda d,*a:d
        if m=='torch' and n.endswith('Storage'):return n
        raise pickle.UnpicklingError(f'{m}.{n}')
    def persistent_load(s,p):return p[2]
class P(pickle.Unpickler):
    def find_class(s,m,n):raise pickle.UnpicklingError(f'{m}.{n}')
f=open(sys.argv[1],'rb')
for _ in range(3):P(f).load()
capas=U(f).load();datos={}
for k in P(f).load():n=struct.unpack('<q',f.read(8))[0];datos[k]=np.frombuffer(f.read(n*4),'<f4')
with open(sys.argv[2],'wb') as o:
    for st,off,size,_ in capas.values():o.write(datos[st][off:off+int(np.prod(size))].astype('<f2').tobytes())
