import React, { useMemo, useState } from 'react';
import { LineChartSVG } from './LineChart.jsx';
import { Ayuda, Card, Chip, Label, MiniBtn, Modal, NumInput, SupRow, useGym } from './ui.jsx';
import { CATS, catInfo } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { fmt, fmtDateLong, fmtDateShort, ymd } from '../utils/format.js';
import { nombreDe } from '../utils/nombres.js';
import { describeSet, serieUno } from '../utils/training.js';
import { historialEjercicio } from '../utils/entreno.js';
import { aplicarSugerencia, sugerenciaProgresion } from '../utils/progresion.js';
import { registroDe } from '../utils/auto.js';
import { EjMini } from './EjMini.jsx';
import { Icono } from './Icono.jsx';

/* Sugerencia de progresión: SOLO es una sugerencia. Si propone un peso, se aplica únicamente si tocas el botón. */
export function SugerenciaProgresion({ id }) {
  const { state, updateExercise, showToast } = useGym();
  const ex = state.exercises[id];
  if (!ex) return null;
  const s = sugerenciaProgresion(ex);
  const hoyK = ymd(new Date());
  const hecho = !!registroDe(ex, hoyK); // con el de hoy ya apuntado, el cambio es para la próxima vez
  const color = s.tipo === 'subir' ? '#5EE6A5' : s.tipo === 'bajar' ? '#F5B54A' : 'var(--ac-claro)';
  const aplicar = () => {
    updateExercise(id, { currentSets: aplicarSugerencia(ex, s) });
    showToast(ex.name + ' a ' + fmt(s.peso, 2) + ' kg ✓');
  };
  return (
    <div data-testid={'sugerencia-' + id} className="font-body" style={{ marginTop: 14, padding: '13px 14px', borderRadius: 16, background: 'var(--caja2)' }}>
      <div style={{ display: 'flex', gap: 10 }}>
        <span style={{ color, display: 'inline-flex', marginTop: 1, flexShrink: 0 }}><Icono n={s.tipo === 'subir' || s.tipo === 'bajar' ? 'subir' : 'diana'} size={20} grosor={2.1} style={s.tipo === 'bajar' ? { transform: 'rotate(180deg)' } : undefined} /></span>
        <div style={{ color: T.text, fontSize: 14.5, lineHeight: 1.45 }}>{s.texto}</div>
      </div>
      {s.aviso && <div style={{ color: '#F5B54A', fontSize: 14, lineHeight: 1.45, marginTop: 8 }}>{s.aviso}</div>}
      {s.peso !== null && (hecho
        ? <div style={{ color: T.muted, fontSize: 13.5, marginTop: 8 }}>Lo de hoy ya está guardado: te lo recuerdo antes del próximo entreno.</div>
        : <button onClick={aplicar} className="font-body btn btn-primary" style={{ marginTop: 10, width: '100%' }}>Poner {fmt(s.peso, 2)} kg</button>)}
    </div>
  );
}

// Una serie se puede editar si tiene repeticiones y peso numéricos (las de rest-pause o dropset se borran y se vuelven a apuntar)
function serieEditable(s) { return s && (s.tipo !== 'rp' && s.tipo !== 'drop'); }

function EditarRegistro({ rec, onSave, onClose }) {
  const [fecha, setFecha] = useState(ymd(rec.date));
  const [sets, setSets] = useState(rec.sets.map((s) => ({ ...s })));
  const cambiar = (i, patch) => setSets(sets.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <Modal title="Editar registro" onClose={onClose}>
      <Card>
        <Label>Fecha</Label>
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="font-body inp" style={{ marginBottom: 12 }} />
        {sets.map((s, i) => (
          <div key={i} style={{ marginBottom: 10 }}>
            <div className="font-body" style={{ color: T.muted, fontSize: 13, marginBottom: 4 }}>Serie {i + 1}{s.tipo ? ' · ' + s.tipo : ''}</div>
            {serieEditable(s) ? (
              <div style={{ display: 'flex', gap: 8 }}>
                <div style={{ flex: 1 }}><Label>Repeticiones</Label><NumInput value={s.reps === undefined ? null : s.reps} onChange={(v) => cambiar(i, { reps: v === null ? null : Math.max(0, Math.round(v)) })} className="font-body inp" /></div>
                <div style={{ flex: 1 }}><Label>Peso (kg)</Label><NumInput value={s.weight === undefined ? null : s.weight} onChange={(v) => cambiar(i, { weight: v })} className="font-body inp" /></div>
              </div>
            ) : <div className="font-body" style={{ color: T.dim, fontSize: 13 }}>Esta serie no se edita aquí: bórrala y vuelve a apuntar el registro.</div>}
          </div>
        ))}
        <button disabled={!fecha} onClick={() => { onSave(fecha, sets); onClose(); }} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 8 }}>Guardar cambios</button>
      </Card>
    </Modal>
  );
}

