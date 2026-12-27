import React, { useState } from 'react';
import { Chip, Modal, useGym } from '../components/ui.jsx';
import { Icono } from '../components/Icono.jsx';
import { FotoReceta, useImagenReceta } from '../components/Herramientas.jsx';
import { LupaFoto } from '../components/Foto.jsx';
import { TIPO_RECETA } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { recTotals } from '../utils/comida.js';
import { fmt, stripAcc } from '../utils/format.js';

function LupaReceta({ r }) { return <LupaFoto src={useImagenReceta(r.id)} titulo={r.nombre} style={{ top: 6, left: 6 }} />; }

/* Marcar de golpe los platos que quieres cocinar: sus ingredientes van a la compra */
export function ElegirRecetasModal({ onClose }) {
  const { state, commit } = useGym();
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState('todos');
  const elegidas = state.comida.cocinar || [];
  const favs = state.comida.favoritos || [];
  const lista = state.comida.recetas.filter((r) => (tipo === 'todos' || (tipo === 'fav' ? favs.includes(r.id) : r.tipo === tipo)) && stripAcc(r.nombre).toLowerCase().includes(stripAcc(q).toLowerCase()));
  const alternar = (id) => commit((prev) => {
    const c = prev.comida.cocinar || [];
    return { ...prev, comida: { ...prev.comida, cocinar: c.some((x) => x.recetaId === id) ? c.filter((x) => x.recetaId !== id) : c.concat([{ recetaId: id, raciones: 1 }]) } };
  });
  return (
    <Modal title="¿Qué quieres cocinar?" onClose={onClose}>
      <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar receta…" className="inp" style={{ marginBottom: 10 }} />
      <div className="carril" style={{ gap: 6, marginBottom: 12 }}>
        <Chip active={tipo === 'todos'} onClick={() => setTipo('todos')}>Todas</Chip>
        {favs.length > 0 && <Chip active={tipo === 'fav'} accent="#F5B54A" onClick={() => setTipo('fav')}>⭐ Favoritas</Chip>}
        {TIPO_RECETA.map((t) => <Chip key={t[0]} active={tipo === t[0]} onClick={() => setTipo(t[0])}>{t[1]}</Chip>)}
      </div>
      {!lista.length && <div style={{ color: T.muted, fontSize: 14.5, textAlign: 'center', padding: 20 }}>No hay recetas con ese filtro.</div>}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, paddingBottom: 76 }}>
        {lista.map((r) => {
          const on = elegidas.some((x) => x.recetaId === r.id);
          return (
            <button key={r.id} type="button" aria-pressed={on} onClick={() => alternar(r.id)} className="tocable" style={{ background: 'var(--caja)', borderRadius: 20, overflow: 'hidden', padding: 0, boxShadow: on ? '0 0 0 2.5px var(--ac)' : 'none', display: 'flex', flexDirection: 'column' }}>
              <span style={{ position: 'relative', display: 'block' }}>
                <FotoReceta receta={r} ancha />
                <LupaReceta r={r} />
                {on && <span style={{ position: 'absolute', top: 8, right: 8, width: 30, height: 30, borderRadius: 999, background: 'var(--ac)', color: '#06201B', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icono n="check" size={18} grosor={2.8} /></span>}
              </span>
              <span style={{ display: 'block', padding: '10px 12px 13px' }}>
                <span style={{ display: 'block', fontWeight: 650, fontSize: 14.5, lineHeight: 1.25, color: T.text }}>{r.nombre}</span>
                <span className="num" style={{ display: 'block', color: T.muted, fontSize: 13.5, marginTop: 4 }}>{fmt(recTotals(r, 1).kcal, 0)} kcal</span>
              </span>
            </button>
          );
        })}
      </div>
      <button onClick={onClose} className="btn btn-primary" style={{ position: 'fixed', left: 16, right: 16, bottom: 'calc(16px + var(--safe-bottom))', maxWidth: 428, margin: '0 auto', minHeight: 52, boxShadow: '0 10px 30px rgba(0,0,0,0.5)' }}>{elegidas.length ? 'Listo, ' + elegidas.length + (elegidas.length === 1 ? ' plato' : ' platos') : 'Listo'}</button>
    </Modal>
  );
}
