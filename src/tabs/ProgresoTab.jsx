import React, { useState, useMemo } from 'react';
import { LineChartSVG } from '../components/LineChart.jsx';
import { Ayuda, Bar, Card, Chip, Chispa, EditLockBar, Label, LabeledNum, MiniBtn, Modal, NumField, SectionTitle, Segmentos, SupRow, useGym, useSwipe } from '../components/ui.jsx';
import { EjMini } from '../components/EjMini.jsx';
import { HistorialEjercicioModal } from '../components/HistorialEjercicio.jsx';
import { Icono } from '../components/Icono.jsx';
import { CATS, CAT_IDS } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { fmt, fmtDateLong, fmtDateShort, formatDecimal, groupByMonth, mean, monthLabel, ymd } from '../utils/format.js';
import { nombreDe } from '../utils/nombres.js';
import { bmiCategory, calcBMI } from '../utils/health.js';
import { OBJETIVO_PESO_MAX, OBJETIVO_PESO_MIN, caminoPeso, tendenciaPeso, validarObjetivoPeso } from '../utils/peso.js';
import { CalendarioSec, CuerpoSec, LogrosSec, RachaCard, SECCIONES_PROGRESO } from './ProgresoExtra.jsx';
import { BodyMap } from './DianaTab.jsx';
import { estadoPorGrupos, filasPorGrupos, grupoAnalisis } from '../utils/musculos.js';
import { tendenciaDe } from '../utils/panel.js';
import { sesionesDe } from '../utils/entreno.js';
import { gimDeEjercicio, gimnasioDe, hayGimnasios, nombreGim } from '../utils/gimnasios.js';
import { SelectorGim } from '../components/Gimnasios.jsx';
import { activeExerciseIds, bestSerie1, muscleProgress, serieUno, weeklySets } from '../utils/training.js';

/* ---------- Peso corporal ---------- */

export const RANGOS = [['mes', 'Mes'], ['3m', '3 meses'], ['6m', '6 meses'], ['todo', 'Todo']];

export function EditRecordModal({ rec, title, unit, onSave, onClose }) {
  const [val, setVal] = useState(rec.valor);
  const [fecha, setFecha] = useState(ymd(rec.date));
  return (
    <Modal title={title} onClose={onClose}>
      <Card>
        <LabeledNum label={'Valor (' + unit + ')'} value={val} onChange={setVal} suffix={unit} />
        <Label style={{ marginTop: 12 }}>Fecha</Label>
        <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="font-body inp" />
        <div className="font-body" style={{ color: T.dim, fontSize: 13, marginTop: 6 }}>Si tu teclado no muestra calendario, escribe la fecha como AAAA-MM-DD.</div>
        <button disabled={val === null || !fecha} onClick={() => { onSave(val, fecha); onClose(); }} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 16 }}>Guardar cambios</button>
      </Card>
    </Modal>
  );
}

