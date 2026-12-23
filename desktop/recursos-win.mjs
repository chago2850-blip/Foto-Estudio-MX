// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Pone nombre, versión e icono propios al programa de Windows
import fs from 'fs';import * as R from 'resedit';
const [,,src,out,ico,ver]=process.argv,exe=R.NtExecutable.from(fs.readFileSync(src),{ignoreCert:true}),res=R.NtExecutableResource.from(exe),I=R.Data.IconFile.from(fs.readFileSync(ico));
const g=R.Resource.IconGroupEntry.fromEntries(res.entries)[0];R.Resource.IconGroupEntry.replaceIconsForResource(res.entries,g.id,g.lang,I.icons.map(x=>x.data));
const v=R.Resource.VersionInfo.fromEntries(res.entries)[0],[a,b,c]=ver.split('.').map(Number);v.setFileVersion(a,b,c,0);v.setProductVersion(a,b,c,0);
for(const l of v.getAllLanguagesForStringValues()){v.setStringValues(l,{ProductName:'Foto Estudio MX',FileDescription:'Foto Estudio MX',CompanyName:'Foto Estudio MX',InternalName:'Foto Estudio MX',OriginalFilename:'Foto Estudio MX.exe',LegalCopyright:'Incluye Electron y otros componentes; ver la carpeta licencias',FileVersion:ver,ProductVersion:ver});}
v.outputToResourceEntries(res.entries);res.outputResource(exe);fs.writeFileSync(out,Buffer.from(exe.generate()));
