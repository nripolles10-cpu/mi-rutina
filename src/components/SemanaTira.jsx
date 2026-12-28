import React, { useState } from 'react';
import { Modal, useGym } from './ui.jsx';
import { EjMini } from './EjMini.jsx';
import { Icono } from './Icono.jsx';
import { ListaEntrenos, NombreGim, SelectorGim } from './Gimnasios.jsx';
import { T } from '../data/theme.js';
import { DIAS_CORTOS } from '../utils/cardio.js';
import { idsDelDia, registroDe } from '../utils/auto.js';
import { fmt, fmtDateLong, fromYmd } from '../utils/format.js';
import { gimnasioDe } from '../utils/gimnasios.js';
import { nombreDe } from '../utils/nombres.js';
import { semanaDeEntrenos } from '../utils/panel.js';
import { indicePrincipal, pesoReps } from '../utils/progresion.js';

const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const QUE = { hecho: 'Entreno hecho', marcha: 'En marcha', no: 'No fuiste', toca: 'Te toca', libre: 'Descanso' };
const PINTA = {
  hecho: { background: '#5EE6A5', color: '#06201B' },
  marcha: { background: 'rgba(var(--ac-rgb),0.2)', color: 'var(--ac-claro)', boxShadow: 'inset 0 0 0 2px var(--ac)' },
  toca: { background: 'var(--caja2)', color: 'var(--ac-claro)' },
  no: { background: 'var(--caja2)', color: 'var(--dim)' },
  libre: { background: 'transparent', color: 'var(--dim)' },
};

/* La semana de un vistazo: qué has hecho y qué te queda. Tocando un día se ve su entreno y se corrige */
export function SemanaTira() {
  const { state } = useGym();
  const [dia, setDia] = useState(null);
  if (!(state.days || []).some((d) => d.semana)) return null;
  const semana = semanaDeEntrenos(state, new Date());
  return (
    <>
      <div className="card" data-testid="semana-tira" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 2, padding: '12px 8px', marginBottom: 12 }}>
        {semana.map((x) => (
          <button key={x.fecha} type="button" data-testid={'tira-' + x.fecha} onClick={() => setDia(x.fecha)} aria-label={mayus(fmtDateLong(fromYmd(x.fecha).toISOString())) + ': ' + (x.day && x.estado !== 'libre' ? x.day.label + ', ' : '') + QUE[x.estado].toLowerCase()}
            style={{ background: 'none', border: 0, padding: '2px 0', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, minWidth: 0 }}>
            <span style={{ fontSize: 13, fontWeight: 700, color: x.esHoy ? '#FFFFFF' : 'var(--dim)' }}>{x.esHoy ? 'Hoy' : DIAS_CORTOS[x.i]}</span>
            <span style={{ width: 38, height: 38, borderRadius: 13, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', ...PINTA[x.estado], ...(x.esHoy && x.estado === 'toca' ? { boxShadow: 'inset 0 0 0 2px var(--ac)' } : {}) }}>
              {x.estado === 'hecho' ? <Icono n="check" size={20} grosor={2.8} /> : x.estado === 'no' ? <Icono n="cerrar" size={15} grosor={2.4} /> : x.estado === 'libre' ? <span style={{ width: 6, height: 6, borderRadius: 9, background: 'currentColor' }} /> : <Icono n="pesa" size={20} grosor={2.1} />}
            </span>
          </button>
        ))}
      </div>
      {dia && <DiaDeLaSemana x={semana.find((s) => s.fecha === dia) || semana[0]} onClose={() => setDia(null)} />}
    </>
  );
}