export function PesoChartPanel({ big, st, setSt }) {
  const { state, commit, askConfirm } = useGym();
  const [editing, setEditing] = useState(null);
  const hist = useMemo(() => (state.peso.historial || []).slice().sort((a, b) => new Date(a.date) - new Date(b.date)), [state.peso.historial]);
  const months = useMemo(() => groupByMonth(hist), [hist]);
  const mIdx = st.monthIdx === null ? months.length - 1 : Math.max(0, Math.min(st.monthIdx, months.length - 1));

  let entries = [];
  let etiqueta = '';
  if (st.range === 'mes') { entries = months[mIdx] ? months[mIdx].entries : []; etiqueta = months[mIdx] ? monthLabel(months[mIdx].key) : 'Sin registros'; }
  else if (st.range === 'todo') { entries = hist; etiqueta = 'Todo el historial'; }
  else { const dias = st.range === '3m' ? 92 : 183; const corte = Date.now() - dias * 86400000; entries = hist.filter((h) => new Date(h.date).getTime() >= corte); etiqueta = st.range === '3m' ? 'Últimos 3 meses' : 'Últimos 6 meses'; }

  const points = entries.map((h) => ({ label: fmtDateShort(h.date), y: h.kg, id: h.id }));
  const selIdx = st.selId ? entries.findIndex((h) => h.id === st.selId) : -1;
  const sel = selIdx >= 0 ? entries[selIdx] : null;
  const kgs = entries.map((h) => h.kg);
  const resumen = entries.length ? { media: mean(kgs), primero: entries[0], ultimo: entries[entries.length - 1], dif: entries[entries.length - 1].kg - entries[0].kg } : null;

  const goMonth = (d) => {
    if (st.range !== 'mes') return;
    const n = Math.max(0, Math.min(months.length - 1, mIdx + d));
    setSt({ ...st, monthIdx: n, selId: null });
  };
  const swipe = useSwipe(() => goMonth(-1), () => goMonth(1)); // deslizar a la izquierda = mes anterior, a la derecha = mes siguiente

  const saveEdit = (val, fecha) => {
    commit((prev) => ({ ...prev, peso: { ...prev.peso, historial: prev.peso.historial.map((r) => (r.id === editing.id ? { ...r, kg: val, date: new Date(fecha + 'T12:00:00').toISOString() } : r)) } }), {});
  };
  const askDelete = () => askConfirm({
    title: '¿Borrar este registro?', text: fmtDateLong(sel.date) + ': ' + fmt(sel.kg, 2) + ' kg',
    confirmLabel: 'Borrar',
    onConfirm: () => { commit((prev) => ({ ...prev, peso: { ...prev.peso, historial: prev.peso.historial.filter((r) => r.id !== sel.id) } })); setSt({ ...st, selId: null }); },
  });

  return (
    <div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
        {RANGOS.map((r) => <Chip key={r[0]} active={st.range === r[0]} onClick={() => setSt({ ...st, range: r[0], selId: null })} style={{ padding: '6px 12px', fontSize: 13 }}>{r[1]}</Chip>)}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 6 }}>
        {st.range === 'mes' && <MiniBtn disabled={mIdx <= 0} onClick={() => goMonth(-1)}>‹</MiniBtn>}
        <span className="font-body mayus" style={{ color: '#F4F8F6', fontSize: 13.5, fontWeight: 700, minWidth: 130, textAlign: 'center' }}>{etiqueta}</span>
        {st.range === 'mes' && <MiniBtn disabled={mIdx >= months.length - 1} onClick={() => goMonth(1)}>›</MiniBtn>}
      </div>

      <div {...swipe}>
        {points.length >= 2 ? (
          <LineChartSVG points={points} color={T.cyan} height={big ? 320 : 200} selectedIndex={selIdx >= 0 ? selIdx : null} onPointClick={(i) => setSt({ ...st, selId: entries[i].id })} />
        ) : (
          <div className="font-body" style={{ color: T.dim, fontSize: 13, textAlign: 'center', padding: '24px 10px' }}>Necesitas al menos 2 registros en este periodo para ver la curva.</div>
        )}
      </div>
      {st.range === 'mes' && months.length > 1 && <div className="font-body" style={{ color: T.dim, fontSize: 13, textAlign: 'center', marginBottom: 6 }}>Desliza el gráfico para cambiar de mes</div>}

      {sel && (
        <div className="card" style={{ marginTop: 8, padding: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div>
            <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 15 }}>{fmt(sel.kg, 2) + ' kg'}</div>
            <div className="font-body mayus" style={{ color: T.muted, fontSize: 13 }}>{fmtDateLong(sel.date)}</div>
          </div>
          <div style={{ display: 'flex', gap: 6 }}>
            <button onClick={() => setEditing({ id: sel.id, valor: sel.kg, date: sel.date })} className="font-body btn btn-ghost" style={{ padding: '7px 11px', fontSize: 13, display: 'inline-flex', gap: 6, alignItems: 'center' }}><Icono n="editar" size={16} />Editar</button>
            <button onClick={askDelete} className="font-body btn btn-danger" style={{ padding: '7px 11px', fontSize: 13, display: 'inline-flex', gap: 6, alignItems: 'center' }}><Icono n="papelera" size={16} />Borrar</button>
          </div>
        </div>
      )}
      {!sel && points.length >= 2 && <div className="font-body" style={{ color: T.dim, fontSize: 13, textAlign: 'center', marginTop: 6 }}>Toca un punto para ver su fecha, editarlo o borrarlo</div>}

      {resumen && (
        <div style={{ marginTop: 12, paddingTop: 10, borderTop: '1px solid var(--line)' }}>
          <SupRow label="Peso medio del periodo" value={fmt(resumen.media) + ' kg'} />
          <SupRow label={'Primer registro (' + fmtDateShort(resumen.primero.date) + ')'} value={fmt(resumen.primero.kg, 2) + ' kg'} />
          <SupRow label={'Último registro (' + fmtDateShort(resumen.ultimo.date) + ')'} value={fmt(resumen.ultimo.kg, 2) + ' kg'} />
          <SupRow label="Diferencia" value={(resumen.dif > 0 ? '+' : '') + fmt(resumen.dif) + ' kg'} color={!resumen.dif || typeof state.peso.objetivoKg !== 'number' ? undefined : Math.abs(resumen.ultimo.kg - state.peso.objetivoKg) <= Math.abs(resumen.primero.kg - state.peso.objetivoKg) ? '#5EE6A5' : '#F5B54A'} />
        </div>
      )}
      {editing && <EditRecordModal rec={editing} title="Editar peso" unit="kg" onSave={saveEdit} onClose={() => setEditing(null)} />}
    </div>
  );
}

