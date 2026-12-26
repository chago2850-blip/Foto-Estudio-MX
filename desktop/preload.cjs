// SPDX-License-Identifier: GPL-3.0-or-later
// Copyright (C) 2026 autores de Foto Estudio MX
// Puente mínimo entre la página y el sistema
const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('escritorio',{camara:q=>ipcRenderer.invoke('camara',q),avisosCamara:f=>ipcRenderer.on('camara',(_,a)=>f(a)),fotos:f=>{ipcRenderer.on('fotos',(_,l)=>f(l));ipcRenderer.invoke('listo');},guardarUnion:(n,d,r)=>ipcRenderer.invoke('guardarUnion',n,d,r),guardar:(n,d)=>ipcRenderer.invoke('guardar',n,d),recientes:()=>ipcRenderer.invoke('recientes'),sesion:r=>ipcRenderer.invoke('sesion',r),leer:(c,n,a,b)=>ipcRenderer.invoke('leer',c,n,a,b),carpeta:()=>ipcRenderer.invoke('carpeta'),escribir:(c,n,d,s)=>ipcRenderer.invoke('escribir',c,n,d,s),ia:(q,d)=>ipcRenderer.invoke('ia',q,d),avisosIA:f=>ipcRenderer.on('ia',(_,a)=>f(a))});
