import React from 'react';
import { useGym } from './ui.jsx';
import { Icono } from './Icono.jsx';
import { CATS, catInfo } from '../data/catalog.js';
import { imagenEjercicio } from '../data/ejercicios.js';
import { IMG_EJERCICIOS } from '../data/imagenes.js';
import { Native } from '../native/index.js';

// La foto de un ejercicio: la que elegiste de la app, si no la tuya y, si no, la que le toca por su nombre
export function fotoDeEjercicio(id, ex, fotos) {
  if (fotos && fotos[id] && !(ex && ex.imagen && IMG_EJERCICIOS[ex.imagen])) return { src: Native.photoSrc(fotos[id]), propia: true };
  return { src: imagenEjercicio(id, ex), propia: false };
}
export function useImagenEjercicio(id) {
  const { state, fotos } = useGym();
  return fotoDeEjercicio(id, state.exercises[id], fotos);
}

// Miniatura de un ejercicio. No se amplía: va dentro de filas que ya se tocan
export function EjMini({ id, size = 48, radio, style }) {
  const { state } = useGym();
  const { src, propia } = useImagenEjercicio(id);
  const ex = state.exercises[id];
  const color = catInfo(CATS, ex ? ex.cat : '').color;
  const base = { width: size, height: size, borderRadius: radio || Math.round(size * 0.3), flexShrink: 0, ...style };
  if (src) return <img src={src} alt="" loading="lazy" style={{ ...base, objectFit: 'cover', display: 'block', background: '#0F1C1A', filter: propia ? undefined : 'brightness(1.25)' }} />;
  return <span aria-hidden="true" style={{ ...base, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: color + '26', color }}><Icono n="pesa" size={Math.round(size * 0.5)} /></span>;
}