// Editor del objetivo de peso dentro de la tarjeta (el mismo dato que en Ajustes y en la calculadora)
export function ObjetivoPesoEditor({ actual, onClose }) {
  const { state, setObjetivoPeso } = useGym();
  const [txt, setTxt] = useState(formatDecimal(state.peso.objetivoKg));
  const [error, setError] = useState(null);
  const guardar = (valor) => {
    const r = validarObjetivoPeso(valor);
    if (!r.ok) { setError(r.error); return; }
    setObjetivoPeso(r.kg);
    onClose();
  };
  const v = validarObjetivoPeso(txt);
  let pista = null;
  if (v.ok && v.kg && actual) pista = v.kg < actual ? 'Bajar ' + fmt(Math.round((actual - v.kg) * 10) / 10) + ' kg' : v.kg > actual ? 'Subir ' + fmt(Math.round((v.kg - actual) * 10) / 10) + ' kg' : 'Es tu peso actual';
  return (
    <div data-testid="objetivo-peso-editor" style={{ background: 'var(--caja2)', border: '1px solid rgba(var(--ac-rgb),0.35)', borderRadius: 14, padding: 12, marginBottom: 12 }}>
      <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13, marginBottom: 8 }}>¿A qué peso quieres llegar?</div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <input type="text" inputMode="decimal" autoFocus value={txt} placeholder="ej. 78,5" aria-label="Objetivo de peso en kg"
            onChange={(e) => { setTxt(e.target.value); setError(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') guardar(txt); }}
            className="font-body inp" style={{ fontSize: 15, paddingRight: 36 }} />
          <span className="font-body" style={{ position: 'absolute', right: 12, top: '50%', transform: 'translateY(-50%)', color: T.dim, fontSize: 13 }}>kg</span>
        </div>
        <button onClick={() => guardar(txt)} className="font-body btn btn-primary" style={{ padding: '10px 14px' }}>Guardar</button>
      </div>
      <div className="font-body" style={{ fontSize: 13, marginTop: 6, color: error ? '#FCA5A5' : T.dim, lineHeight: 1.4 }}>
        {error || pista || ('Entre ' + OBJETIVO_PESO_MIN + ' y ' + OBJETIVO_PESO_MAX + ' kg. Se usa también en Ajustes y en la calculadora.')}
      </div>
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        {state.peso.objetivoKg ? <button onClick={() => guardar(null)} className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13.5, color: '#FCA5A5' }}>Quitar objetivo</button> : null}
        <button onClick={onClose} className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13.5 }}>Cancelar</button>
      </div>
    </div>
  );
}

