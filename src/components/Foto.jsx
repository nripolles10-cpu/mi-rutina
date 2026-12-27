/* =========================================================================
   FOTOS QUE SE AMPLÍAN
   <Foto> es una imagen que al tocarla se abre a pantalla completa. Dentro se puede
   ampliar con dos dedos, con dos toques o con la rueda, y mover con el dedo.
   Se cierra con ✕, con Atrás o tocando fuera de la imagen.
   ========================================================================= */
import React, { useEffect, useRef, useState } from 'react';
import ReactDOM from 'react-dom';
import { useBackHandler } from '../native/back.js';

const MAX = 5;
const limitar = (v, m) => Math.min(m, Math.max(-m, v));

function VisorFoto({ src, titulo, brillo, onClose }) {
  const caja = useRef(null);
  const img = useRef(null);
  const dedos = useRef(new Map());
  const gesto = useRef({ movido: false, dist: 0, ultimo: 0, x: 0, y: 0 });
  const [v, setV] = useState({ z: 1, x: 0, y: 0 });
  const [medida, setMedida] = useState(null);
  useBackHandler(true, onClose);

  // Ocupa todo lo que cabe sin deformarse, y así lo que sobra alrededor es «fuera de la foto»
  const encajar = () => {
    const c = caja.current, i = img.current;
    if (!c || !i || !i.naturalWidth || !c.clientWidth) return;
    const k = Math.min(c.clientWidth / i.naturalWidth, c.clientHeight / i.naturalHeight, 1000 / i.naturalWidth);
    setMedida({ width: Math.round(i.naturalWidth * k), height: Math.round(i.naturalHeight * k) });
    setV({ z: 1, x: 0, y: 0 });
  };
  useEffect(() => {
    encajar();
    window.addEventListener('resize', encajar);
    return () => window.removeEventListener('resize', encajar);
  }, []);

  // La foto ampliada no se puede arrastrar más allá de sus bordes
  const ajustar = (z, x, y) => {
    const zz = Math.min(MAX, Math.max(1, z));
    const c = caja.current, i = img.current;
    if (zz === 1 || !c || !i) return { z: zz, x: 0, y: 0 };
    return { z: zz, x: limitar(x, Math.max(0, (i.offsetWidth * zz - c.clientWidth) / 2)), y: limitar(y, Math.max(0, (i.offsetHeight * zz - c.clientHeight) / 2)) };
  };
  // Amplía dejando quieto el punto que se toca
  const ampliarEn = (px, py, factor) => setV((a) => {
    const c = caja.current.getBoundingClientRect();
    const z = Math.min(MAX, Math.max(1, a.z * factor)), k = z / a.z;
    const cx = px - c.left - c.width / 2, cy = py - c.top - c.height / 2;
    return ajustar(z, cx - (cx - a.x) * k, cy - (cy - a.y) * k);
  });

  useEffect(() => {
    const c = caja.current;
    const rueda = (e) => { e.preventDefault(); ampliarEn(e.clientX, e.clientY, e.deltaY < 0 ? 1.2 : 1 / 1.2); };
    c.addEventListener('wheel', rueda, { passive: false });
    return () => c.removeEventListener('wheel', rueda);
  }, []);

  const separacion = () => { const [a, b] = Array.from(dedos.current.values()); return { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }; };
  const alBajar = (e) => {
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesto.current;
    if (dedos.current.size === 1) { g.movido = false; g.x = e.clientX; g.y = e.clientY; }
    if (dedos.current.size === 2) { g.movido = true; g.dist = separacion().d; }
  };
  const alMover = (e) => {
    const antes = dedos.current.get(e.pointerId);
    if (!antes) return;
    const g = gesto.current;
    dedos.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (dedos.current.size === 2) {
      const s = separacion();
      ampliarEn(s.x, s.y, s.d / g.dist);
      g.dist = s.d;
      return;
    }
    if (Math.hypot(e.clientX - g.x, e.clientY - g.y) > 8) g.movido = true;
    const dx = e.clientX - antes.x, dy = e.clientY - antes.y;
    setV((a) => (a.z > 1 ? ajustar(a.z, a.x + dx, a.y + dy) : a));
  };
  const alSoltar = (e) => { dedos.current.delete(e.pointerId); };
  const alTocar = (e) => {
    const g = gesto.current;
    if (g.movido) return;
    if (e.target !== img.current) { onClose(); return; }
    const ahora = Date.now();
    if (ahora - g.ultimo < 320) {
      g.ultimo = 0;
      if (v.z > 1) setV({ z: 1, x: 0, y: 0 }); else ampliarEn(e.clientX, e.clientY, 2.5);
    } else g.ultimo = ahora;
  };

  // Lo que se toca aquí no llega a la tarjeta que hay debajo
  const parar = (e) => e.stopPropagation();
  return ReactDOM.createPortal(
    <div role="dialog" aria-label={titulo ? 'Foto de ' + titulo : 'Foto en grande'} data-testid="visor-foto" className="font-body" onClick={parar} onKeyDown={parar} onPointerDown={parar}
      style={{ position: 'fixed', inset: 0, zIndex: 130, background: '#050A09', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: 'calc(12px + var(--safe-top)) 16px 8px', flexShrink: 0 }}>
        <div className="font-display" style={{ color: '#F4F8F6', fontSize: 19, fontWeight: 700, lineHeight: 1.2, minWidth: 0 }}>{titulo || ''}</div>
        <button type="button" onClick={onClose} className="btn btn-ghost" style={{ padding: '8px 14px', flexShrink: 0, borderRadius: 999 }}>✕ Cerrar</button>
      </div>
      <div ref={caja} data-testid="visor-lienzo" onPointerDown={alBajar} onPointerMove={alMover} onPointerUp={alSoltar} onPointerCancel={alSoltar} onPointerLeave={alSoltar} onClick={alTocar}
        style={{ flex: 1, minHeight: 0, overflow: 'hidden', touchAction: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center', userSelect: 'none', WebkitUserSelect: 'none' }}>
        <img ref={img} src={src} alt="Foto en grande" draggable={false} onLoad={encajar}
          style={{ ...(medida || { width: '100%', height: '100%' }), flexShrink: 0, objectFit: 'contain', transform: 'translate(' + v.x + 'px,' + v.y + 'px) scale(' + v.z + ')', cursor: v.z > 1 ? 'grab' : 'zoom-in', filter: brillo ? 'brightness(' + brillo + ')' : undefined }} />
      </div>
      <div style={{ color: '#9DB3AC', fontSize: 13.5, textAlign: 'center', padding: '8px 16px calc(14px + var(--safe-bottom))', flexShrink: 0 }}>Dos toques o dos dedos para acercar</div>
    </div>,
    document.body
  );
}

// brillo: los ejercicios son oscuros y se ven con un poco más de luz, también en grande
export function Foto({ src, titulo, brillo, style, alt, lazy }) {
  const [abierta, setAbierta] = useState(false);
  if (!src) return null;
  return (
    <>
      <img src={src} alt={alt || ''} role="button" tabIndex={0} aria-label={titulo ? 'Ver foto de ' + titulo : 'Ver foto en grande'} loading={lazy ? 'lazy' : undefined}
        onClick={(e) => { e.stopPropagation(); setAbierta(true); }}
        onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); setAbierta(true); } }}
        style={{ objectFit: 'cover', cursor: 'zoom-in', filter: brillo ? 'brightness(' + brillo + ')' : undefined, ...style }} />
      {abierta && <VisorFoto src={src} titulo={titulo} brillo={brillo} onClose={() => setAbierta(false)} />}
    </>
  );
}

// Lupa para las tarjetas en las que tocar la foto ya sirve para elegir o abrir. Es un span porque puede ir dentro de un botón.
export function LupaFoto({ src, titulo, brillo, style }) {
  const [abierta, setAbierta] = useState(false);
  if (!src) return null;
  const abrir = (e) => { e.preventDefault(); e.stopPropagation(); setAbierta(true); };
  return (
    <>
      <span role="button" tabIndex={0} aria-label={'Ampliar foto de ' + titulo} onClick={abrir} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') abrir(e); }}
        style={{ position: 'absolute', width: 40, height: 40, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(11,22,21,0.62)', color: '#F4F8F6', cursor: 'zoom-in', ...style }}>
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" /></svg>
      </span>
      {abierta && <VisorFoto src={src} titulo={titulo} brillo={brillo} onClose={() => setAbierta(false)} />}
    </>
  );
}
