import React, { useMemo, useState } from 'react';
import { Ayuda, Banner, Card, Chispa, LabeledNum, useGym } from '../components/ui.jsx';
import { EjMini } from '../components/EjMini.jsx';
import { HistorialEjercicioModal } from '../components/HistorialEjercicio.jsx';
import { Icono } from '../components/Icono.jsx';
import { T } from '../data/theme.js';
import { TABLA_1RM } from '../data/catalog.js';
import { IMG_PORTADAS } from '../data/imagenes.js';
import { fmt } from '../utils/format.js';
import { nombreDe } from '../utils/nombres.js';
import { gimDeEjercicio } from '../utils/gimnasios.js';
import { maximosDe } from '../utils/panel.js';
import { calc1RM } from '../utils/training.js';

/* =========================================================================
   1RM: tus máximos (salen solos de tus registros) y la calculadora
   ========================================================================= */

// Para qué sirve cada tramo de peso
const ZONA = (pct) => (pct >= 85 ? ['Fuerza', '#FF8A7A'] : pct >= 65 ? ['Músculo', '#F5B54A'] : ['Resistencia', '#5EE6A5']);

export function TablaPct({ media }) {
  return (
    <div>
      {TABLA_1RM.map(([pct, reps]) => {
        const [zona, color] = ZONA(pct);
        const primera = TABLA_1RM.find((x) => ZONA(x[0])[0] === zona)[0] === pct;
        return (
          <div key={pct}>
            {primera && <div className="font-body" style={{ color, fontWeight: 700, fontSize: 13.5, margin: '12px 0 4px' }}>{zona}</div>}
            <div className="font-body" style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '9px 12px', marginBottom: 4, borderRadius: 12, overflow: 'hidden', background: 'var(--caja2)' }}>
              <span aria-hidden="true" style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: pct + '%', background: color + '24' }} />
              <b className="num" style={{ position: 'relative', color: T.text, fontSize: 15, width: 52, flexShrink: 0 }}>{pct + ' %'}</b>
              <span className="num" style={{ position: 'relative', color: T.muted, fontSize: 14, flex: 1 }}>{(reps === 1 ? ' 1 repetición' : ' unas ' + reps + ' repeticiones')}</span>
              <b className="num" style={{ position: 'relative', color: '#FFFFFF', fontSize: 16, whiteSpace: 'nowrap' }}>{fmt((media * pct) / 100) + ' kg'}</b>
            </div>
          </div>
        );
      })}
    </div>
  );
}

const ESTADO = { sube: ['#5EE6A5', 'subir'], baja: ['#FF8A7A', 'bajar'], parado: ['#F5B54A', 'restar'], igual: ['var(--muted)', 'restar'] };
// «+4 %» con su flecha: cuánto ha cambiado tu máximo en las últimas semanas
export function Cambio({ t }) {
  const e = ESTADO[t.estado];
  if (!e) return <span className="num" style={{ color: T.dim, fontSize: 13.5 }}>{t.registros ? 'Primer registro' : 'Sin registros'}</span>;
  return (
    <span className="num" style={{ color: e[0], fontWeight: 700, fontSize: 13.5, display: 'inline-flex', alignItems: 'center', gap: 3, whiteSpace: 'nowrap' }}>
      <Icono n={e[1]} size={14} grosor={2.6} />{t.estado === 'parado' ? 'Parado' : Math.abs(t.pct) < 0.5 ? 'Igual' : (t.pct > 0 ? '+' : '−') + fmt(Math.abs(t.pct), 0) + ' %'}
    </span>
  );
}

function Maximo({ m, abierto, onAbrir, onHistorial }) {
  const { state } = useGym();
  return (
    <Card style={{ marginBottom: 8, padding: 10 }} testid={'maximo-' + m.id}>
      <button type="button" onClick={onAbrir} aria-expanded={abierto} className="tocable font-body" style={{ background: 'none', padding: 0, display: 'flex', alignItems: 'center', gap: 12 }}>
        <EjMini id={m.id} size={52} />
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', color: T.text, fontWeight: 700, fontSize: 15, lineHeight: 1.25 }}>{nombreDe(state, m.id)}</span>
          {gimDeEjercicio(state, m.id) && <span style={{ display: 'block', color: T.muted, fontSize: 13, marginTop: 1 }}>{gimDeEjercicio(state, m.id)}</span>}
          <span style={{ display: 'block', marginTop: 3 }}><Cambio t={m} /></span>
        </span>
        <Chispa valores={m.valores} ancho={56} alto={28} color={(ESTADO[m.estado] || ['var(--ac)'])[0]} />
        <span className="num" style={{ color: '#FFFFFF', fontWeight: 780, fontSize: 20, minWidth: 58, textAlign: 'right', letterSpacing: '-0.02em' }}>{fmt(m.mejor, 0)}<span style={{ fontSize: 13, color: T.muted, fontWeight: 650 }}> kg</span></span>
      </button>
      {abierto && (
        <div style={{ marginTop: 6 }}>
          <TablaPct media={m.mejor} />
          <button onClick={onHistorial} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 8 }}>Ver su historial y su gráfica</button>
        </div>
      )}
    </Card>
  );
}