export function PesoCard() {
  const { state, logPeso } = useGym();
  const [editObj, setEditObj] = useState(false);
  const [draft, setDraft] = useState('');
  const [st, setSt] = useState({ range: 'mes', monthIdx: null, selId: null });
  const [big, setBig] = useState(false);
  const peso = state.peso;
  const hist = peso.historial || [];
  const sorted = hist.slice().sort((a, b) => new Date(a.date) - new Date(b.date));
  const actual = sorted.length ? sorted[sorted.length - 1].kg : null;
  const hace30 = (() => {
    if (sorted.length < 2) return null;
    const now = new Date(sorted[sorted.length - 1].date);
    const target = new Date(now.getTime() - 30 * 86400000);
    let closest = sorted[0];
    sorted.forEach((h) => { if (new Date(h.date) <= target) closest = h; });
    return closest === sorted[sorted.length - 1] ? null : closest.kg;
  })();
  const bmi = calcBMI(actual, state.formulario.alturaCm);
  const bmiCat = bmiCategory(bmi);

  const camino = caminoPeso(hist, peso.objetivoKg || null);
  const tend = useMemo(() => tendenciaPeso(peso.historial, peso.objetivoKg || null), [peso.historial, peso.objetivoKg]);

  return (
    <Card style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4, gap: 8 }}>
        <div className="font-body" style={{ color: T.muted, fontWeight: 650, fontSize: 14.5, whiteSpace: 'nowrap' }}>Peso corporal</div>
        <button onClick={() => setBig(true)} title="Ampliar la gráfica" className="font-body btn btn-ghost" style={{ padding: '7px 11px', fontSize: 13 }}>Ampliar</button>
      </div>
      <div className="num" style={{ display: 'flex', alignItems: 'baseline', gap: 12, flexWrap: 'wrap' }}>
        <span className="font-display" style={{ color: T.text, fontSize: 42, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.05 }}>{actual ? fmt(actual, 2) + ' kg' : 'Sin peso'}</span>
        {hace30 !== null && (
          <span className="font-body" style={{ color: actual < hace30 ? '#5EE6A5' : actual > hace30 ? '#F5B54A' : T.muted, fontWeight: 700, fontSize: 15 }}>
            {(actual - hace30 > 0 ? '+' : '') + fmt(Math.round((actual - hace30) * 10) / 10) + ' kg en 30 días'}
          </span>
        )}
      </div>

      <div style={{ margin: '12px 0' }}>
        <button onClick={() => setEditObj(!editObj)} title="Cambiar el objetivo de peso" className="font-body tocable" style={{ background: 'var(--caja2)', borderRadius: 16, padding: '12px 14px', display: 'block' }}>
          <span className="num" style={{ display: 'flex', alignItems: 'center', gap: 9, color: T.text, fontWeight: 700, fontSize: 15 }}>
            <Icono n="diana" size={19} style={{ color: 'var(--ac)' }} />
            <span style={{ flex: 1 }}>{peso.objetivoKg ? 'Objetivo ' + fmt(peso.objetivoKg, 2) + ' kg' : 'Poner un objetivo de peso'}</span>
            {camino && <span style={{ color: T.muted, fontWeight: 650, fontSize: 13.5 }}>{camino.falta < 0.05 ? 'conseguido' : 'faltan ' + fmt(camino.falta) + ' kg'}</span>}
            <Icono n="editar" size={16} style={{ color: T.dim }} />
          </span>
          {camino && <span style={{ display: 'block', marginTop: 10 }}><Bar pct={camino.pct} color="var(--ac)" height={8} /></span>}
          {tend && (
            <span data-testid="tendencia-peso" style={{ display: 'block', color: tend.alReves ? '#F5B54A' : T.muted, fontSize: 13.5, lineHeight: 1.45, marginTop: camino ? 9 : 6 }}>
              {tend.quieto ? 'Tu peso está estable estas semanas.' : (tend.semana < 0 ? 'Bajas ' : 'Subes ') + fmt(Math.abs(tend.semana), 2) + ' kg por semana.'}
              {tend.llegada ? ' A este ritmo llegas sobre el ' + fmtDateShort(tend.llegada.fecha) + ' (' + (tend.llegada.semanas === 1 ? 'una semana' : tend.llegada.semanas + ' semanas') + ').' : ''}
              {tend.alReves ? ' Vas en la dirección contraria a tu objetivo.' : ''}
            </span>
          )}
        </button>
      </div>

      {editObj && <ObjetivoPesoEditor actual={actual} onClose={() => setEditObj(false)} />}

      <PesoChartPanel big={false} st={st} setSt={setSt} />

      <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
        <NumField forceEditable w={86} value={draft === '' ? null : draft} onChange={(v) => setDraft(v === null ? '' : v)} placeholder="kg" />
        <button onClick={() => { if (draft !== '' && !isNaN(draft)) { logPeso(parseFloat(draft)); setDraft(''); setSt({ range: st.range, monthIdx: null, selId: null }); } }} className="font-body btn btn-primary" style={{ flex: 1 }}>
          Registrar peso de hoy
        </button>
      </div>

      {bmi !== null && (
        <div style={{ marginTop: 14, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
          <div className="font-body" style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13.5 }}>
            <span style={{ color: T.muted }}>IMC</span>
            <span style={{ color: T.text, fontWeight: 700 }}>{fmt(Math.round(bmi * 10) / 10)} · <span style={{ color: bmiCat.color }}>{bmiCat.label}</span></span>
          </div>
          <Ayuda titulo="Qué significa" style={{ marginTop: 2 }}>Es tu peso (kg) entre tu altura al cuadrado (m²). No distingue músculo de grasa: con tu nivel de entrenamiento es normal marcar «sobrepeso» sin que sea grasa de más.</Ayuda>
        </div>
      )}
      {big && (
        <Modal title="Peso corporal" onClose={() => setBig(false)}>
          <Card><PesoChartPanel big st={st} setSt={setSt} /></Card>
        </Modal>
      )}
    </Card>
  );
}

