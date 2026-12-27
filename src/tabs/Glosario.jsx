import React, { useMemo, useState } from 'react';
import { Banner, Modal, useGym } from '../components/ui.jsx';
import { Icono } from '../components/Icono.jsx';
import { T } from '../data/theme.js';
import { IMG_PORTADAS, objeto } from '../data/imagenes.js';
import { fmt, stripAcc } from '../utils/format.js';
import { paresDe, seriesPorTipo } from '../utils/panel.js';
import { weeklySets } from '../utils/training.js';

/* =========================================================================
   GLOSARIO: cada palabra con su imagen, un esquema y dónde sale en tu rutina
   ========================================================================= */

export const GLOSARIO = [
  { id: 'top', grupo: 'Tipos de serie', img: 'g_top', titulo: 'Top set', corto: 'Tu serie más pesada', texto: 'La serie más pesada del ejercicio, normalmente la primera tras calentar. Es la que marca tu récord y tu progreso.' },
  { id: 'backoff', grupo: 'Tipos de serie', img: 'g_backoff', titulo: 'Back-off', corto: 'Bajas algo de peso y sigues', texto: 'Series después del top set con algo menos de peso (un 10–20 % menos) para sumar volumen con buena técnica.' },
  { id: 'rp', grupo: 'Tipos de serie', img: 'g_rp', titulo: 'Rest-pause', corto: 'Mini descansos en una serie', texto: 'Haces una serie casi al fallo, descansas 10–20 segundos y sacas unas pocas repeticiones más (las "tandas") con el mismo peso.' },
  { id: 'drop', grupo: 'Tipos de serie', img: 'g_drop', titulo: 'Dropset', corto: 'Bajas el peso sin descansar', texto: 'Al llegar al fallo bajas el peso (un 20–30 %) sin descansar y sigues. Cada bajada es un "descenso".' },
  { id: 'warm', grupo: 'Tipos de serie', img: 'g_warm', titulo: 'Calentamiento', corto: 'Ligero, antes de empezar', texto: 'Series ligeras antes del trabajo de verdad. No cuentan como series efectivas ni para el volumen.' },
  { id: 'aprox', grupo: 'Tipos de serie', img: 'g_aprox', titulo: 'Aproximación', corto: 'Subes hasta tu peso del día', texto: 'Una o dos series cortas subiendo el peso poco a poco hasta el del top set, sin cansarte. No cuentan como series efectivas.' },
  { id: 'fallo', grupo: 'Intensidad', img: 'g_fallo', titulo: 'Fallo técnico', corto: 'No sale otra bien hecha', texto: 'El punto en el que ya no puedes hacer otra repetición con buena técnica, aunque "a lo bruto" saldría alguna más.' },
  { id: 'rir', grupo: 'Intensidad', img: 'g_rir', titulo: 'RIR', corto: 'Las que te guardas', texto: 'Repeticiones en reserva: cuántas te quedarían antes del fallo. RIR 2 = podrías hacer 2 más.' },
  { id: 'unrm', grupo: 'Intensidad', img: 'mas_1rm', titulo: '1RM', corto: 'Tu máximo a una repetición', texto: 'El peso máximo que podrías levantar una sola vez. La app lo estima con tus series, sin tener que probarlo.' },
  { id: 'sobrecarga', grupo: 'Progresar', img: 'g_sobrecarga', titulo: 'Sobrecarga progresiva', corto: 'Cada vez un poco más', texto: 'Ir subiendo poco a poco el peso, las repeticiones o las series para que el músculo siga mejorando.' },
  { id: 'doble', grupo: 'Progresar', img: 'g_doble', titulo: 'Doble progresión', corto: 'Primero reps, luego peso', texto: 'Con un peso fijo subes repeticiones hasta el máximo del rango (por ejemplo, 10); entonces subes el peso y vuelves al mínimo (6).' },
  { id: 'efectivas', grupo: 'Planificar', img: 'g_efectivas', titulo: 'Series efectivas', corto: 'Las que cuentan', texto: 'Las series que cuentan para el músculo: el calentamiento y la aproximación no cuentan; el resto cuenta una cada una.' },
  { id: 'volumen', grupo: 'Planificar', img: 'g_volumen', titulo: 'Volumen', corto: 'Todos los kilos que mueves', texto: 'Kilos totales levantados: peso × repeticiones de todas las series (sin calentamientos).' },
  { id: 'descarga', grupo: 'Planificar', img: 'g_descarga', titulo: 'Semana de descarga', corto: 'Una semana suave', texto: 'Una semana más suave (menos peso o menos series) cada 4–8 semanas para recuperarte y seguir progresando.' },
  { id: 'alternos', grupo: 'Planificar', img: 'g_alternos', titulo: 'Alternos', corto: 'Dos que se turnan', texto: 'Dos ejercicios que se turnan semana a semana en el mismo hueco de la rutina.' },
];
const GRUPOS = ['Tipos de serie', 'Intensidad', 'Progresar', 'Planificar'];