export function HistorialEjercicioModal({ id, onClose }) {
  const { state, askConfirm, editRegistroEjercicio, borrarRegistroEjercicio } = useGym();
  const ex = state.exercises[id];
  const [ver, setVer] = useState('rm');
  const [editando, setEditando] = useState(null);
  const h = useMemo(() => (ex ? historialEjercicio(ex) : null), [ex]);
  if (!ex || !h) return null;
  const color = catInfo(CATS, ex.cat).color;
  const regs = h.registros.filter((r) => !r.seed);
  const puntos = regs.map((r) => ({ label: fmtDateShort(r.date), y: ver === 'rm' ? (r.rm === null ? null : Math.round(r.rm * 10) / 10) : ver === 'vol' ? Math.round(r.volumen) : ((serieUno(r.sets) || {}).weight ?? null) }));
  return (
    <Modal title={nombreDe(state, id)} onClose={onClose}>
      <Card style={{ marginBottom: 12 }}>
        <div className="num" style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 12 }}>
          <EjMini id={id} size={76} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div className="font-body" style={{ color: T.muted, fontSize: 13.5 }}>Mejor peso en la serie 1</div>
            <div className="font-display" style={{ color: T.text, fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{h.mejorPeso === null ? 'Sin marca' : fmt(h.mejorPeso, 2) + ' kg'}</div>
            <div className="font-body" style={{ color: T.muted, fontSize: 13.5, marginTop: 2 }}>{h.records} {h.records === 1 ? 'récord' : 'récords'} · {regs.length} {regs.length === 1 ? 'registro' : 'registros'}</div>
          </div>
        </div>
        <SupRow label="Mejor 1RM estimado" value={h.mejor1RM === null ? '—' : fmt(h.mejor1RM) + ' kg'} />
        <SupRow label="Mayor volumen en un día" value={h.mejorVolumen ? fmt(h.mejorVolumen, 0) + ' kg' : '—'} />
        <Ayuda titulo="Qué es el 1RM estimado" style={{ marginTop: 2 }}>Media de las fórmulas de Epley y Brzycki con la mejor serie de cada día (sin calentamientos). Es orientativo; no hace falta probarlo.</Ayuda>
      </Card>
      <Card style={{ marginBottom: 12, padding: '12px 6px 8px' }}>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', padding: '0 8px 8px' }}>
          {[['rm', '1RM estimado'], ['peso', 'Peso serie 1'], ['vol', 'Volumen']].map((x) => <Chip key={x[0]} active={ver === x[0]} accent={color} onClick={() => setVer(x[0])} style={{ padding: '6px 12px', fontSize: 13 }}>{x[1]}</Chip>)}
        </div>
        {puntos.filter((p) => typeof p.y === 'number').length >= 2
          ? <LineChartSVG points={puntos} color={color} height={190} />
          : <div className="font-body" style={{ color: T.dim, fontSize: 13.5, textAlign: 'center', padding: '24px 10px' }}>Guarda tu registro en al menos dos entrenamientos para ver la gráfica.</div>}
      </Card>
      <SugerenciaProgresion id={id} />
      <div style={{ marginTop: 14 }}>
        {regs.length === 0 && <div className="font-body" style={{ color: T.dim, fontSize: 13.5, textAlign: 'center', padding: 12 }}>Todavía no hay registros guardados.</div>}
        {regs.slice().reverse().map((r, i) => (
          <div key={i} className="card" style={{ padding: 12, marginBottom: 8, borderLeft: '3px solid ' + (r.record ? '#F5B54A' : color) }}>
            <div className="font-body" style={{ display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'baseline' }}>
              <span className="mayus" style={{ color: T.text, fontWeight: 700, fontSize: 13 }}>{fmtDateLong(r.date)}</span>
              <span style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                {r.record && <span style={{ color: '#F5B54A', fontWeight: 700, fontSize: 13, whiteSpace: 'nowrap', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icono n="trofeo" size={15} />Récord</span>}
                <MiniBtn title="Editar registro" onClick={() => setEditando(r)}><Icono n="editar" size={17} /></MiniBtn>
                <MiniBtn title="Borrar registro" onClick={() => askConfirm({ title: '¿Borrar este registro?', text: fmtDateLong(r.date) + ' · se puede deshacer con ↩ Deshacer.', confirmLabel: 'Borrar', onConfirm: () => borrarRegistroEjercicio(id, r.date) })}><Icono n="papelera" size={17} /></MiniBtn>
              </span>
            </div>
            {r.sets.map((s, j) => <div key={j} className="font-body" style={{ color: T.muted, fontSize: 13, marginTop: 3 }}>{j + 1}. {describeSet(s)}{s.nota ? ' (' + s.nota + ')' : ''}</div>)}
            <div className="font-body" style={{ color: T.dim, fontSize: 13, marginTop: 5 }}>Volumen {fmt(r.volumen, 0)} kg{r.rm !== null ? ' · 1RM estimado ' + fmt(r.rm) + ' kg' : ''}</div>
          </div>
        ))}
      </div>
      {editando && <EditarRegistro rec={editando} onClose={() => setEditando(null)} onSave={(fecha, sets) => editRegistroEjercicio(id, editando.date, fecha, sets)} />}
    </Modal>
  );
}