/* ---------- Series efectivas por semana y músculo (solo el recuento) ---------- */

// Cuanto más trabajo tiene un músculo en tu rutina, más encendido se ve
const TONOS = ['#3E5650', '#25685E', '#22978A', '#2DD4BF', '#8FF3E4'];
const tono = (n, max) => (n <= 0 ? TONOS[0] : TONOS[Math.min(4, 1 + Math.floor((n / max) * 3.999))]);

export function SeriesSemanalesCard() {
  const { state } = useGym();
  // Con dos gimnasios, cada rutina es una semana entera: se ve una u otra, no la suma
  const [elegido, setElegido] = useState(null);
  const gym = elegido && nombreGim(state, elegido) ? elegido : gimnasioDe(state, ymd(new Date()));
  const totals = useMemo(() => weeklySets(estadoPorGrupos(state, CATS), gym), [state.days, state.exercises, state.musculos, gym]);
  const rows = filasPorGrupos(CAT_IDS, CATS).map((f) => ({ ...f, sets: totals[f.key] || 0 }));
  const maxV = Math.max(1, ...rows.map((r) => r.sets));
  const total = rows.reduce((acc, r) => acc + r.sets, 0);
  const con = rows.filter((r) => r.sets > 0).sort((a, b) => b.sets - a.sets);
  const sin = rows.filter((r) => !r.sets);
  const colorDe = useMemo(() => (id) => tono(totals[grupoAnalisis(id, CATS)] || 0, maxV), [totals, maxV]);

  return (
    <Card style={{ marginBottom: 18 }} testid="series-semanales">
      <SelectorGim valor={gym} onChange={setElegido} testid="series-gimnasios" style={{ background: 'var(--caja2)', marginBottom: 14 }} />
      <div className="num" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="font-display" style={{ color: T.text, fontSize: 30, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05 }}>{fmt(total)} series</div>
          <div className="font-body" style={{ color: T.muted, fontSize: 14, marginTop: 4, lineHeight: 1.4 }}>por semana si haces toda {hayGimnasios(state) ? 'esa' : 'tu'} rutina</div>
          <div aria-hidden="true" className="font-body" style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 14, color: T.dim, fontSize: 13 }}>
            Menos<span style={{ display: 'inline-flex', gap: 3 }}>{TONOS.slice(1).map((c) => <span key={c} style={{ width: 16, height: 9, borderRadius: 4, background: c }} />)}</span>Más
          </div>
        </div>
        <div style={{ width: 88, flexShrink: 0 }}><BodyMap view="front" mini alto={176} colorDe={colorDe} onSelect={() => {}} /></div>
        <div style={{ width: 88, flexShrink: 0 }}><BodyMap view="back" mini alto={176} colorDe={colorDe} onSelect={() => {}} /></div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 11, marginTop: 14 }}>
        {con.map((r) => (
          <div key={r.key} data-testid={'series-' + r.key} className="font-body num" style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ color: T.text, fontWeight: 650, fontSize: 14.5, width: 116, flexShrink: 0, lineHeight: 1.2 }}>{r.label}</span>
            <span style={{ flex: 1 }}><Bar pct={(r.sets / maxV) * 100} color={tono(r.sets, maxV)} height={10} /></span>
            <span style={{ color: T.text, fontWeight: 750, fontSize: 15, width: 30, textAlign: 'right' }}>{fmt(r.sets)}</span>
          </div>
        ))}
      </div>
      {sin.length > 0 && <div className="font-body" style={{ color: T.dim, fontSize: 13.5, marginTop: 12, lineHeight: 1.45 }}>Sin series en tu rutina: {sin.map((r) => r.label).join(', ')}.</div>}
      <Ayuda titulo="Cómo se cuentan" style={{ marginTop: 6 }}>
        Cada serie efectiva cuenta 1 (top set, back-off, rest-pause y dropset). El calentamiento y la aproximación no cuentan. Cada ejercicio cuenta solo para el músculo que le asignas; las partes (pectoral superior, hombro lateral y posterior, espalda alta) suman en su grupo.
      </Ayuda>
    </Card>
  );
}