/* ---------- Esquemas: barras (alto, color, texto de debajo) o puntos (repeticiones) ---------- */
const AC = 'var(--ac)', GRIS = '#47615B', AMBAR = '#F5B54A', ROJO = '#FF8A7A', VERDE = '#5EE6A5';
const BARRAS = {
  top: { b: [[30, GRIS, '40 kg'], [55, GRIS, '60 kg'], [100, AC, '80 kg'], [84, GRIS, '70 kg'], [84, GRIS, '70 kg']], pie: 'La más alta es el top set' },
  backoff: { b: [[100, GRIS, '80 kg'], [84, AC, '68 kg'], [84, AC, '68 kg']], pie: 'Las dos de después, un 15 % más ligeras' },
  rp: { b: [[100, AC, '9 reps'], [6, 'transparent', '15 s'], [45, AC, '4'], [6, 'transparent', '15 s'], [34, AC, '3']], pie: 'El mismo peso, con pausas muy cortas' },
  drop: { b: [[100, AC, '35 kg'], [74, AC, '26 kg'], [52, AC, '18 kg']], pie: 'Todo seguido, sin descansar', junto: true },
  warm: { b: [[24, AMBAR, '12 reps'], [42, AMBAR, '8 reps'], [100, GRIS, 'Trabajo']], pie: 'Las ligeras del principio' },
  aprox: { b: [[52, AMBAR, '50 %'], [70, AMBAR, '70 %'], [86, AMBAR, '85 %'], [100, GRIS, 'Top set']], pie: 'Subiendo hasta tu peso del día' },
  unrm: { b: [[62, GRIS, '12 reps'], [76, GRIS, '8 reps'], [87, GRIS, '4 reps'], [100, AC, '1 rep']], pie: 'Cuantas menos repeticiones, más peso' },
  sobrecarga: { b: [[52, AC, 'Sem. 1'], [62, AC, 'Sem. 2'], [72, AC, 'Sem. 3'], [84, AC, 'Sem. 4'], [100, AC, 'Sem. 5']], pie: 'Un poco más cada semana' },
  doble: { b: [[52, GRIS, '6'], [68, GRIS, '8'], [86, GRIS, '10'], [58, AC, '6'], [76, AC, '8'], [100, AC, '10']], pie: 'Llegas a 10, subes el peso y vuelves a 6' },
  efectivas: { b: [[28, GRIS, 'Cal.'], [54, GRIS, 'Aprox.'], [100, VERDE, '1'], [86, VERDE, '2'], [86, VERDE, '3']], pie: 'Aquí hay 3 series efectivas' },
  descarga: { b: [[70, GRIS, 'Sem. 1'], [80, GRIS, 'Sem. 2'], [90, GRIS, 'Sem. 3'], [100, GRIS, 'Sem. 4'], [48, VERDE, 'Suave']], pie: 'Cargas unas semanas y una aflojas' },
  alternos: { b: [[90, AC, 'Sem. 1'], [90, AMBAR, 'Sem. 2'], [90, AC, 'Sem. 3'], [90, AMBAR, 'Sem. 4']], pie: 'Un color es cada ejercicio' },
  volumen: { b: [[100, AC, '80 × 8'], [84, AC, '70 × 10'], [84, AC, '70 × 10']], pie: '640 + 700 + 700 = 2.040 kg' },
};
const PUNTOS = {
  fallo: { p: ['s', 's', 's', 's', 's', 's', 's', 's', 'x'], pie: 'La última ya no sale bien: ahí está el fallo' },
  rir: { p: ['s', 's', 's', 's', 's', 's', 's', 's', 'o', 'o'], pie: 'Haces 8 y te guardas 2: RIR 2' },
};

