import React from 'react';
import { useGym } from '../components/ui.jsx';
import { Icono } from '../components/Icono.jsx';
import { T } from '../data/theme.js';

/* MÁS: todo lo que no es del día a día, a un toque */
export function MasTab() {
  const { state, commit, setActiveTab, abrirAjustes, abrirDescanso, setDentroDia, setAncla } = useGym();
  const entreno = (sec) => { commit((p) => ({ ...p, meta: { ...p.meta, entrenoSec: sec } })); setDentroDia(false); setActiveTab('rutina'); };
  const recurso = (id) => { setAncla(id); setActiveTab('extras'); };
  const nSup = (state.extras.suplementos || []).length;
  const debiles = Object.values(state.diana.estados || {}).filter((x) => x === 'debil').length;
  const fichas = [
    ['Diana', debiles ? debiles + (debiles === 1 ? ' punto débil' : ' puntos débiles') : 'Puntos fuertes y débiles', 'diana', '#FF8A7A', () => setActiveTab('fisico')],
    ['Suplementos', nSup ? nSup + ' en tu lista' : 'Qué tomas y cuánto', 'pastilla', '#A78BFA', () => recurso('suplementos')],
    ['1RM', 'Tu máximo estimado', 'calcular', '#F5B54A', () => recurso('calculadoras')],
    ['Discos', 'Qué poner en la barra', 'discos', '#4CC2FF', () => recurso('discos')],
    ['Cardio', 'Sesiones y días', 'correr', '#FB923C', () => entreno('cardio')],
    ['Movilidad', 'Vídeo y días', 'estirar', '#C084FC', () => entreno('movilidad')],
    ['Descanso', 'Temporizador', 'reloj', '#5EE6A5', abrirDescanso],
    ['Glosario', 'Qué es cada técnica', 'libro', '#FDE68A', () => recurso('glosario')],
  ];
  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        {fichas.map(([t, sub, ic, col, fn]) => (
          <button key={t} onClick={fn} className="tocable" style={{ background: 'var(--caja)', borderRadius: 22, padding: 16, minHeight: 124, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 12 }}>
            <span style={{ width: 44, height: 44, borderRadius: 15, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: col + '24', color: col }}><Icono n={ic} /></span>
            <span><span style={{ display: 'block', fontWeight: 700, fontSize: 16, color: T.text }}>{t}</span><span style={{ display: 'block', color: T.muted, fontSize: 13.5, marginTop: 2 }}>{sub}</span></span>
          </button>
        ))}
      </div>
      <button onClick={abrirAjustes} className="tocable" style={{ background: 'var(--caja)', borderRadius: 22, padding: 16, marginTop: 10, display: 'flex', alignItems: 'center', gap: 14, boxSizing: 'border-box' }}>
        <span style={{ width: 44, height: 44, borderRadius: 15, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--caja2)', color: T.text }}><Icono n="ajustes" /></span>
        <span style={{ flex: 1 }}><span style={{ display: 'block', fontWeight: 700, fontSize: 16, color: T.text }}>Ajustes y copias</span><span style={{ display: 'block', color: T.muted, fontSize: 13.5, marginTop: 2 }}>Tus datos, registro automático, avisos, color, compartir</span></span>
        <Icono n="chevron" size={18} />
      </button>
    </div>
  );
}