// ' · Nombre del gimnasio' detrás de un ejercicio (nada si solo hay uno)
const conGim = (state, id) => { const g = gimDeEjercicio(state, id); return g ? ' · ' + g : ''; };

/* ---------- Cuánto me falta para mis objetivos por músculo ---------- */

export function ObjetivosMusculoCard({ onVer }) {
  const { state, rellenarObjetivosFaltantes } = useGym();
  const [abierto, setAbierto] = useState(null);
  const prog = useMemo(() => muscleProgress(estadoPorGrupos(state, CATS)), [state.days, state.exercises, state.musculos]);
  const filas = filasPorGrupos(CAT_IDS, CATS);
  const ignorados = filas.reduce((a, f) => a + prog[f.key].ignorados, 0);
  const con = filas.filter((f) => prog[f.key].pct !== null).sort((a, b) => prog[b.key].pct - prog[a.key].pct);
  const sin = filas.filter((f) => prog[f.key].pct === null);
  // Ejercicios con marca apuntada a los que la app les puede proponer un objetivo
  const faltan = useMemo(() => activeExerciseIds(state).filter((id) => !state.exercises[id].objetivo && bestSerie1(state.exercises[id]) !== null).length, [state.days, state.exercises]);
  return (
    <Card style={{ marginBottom: 18, padding: '6px 16px 12px' }} testid="objetivos-musculo">
      {con.map((f, i) => {
        const p = prog[f.key], ab = abierto === f.key;
        return (
          <div key={f.key} style={{ borderTop: i ? '1px solid var(--line)' : 0 }}>
            <button type="button" aria-expanded={ab} onClick={() => setAbierto(ab ? null : f.key)} className="font-body num tocable" style={{ background: 'none', padding: '13px 0', display: 'block' }}>
              <span style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 7 }}>
                <span style={{ flex: 1, color: T.text, fontWeight: 650, fontSize: 15 }}>{f.label}</span>
                <span style={{ color: T.muted, fontSize: 13.5 }}>{p.falta > 0 ? 'faltan ' + fmt(p.falta) + ' kg' : 'conseguido'}</span>
                <span style={{ color: p.pct >= 100 ? '#5EE6A5' : 'var(--ac-claro)', fontWeight: 750, fontSize: 15, minWidth: 46, textAlign: 'right' }}>{Math.round(p.pct)} %</span>
              </span>
              <Bar pct={p.pct} color={p.pct >= 100 ? '#5EE6A5' : 'var(--ac)'} height={9} />
            </button>
            {ab && <div style={{ paddingBottom: 8 }}>{p.items.map((it) => (
              <button key={it.id} type="button" onClick={() => onVer(it.id)} className="font-body num tocable" style={{ background: 'none', padding: '7px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
                <EjMini id={it.id} size={42} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', color: T.text, fontWeight: 600, fontSize: 14.5, lineHeight: 1.25 }}>{nombreDe(state, it.id)}</span>
                  <span style={{ display: 'block', color: T.muted, fontSize: 13, marginTop: 2 }}>{fmt(it.best, 2)} de {fmt(it.objetivo, 2)} kg{conGim(state, it.id)}</span>
                </span>
                <span style={{ color: it.falta > 0 ? T.muted : '#5EE6A5', fontWeight: 700, fontSize: 13.5 }}>{it.falta > 0 ? '−' + fmt(it.falta, 2) + ' kg' : 'Hecho'}</span>
              </button>
            ))}</div>}
          </div>
        );
      })}
      {con.length === 0 && <div className="font-body" style={{ color: T.muted, fontSize: 14, lineHeight: 1.5, padding: '10px 0' }}>Todavía no tienes objetivos de peso en tus ejercicios.</div>}
      {sin.length > 0 && con.length > 0 && <div className="font-body" style={{ color: T.dim, fontSize: 13.5, lineHeight: 1.45, borderTop: '1px solid var(--line)', padding: '12px 0 4px' }}>Sin objetivos: {sin.map((f) => f.label).join(', ')}.</div>}
      {faltan > 0 && <button onClick={rellenarObjetivosFaltantes} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 8 }}>Poner los {faltan} objetivos que faltan (+12,5 %)</button>}
      <Ayuda titulo="Cómo se calcula" style={{ marginTop: 4 }}>
        Para cada músculo: media de (tu mejor marca ÷ objetivo) de sus ejercicios, con tope del 100 %, y cuántos kg te faltan de media. Los ejercicios sin objetivo numérico (como «Máquina entera» o «Maxearla») no se tienen en cuenta{ignorados ? ' (' + ignorados + ' ahora mismo)' : ''}.
      </Ayuda>
    </Card>
  );
}