export function Esquema({ id }) {
  const d = BARRAS[id], q = PUNTOS[id];
  if (!d && !q) return null;
  return (
    <div className="card" style={{ background: 'var(--caja)', padding: '18px 14px 14px', marginBottom: 12 }} aria-hidden="true">
      {d && (
        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: d.junto ? 3 : 10, height: 130 }}>
          {d.b.map((x, i) => (
            <div key={i} style={{ flex: 1, maxWidth: 58, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', textAlign: 'center' }}>
              <div style={{ height: (x[0] * 1.02) + 'px', borderRadius: 9, background: x[1] }} />
              <div className="font-body num" style={{ color: T.muted, fontSize: 13, fontWeight: 650, marginTop: 7, whiteSpace: 'nowrap' }}>{x[2]}</div>
            </div>
          ))}
        </div>
      )}
      {q && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: 7, padding: '18px 0' }}>
          {q.p.map((x, i) => <span key={i} style={{ width: 23, height: 23, borderRadius: 999, boxSizing: 'border-box', background: x === 's' ? AC : x === 'x' ? ROJO : 'transparent', border: x === 'o' ? '2px dashed ' + VERDE : 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: '#06201B' }}>{x === 'x' ? <Icono n="cerrar" size={13} grosor={3} /> : null}</span>)}
        </div>
      )}
      <div className="font-body" style={{ color: T.muted, fontSize: 13.5, textAlign: 'center', marginTop: 12 }}>{(d || q).pie}</div>
    </div>
  );
}

const n1 = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);
// Dónde sale en tu propia rutina
function enTuRutina(id, state) {
  if (['top', 'backoff', 'rp', 'drop', 'warm', 'aprox'].includes(id)) {
    const x = seriesPorTipo(state)[id];
    return x && x.n ? 'En tu rutina: ' + n1(x.n, 'serie', 'series') + ' a la semana, como en ' + x.ejemplo + '.' : 'Ahora mismo no usas ninguna en tu rutina.';
  }
  if (id === 'efectivas') { const t = Object.values(weeklySets(state)).reduce((a, b) => a + b, 0); return t ? 'Tu rutina suma ' + fmt(t, 0) + ' series efectivas a la semana.' : null; }
  if (id === 'alternos') { const n = paresDe(state); return n ? 'Tienes ' + n1(n, 'pareja de alternos', 'parejas de alternos') + ' en tu rutina.' : 'Todavía no tienes ninguno. Se crean desde la ficha de un ejercicio.'; }
  return null;
}