const PRIMEROS = 6;
export function TusMaximos() {
  const { state } = useGym();
  const lista = useMemo(() => maximosDe(state), [state.exercises, state.days]);
  const [todos, setTodos] = useState(false);
  const [abierto, setAbierto] = useState(null);
  const [historial, setHistorial] = useState(null);
  const suben = lista.filter((x) => x.estado === 'sube').length;
  const ver = todos ? lista : lista.slice(0, PRIMEROS);
  return (
    <div>
      <Banner src={IMG_PORTADAS.unrm} alto={158}>
        {lista.length ? (
          <>
            <div style={{ color: '#DCE8E4', fontSize: 14.5, fontWeight: 650 }}>Tu máximo más alto</div>
            <div className="num" style={{ color: '#FFFFFF', fontWeight: 780, fontSize: 38, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{fmt(lista[0].mejor, 0)} kg</div>
            <div style={{ color: '#DCE8E4', fontSize: 14.5, marginTop: 3, lineHeight: 1.35 }}>{nombreDe(state, lista[0].id)}{suben ? '. ' + (suben === 1 ? '1 ejercicio subiendo' : suben + ' ejercicios subiendo') : ''}</div>
          </>
        ) : <div style={{ color: '#FFFFFF', fontWeight: 750, fontSize: 20, lineHeight: 1.25, maxWidth: 260 }}>Con tu primer entreno, aquí salen tus máximos solos</div>}
      </Banner>
      {ver.map((m) => <Maximo key={m.id} m={m} abierto={abierto === m.id} onAbrir={() => setAbierto(abierto === m.id ? null : m.id)} onHistorial={() => setHistorial(m.id)} />)}
      {lista.length > PRIMEROS && <button onClick={() => setTodos(!todos)} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 2 }}>{todos ? 'Ver menos' : 'Ver los ' + lista.length + ' ejercicios'}</button>}
      {historial && <HistorialEjercicioModal id={historial} onClose={() => setHistorial(null)} />}
    </div>
  );
}

export function OneRMCard() {
  const [peso, setPeso] = useState(null);
  const [reps, setReps] = useState(null);
  const r = calc1RM(peso, reps);
  return (
    <Card style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', gap: 10 }}>
        <LabeledNum label="Peso levantado" suffix="kg" value={peso} onChange={setPeso} />
        <LabeledNum label="Repeticiones (1–30)" value={reps} onChange={setReps} />
      </div>
      {r ? (
        <div style={{ marginTop: 12 }} data-testid="rm-resultado">
          <div style={{ textAlign: 'center', padding: '4px 0 6px' }}>
            <div className="font-body" style={{ color: T.muted, fontSize: 14 }}>Podrías levantar una vez unos</div>
            <div className="font-display" style={{ color: '#FFFFFF', fontSize: 44, fontWeight: 780, lineHeight: 1.1, letterSpacing: '-0.03em' }}>{fmt(r.media) + ' kg'}</div>
            <div className="font-body" style={{ color: T.muted, fontSize: 13.5 }}>{'Entre ' + fmt(r.min) + ' y ' + fmt(r.max) + ' kg según el método de cálculo'}</div>
          </div>
          <TablaPct media={r.media} />
        </div>
      ) : <div className="font-body" style={{ color: T.muted, fontSize: 14, marginTop: 12, lineHeight: 1.5 }}>Escribe una serie que hayas hecho, por ejemplo 100 kg y 6 repeticiones.</div>}
      <Ayuda titulo="Qué es el 1RM" style={{ marginTop: 6 }}>El 1RM es el peso máximo que podrías levantar una sola vez. Se estima a partir de una serie con menos repeticiones y es más fiable con 10 repeticiones o menos. Es la media de dos fórmulas conocidas (Epley y Brzycki).</Ayuda>
    </Card>
  );
}

export function UnRMTab() {
  return (
    <div data-testid="pantalla-unrm">
      <TusMaximos />
      <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--muted)', margin: '22px 0 9px' }}>Calcular con otra serie</div>
      <OneRMCard />
    </div>
  );
}