/* ---------- Progreso por ejercicio: todos de un vistazo, con su curva y si suben o están parados ---------- */
const ESTADOS_TENDENCIA = { sube: ['Subiendo', '#5EE6A5'], parado: ['Parado', '#F5B54A'], baja: ['Bajando', '#FF8A7A'], igual: ['Igual', '#AFC2BD'], nuevo: ['Con pocos registros', '#7F958F'] };
const FILAS_VISTA = 6;

export function ProgresoEjerciciosCard({ onVer }) {
  const { state } = useGym();
  const [filtro, setFiltro] = useState('todos');
  const [todos, setTodos] = useState(false);
  const lista = useMemo(() => {
    const orden = { sube: 0, parado: 1, baja: 2, igual: 3, nuevo: 4 };
    return activeExerciseIds(state).map((id) => {
      const ex = state.exercises[id], regs = (ex.history || []).filter((h) => !h.seed);
      const ult = regs[regs.length - 1];
      return { id, ex, ...tendenciaDe(ex), serie: ult ? serieUno(ult.sets) : null, dia: ult ? ult.date : null };
    }).sort((a, b) => orden[a.estado] - orden[b.estado] || Math.abs(b.pct || 0) - Math.abs(a.pct || 0) || b.registros - a.registros);
  }, [state.days, state.exercises]);
  const cuenta = (k) => lista.filter((x) => x.estado === k).length;
  const filtros = [['todos', 'Todos', lista.length], ['sube', 'Subiendo', cuenta('sube')], ['parado', 'Parados', cuenta('parado')], ['baja', 'Bajando', cuenta('baja')]].filter((x) => x[2] || x[0] === 'todos');
  const activo = filtros.some((x) => x[0] === filtro) ? filtro : 'todos';
  const filas = activo === 'todos' ? lista : lista.filter((x) => x.estado === activo);
  const vis = todos ? filas : filas.slice(0, FILAS_VISTA);
  if (!lista.length) return <Card style={{ marginBottom: 18 }}><div className="font-body" style={{ color: T.dim, fontSize: 13.5, textAlign: 'center', padding: '16px 10px' }}>No hay ejercicios en tu rutina.</div></Card>;
  return (
    <div style={{ marginBottom: 18 }} data-testid="progreso-ejercicios">
      {filtros.length > 1 && <div className="gt-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 10 }}>
        {filtros.map(([k, l, n]) => <Chip key={k} active={activo === k} accent={ESTADOS_TENDENCIA[k] ? ESTADOS_TENDENCIA[k][1] : undefined} onClick={() => { setFiltro(k); setTodos(false); }}>{l} {n}</Chip>)}
      </div>}
      <Card style={{ padding: '4px 14px' }}>
        {vis.map((x, i) => {
          const [txt, col] = ESTADOS_TENDENCIA[x.estado];
          return (
            <button key={x.id} type="button" data-testid={'ejercicio-' + x.id} onClick={() => onVer(x.id)} className="font-body num tocable" style={{ background: 'none', borderTop: i ? '1px solid var(--line)' : 0, padding: '11px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
              <EjMini id={x.id} size={50} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block', color: T.text, fontWeight: 650, fontSize: 15, lineHeight: 1.25 }}>{nombreDe(state, x.id)}</span>
                <span style={{ display: 'block', color: T.muted, fontSize: 13, marginTop: 3 }}>
                  {x.serie && typeof x.serie.weight === 'number' ? fmt(x.serie.weight, 2) + ' kg' + (typeof x.serie.reps === 'number' ? ' × ' + x.serie.reps : '') + ' · ' + fmtDateShort(x.dia) : 'Sin registros todavía'}{conGim(state, x.id)}
                </span>
              </span>
              <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 3, flexShrink: 0 }}>
                <Chispa valores={x.valores} color={col} ancho={66} alto={26} />
                {x.estado !== 'nuevo' && <span style={{ color: col, fontSize: 13, fontWeight: 700 }}>{x.estado === 'sube' || x.estado === 'baja' ? (x.pct > 0 ? '+' : '') + fmt(x.pct) + ' %' : txt}</span>}
              </span>
            </button>
          );
        })}
      </Card>
      {filas.length > FILAS_VISTA && <button onClick={() => setTodos(!todos)} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 10 }}>{todos ? 'Ver menos' : 'Ver los ' + filas.length}</button>}
      <Ayuda titulo="Qué es el porcentaje" style={{ marginTop: 2 }}>Compara tu máximo estimado (1RM) de hoy con el de hace unas seis semanas, así cuenta igual subir peso que hacer más repeticiones. «Parado» son cuatro registros o más sin mejorar. Toca un ejercicio para ver su gráfica y todos sus registros.</Ayuda>
    </div>
  );
}