function Palabra({ g, onClose, onOtra }) {
  const { state } = useGym();
  const tuyo = useMemo(() => enTuRutina(g.id, state), [g.id, state.days, state.exercises]);
  const i = GLOSARIO.indexOf(g);
  const otra = (d) => GLOSARIO[(i + d + GLOSARIO.length) % GLOSARIO.length];
  return (
    <Modal title={g.titulo} onClose={onClose}>
      <div data-testid="glosario-palabra">
        {objeto(g.img) && <img src={objeto(g.img)} alt="" style={{ width: '100%', aspectRatio: '16 / 10', objectFit: 'cover', borderRadius: 24, display: 'block', marginBottom: 14 }} />}
        <p className="font-body" style={{ color: T.text, fontSize: 16.5, lineHeight: 1.5, margin: '0 2px 16px' }}>{g.texto}</p>
        <Esquema id={g.id} />
        {tuyo && <div className="font-body" style={{ display: 'flex', gap: 10, alignItems: 'flex-start', background: 'rgba(var(--ac-rgb),0.14)', borderRadius: 18, padding: '13px 14px', color: T.text, fontSize: 14.5, lineHeight: 1.45, marginBottom: 12 }}><Icono n="pesa" size={20} style={{ color: 'var(--ac-claro)', marginTop: 1 }} /><span>{tuyo}</span></div>}
        <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
          <button onClick={() => onOtra(otra(-1))} className="font-body btn btn-ghost" style={{ flex: 1 }}>{otra(-1).titulo}</button>
          <button onClick={() => onOtra(otra(1))} className="font-body btn btn-ghost" style={{ flex: 1 }}>{otra(1).titulo}</button>
        </div>
      </div>
    </Modal>
  );
}

export function GlosarioTab() {
  const [ver, setVer] = useState(null);
  const [q, setQ] = useState('');
  const limpio = (t) => stripAcc(t).toLowerCase();
  const lista = GLOSARIO.filter((g) => !q.trim() || limpio(g.titulo + ' ' + g.corto + ' ' + g.texto).includes(limpio(q.trim())));
  return (
    <div data-testid="pantalla-glosario">
      <Banner src={IMG_PORTADAS.glosario} alto={132}>
        <div style={{ color: '#FFFFFF', fontWeight: 750, fontSize: 21, lineHeight: 1.2, maxWidth: 230, letterSpacing: '-0.015em' }}>Las palabras del gimnasio, en fácil</div>
      </Banner>
      <div style={{ position: 'relative' }}>
        <Icono n="buscar" size={19} style={{ position: 'absolute', left: 14, top: 14, color: T.muted }} />
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar una palabra" aria-label="Buscar una palabra" className="font-body inp" style={{ paddingLeft: 42, height: 48, background: 'var(--caja)' }} />
      </div>
      {GRUPOS.map((grupo) => {
        const gs = lista.filter((g) => g.grupo === grupo);
        if (!gs.length) return null;
        return (
          <div key={grupo}>
            <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--muted)', margin: '18px 0 9px' }}>{grupo}</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              {gs.map((g, i) => {
                const ancha = i === gs.length - 1 && i % 2 === 0; // la que se queda sola ocupa la fila entera
                return (
                <button key={g.id} type="button" onClick={() => setVer(g)} className="tocable font-body" style={{ background: 'var(--caja)', borderRadius: 22, padding: 0, overflow: 'hidden', display: 'flex', flexDirection: ancha ? 'row' : 'column', alignItems: ancha ? 'center' : 'stretch', justifyContent: 'flex-start', ...(ancha ? { gridColumn: '1 / -1' } : {}) }}>
                  {objeto(g.img) && <img src={objeto(g.img)} alt="" loading="lazy" style={{ width: ancha ? '44%' : '100%', height: 128, objectFit: 'cover', display: 'block', flexShrink: 0 }} />}
                  <span style={{ display: 'block', padding: '10px 13px 13px' }}>
                    <span style={{ display: 'block', fontWeight: 750, fontSize: 15.5, color: T.text, lineHeight: 1.2 }}>{g.titulo}</span>
                    <span style={{ display: 'block', color: T.muted, fontSize: 13.5, marginTop: 3, lineHeight: 1.3 }}>{g.corto}</span>
                  </span>
                </button>
                );
              })}
            </div>
          </div>
        );
      })}
      {!lista.length && <div className="font-body" style={{ color: T.muted, fontSize: 14.5, textAlign: 'center', padding: '28px 0' }}>No está esa palabra.</div>}
      {ver && <Palabra g={ver} onClose={() => setVer(null)} onOtra={setVer} />}
    </div>
  );
}
