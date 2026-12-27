import React, { useState } from 'react';
import { Chip, Label, Modal, Stepper, useGym } from './ui.jsx';
import { Foto } from './Foto.jsx';
import { useImagenReceta } from './Herramientas.jsx';
import { DIAS_SEMANA, MOMENTOS } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { platosFijos, ponerFijo, textoDias } from '../utils/menu.js';

const RAPIDOS = [['Todos los días', [0, 1, 2, 3, 4, 5, 6]], ['De lunes a viernes', [0, 1, 2, 3, 4]], ['Fin de semana', [5, 6]]];

/* Plato fijo: «este desayuno, siempre», en los días que se elijan */
export function FijarModal({ receta, momento: inicial, raciones, dia, onClose }) {
  const { state, commitDeshacible } = useGym();
  const img = useImagenReceta(receta.id);
  const plan = state.comida.plan;
  const fijoEn = (m) => platosFijos(plan).find((x) => x.momento === m && x.recetaId === receta.id);
  const [momento, setMomento] = useState(inicial || receta.tipo);
  const [ini] = useState(() => fijoEn(inicial || receta.tipo));
  const [dias, setDias] = useState(ini ? ini.dias : dia !== undefined ? [dia] : RAPIDOS[0][1]);
  const [rac, setRac] = useState((ini && ini.raciones) || raciones || 1);
  const ya = fijoEn(momento);
  const cambiarMomento = (m) => { setMomento(m); const f = fijoEn(m); if (f) { setDias(f.dias); setRac(f.raciones); } };
  const alternar = (d) => setDias(dias.includes(d) ? dias.filter((x) => x !== d) : dias.concat([d]).sort());
  const guardar = (lista, msg) => {
    commitDeshacible((prev) => ({ ...prev, comida: { ...prev.comida, plan: ponerFijo(prev.comida.plan, momento, receta.id, rac, lista) } }), msg);
    onClose();
  };
  return (
    <Modal title="Plato fijo" onClose={onClose}>
      {img && <Foto src={img} titulo={receta.nombre} style={{ width: '100%', height: 190, borderRadius: 20, display: 'block', marginBottom: 14 }} />}
      <div style={{ color: T.text, fontWeight: 750, fontSize: 20, lineHeight: 1.2, letterSpacing: '-0.01em' }}>{receta.nombre}</div>
      <div style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.45, margin: '6px 0 18px' }}>Estará siempre en tu menú y en tu compra, aunque cambies el resto de la semana.</div>
      <Label>Para</Label>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>{MOMENTOS.map((m) => <Chip key={m[0]} active={momento === m[0]} onClick={() => cambiarMomento(m[0])}>{m[1]}</Chip>)}</div>
      <Label>Qué días</Label>
      <div role="group" aria-label="Días" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 8 }}>
        {DIAS_SEMANA.map((n, d) => {
          const on = dias.includes(d);
          return <button key={n} type="button" aria-pressed={on} aria-label={n} onClick={() => alternar(d)} style={{ border: 0, minHeight: 48, borderRadius: 15, cursor: 'pointer', fontWeight: 700, fontSize: 16, background: on ? 'var(--ac)' : 'var(--caja)', color: on ? '#06201B' : T.text }}>{'LMXJVSD'[d]}</button>;
        })}
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 18 }}>{RAPIDOS.map(([t, l]) => <Chip key={t} active={l.join() === dias.join()} onClick={() => setDias(l)} style={{ padding: '7px 11px', fontSize: 13 }}>{t}</Chip>)}</div>
      <Label>Raciones</Label>
      <Stepper value={rac} onChange={setRac} min={0.5} max={10} step={0.5} />
      <button disabled={!dias.length} onClick={() => guardar(dias, 'Fijado: ' + textoDias(dias).toLowerCase() + ' ✓')} className="btn btn-primary" style={{ width: '100%', minHeight: 52, marginTop: 22 }}>{ya ? 'Guardar' : 'Dejarlo fijo'}</button>
      {ya && <button onClick={() => guardar([], 'Ya no es fijo. Sigue en el menú de esta semana')} className="btn btn-ghost" style={{ width: '100%', marginTop: 8 }}>Dejar de tenerlo fijo</button>}
    </Modal>
  );
}