/* ---------- Pestaña ---------- */

export function ProgresoTab() {
  const { state, commit } = useGym();
  const sec = SECCIONES_PROGRESO.some((x) => x[0] === state.meta.progresoSec) ? state.meta.progresoSec : 'analisis';
  const elegir = (k) => commit((prev) => ({ ...prev, meta: { ...prev.meta, progresoSec: k } }));
  const sesiones = useMemo(() => sesionesDe(state), [state.exercises]);
  return (
    <div>
      <EditLockBar />
      {/* Lo principal, nada más entrar: el peso corporal (la tarjeta ya lleva su título) */}
      <PesoCard />
      <RachaCard sesiones={sesiones} />
      {/* El calendario siempre a la vista, justo debajo de la racha */}
      <CalendarioSec />
      <div style={{ marginTop: 22 }}><Segmentos opciones={SECCIONES_PROGRESO} valor={sec} onChange={elegir} testid="progreso-secciones" /></div>
      {sec === 'analisis' && <AnalisisSec />}
      {sec === 'cuerpo' && <CuerpoSec />}
      {sec === 'logros' && <LogrosSec />}
    </div>
  );
}

// Análisis: progreso por ejercicio, cuánto falta para los objetivos y series efectivas por semana
function AnalisisSec() {
  const [ver, setVer] = useState(null);
  return (
    <div>
      <SectionTitle style={{ marginTop: 6 }}>Progreso por ejercicio</SectionTitle>
      <ProgresoEjerciciosCard onVer={setVer} />

      <SectionTitle>Cuánto me falta para mis objetivos</SectionTitle>
      <ObjetivosMusculoCard onVer={setVer} />

      <SectionTitle>Series efectivas por semana</SectionTitle>
      <SeriesSemanalesCard />

      {ver && <HistorialEjercicioModal id={ver} onClose={() => setVer(null)} />}
    </div>
  );
}