function DiaDeLaSemana({ x, onClose }) {
  const { state, heEntrenado, hiceOtro, elegirEntreno, entrenarEn, noHeIdo, setActiveDay, setDentroDia, setActiveTab, commit } = useGym();
  const [eligiendo, setEligiendo] = useState(false);
  const { day, estado, fecha } = x;
  const futuro = !x.esHoy && !x.pasado;
  const hecho = estado === 'hecho' || estado === 'marcha';
  const ids = day ? idsDelDia(day, state.exercises) : [];
  const abrir = () => { setActiveDay(day.id); commit((p) => ({ ...p, meta: { ...p.meta, entrenoSec: 'rutina' } })); setDentroDia(true); setActiveTab('rutina'); };
  // Si aún no ha llegado, es el plan de ese día; si ya pasó (o es hoy), lo que hiciste
  const elegir = (id, gym) => {
    if (futuro) { elegirEntreno(fecha, { ...(gym ? { gym } : {}), dia: id }); setEligiendo(false); return; }
    if (hecho) hiceOtro(fecha, id); else heEntrenado(fecha, id);
    onClose();
  };
  return (
    <Modal title={mayus(fmtDateLong(fromYmd(fecha).toISOString()))} onClose={onClose}>
      <div data-testid="dia-semana">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          <span style={{ width: 46, height: 46, borderRadius: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, ...PINTA[estado], ...(estado === 'libre' ? { background: 'var(--caja)' } : {}) }}><Icono n={estado === 'hecho' ? 'check' : estado === 'no' ? 'cerrar' : estado === 'libre' ? 'luna' : 'pesa'} size={22} grosor={2.2} /></span>
          <span>
            <span style={{ display: 'block', color: T.muted, fontSize: 14, fontWeight: 650 }}>{estado === 'no' && !x.dijoNo ? 'Sin apuntar' : QUE[estado]}</span>
            {day && estado !== 'libre' && <span style={{ display: 'block', color: T.text, fontSize: 19, fontWeight: 750, lineHeight: 1.2 }}>{day.label}</span>}
            {day && estado !== 'libre' && <NombreGim dia={day} style={{ color: T.muted, marginTop: 4 }} />}
          </span>
        </div>
        {!hecho && !x.pasado && !eligiendo && <SelectorGim valor={gimnasioDe(state, fecha)} onChange={(g) => (x.esHoy ? entrenarEn(g) : elegirEntreno(fecha, { gym: g }))} testid="dia-gimnasios" style={{ marginBottom: 14 }} />}
        {day && estado !== 'libre' && !eligiendo && (
          <div className="card" style={{ padding: '4px 14px', marginBottom: 14 }}>
            {ids.map((id, i) => {
              const ex = state.exercises[id];
              const reg = hecho ? registroDe(ex, fecha) : null;
              const sets = reg ? reg.sets : ex.currentSets;
              const s = pesoReps(sets[indicePrincipal(sets)]);
              return (
                <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '9px 0', borderTop: i ? '1px solid var(--line)' : 0, opacity: hecho && !reg ? 0.5 : 1 }}>
                  <EjMini id={id} size={44} />
                  <span style={{ flex: 1, minWidth: 0, color: T.text, fontWeight: 650, fontSize: 15, lineHeight: 1.25 }}>{nombreDe(state, id)}</span>
                  <span className="num" style={{ color: T.muted, fontSize: 14, whiteSpace: 'nowrap' }}>{hecho && !reg ? 'sin guardar' : (s.peso !== null ? fmt(s.peso, 2) + ' kg' : '') + (s.reps !== null ? ' × ' + s.reps : '')}</span>
                </div>
              );
            })}
          </div>
        )}
        {eligiendo ? (
          <>
            <div style={{ color: T.muted, fontSize: 14.5, marginBottom: 10 }}>{futuro ? '¿Qué harás ese día?' : '¿Qué entrenaste ese día?'}</div>
            <ListaEntrenos actual={day ? day.id : null} onElegir={elegir} />
          </>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {!futuro && !hecho && day && <button type="button" onClick={() => elegir(day.id)} className="btn btn-primary">Sí fui: apúntalo con mis pesos</button>}
            {!futuro && !hecho && <button type="button" onClick={() => setEligiendo(true)} className={'btn ' + (day ? 'btn-ghost' : 'btn-primary')}>{day ? 'Hice otro entreno' : 'Ese día sí entrené'}</button>}
            {estado === 'hecho' && state.days.length > 1 && <button type="button" onClick={() => setEligiendo(true)} className="btn btn-ghost">Hice otro entreno</button>}
            {futuro && state.days.length > 0 && <button type="button" onClick={() => setEligiendo(true)} className="btn btn-ghost">{day ? 'Cambiar el entreno de ese día' : 'Ese día también entreno'}</button>}
            {day && <button type="button" onClick={abrir} className="btn btn-ghost">Ver los ejercicios de {day.label}</button>}
            {!futuro && !x.dijoNo && (hecho || day) && <button type="button" onClick={() => { noHeIdo(fecha); onClose(); }} className="btn btn-danger">Ese día no fui</button>}
          </div>
        )}
      </div>
    </Modal>
  );
}
