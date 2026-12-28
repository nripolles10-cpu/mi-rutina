import React, { useState, useMemo } from 'react';
import { Bar, Card, Chip, Label, MiniBtn, Modal, Segmentos, useGym } from '../components/ui.jsx';
import { EjMini } from '../components/EjMini.jsx';
import { Icono } from '../components/Icono.jsx';
import { CATS, CAT_IDS, ESTADO_COLOR, ESTADO_LABEL, REGIONES_MAPA, catInfo } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { ConsejosDianaCard } from '../components/Herramientas.jsx';
import { fmt, ymd } from '../utils/format.js';
import { nombreDe } from '../utils/nombres.js';
import { gimnasioDe, nombreGim } from '../utils/gimnasios.js';
import { aplicarPropuesta, propuestaDiana, seriesDe, seriesDeLaSemana } from '../utils/panel.js';
import { activeExerciseIds, muscleProgress } from '../utils/training.js';
import { CUERPO_DIANA } from '../data/cuerpoDiana.js';
import { borrarMusculo, cambiarRegionMusculo, crearMusculo, ejerciciosDeMusculo, musculosDeRegion, renombrarMusculo } from '../utils/musculos.js';

// Colores del cuerpo humano de la Diana: piel, pelo y músculo sin marcar
const PIEL = '#C99A7E';
const PELO = '#2B1D14';
export const COLOR_SIN_MARCAR = '#B98A70';

// Cuerpo de hombre o de mujer (según Ajustes), delante o detrás. Cada zona se pinta con el estado de sus
// músculos (si son varios con estados distintos, a franjas). Al tocarla se elige su músculo (o el siguiente).
// colorDe(id): otro reparto de colores (por ejemplo, las series de la semana). mini: dibujo pequeño que no se toca por zonas.
export function BodyMap({ view, onSelect, selected, colorDe, mini, alto = 360 }) {
  const { state } = useGym();
  const estados = state.diana.estados;
  const musculos = state.musculos || [];
  const sexo = state.formulario && state.formulario.sexo === 'F' ? 'F' : 'M';
  const lado = view === 'back' ? 'back' : 'front';
  const fig = CUERPO_DIANA[sexo][lado];
  const selRegion = catInfo(CATS, selected).region;
  const pre = 'dn-' + sexo + lado + (mini ? 'm' : '');
  const color = (id) => (colorDe ? colorDe(id) : estados[id] ? ESTADO_COLOR[estados[id]] : COLOR_SIN_MARCAR);

  const zonas = useMemo(() => {
    const z = {};
    fig.piezas.forEach((p) => {
      if (!p.r || p.r === 'pelo' || z[p.r]) return;
      const ms = musculosDeRegion(musculos, p.r);
      const cols = [];
      ms.forEach((m) => { const c = color(m.id); if (cols.indexOf(c) === -1) cols.push(c); });
      z[p.r] = { ms, cols };
    });
    return z;
  }, [fig, musculos, estados, colorDe]);

  const relleno = (r) => {
    if (r === 'pelo') return PELO;
    const zz = r && zonas[r];
    if (!zz || !zz.ms.length) return PIEL; // zona sin músculo (o piel): no se marca
    return zz.cols.length > 1 ? 'url(#' + pre + '-mix-' + r + ')' : zz.cols[0];
  };
  const tocar = (r) => {
    const zz = zonas[r];
    if (!zz || !zz.ms.length) return;
    const i = zz.ms.findIndex((m) => m.id === selected);
    onSelect(zz.ms[(i + 1) % zz.ms.length].id);
  };

  return (
    <svg viewBox={fig.vb.join(' ')} width="100%" height={alto} role={mini ? undefined : 'img'} aria-hidden={mini || undefined} aria-label={mini ? undefined : (sexo === 'F' ? 'Cuerpo de mujer' : 'Cuerpo de hombre') + (lado === 'front' ? ', delante' : ', detrás')}
      data-testid={mini ? undefined : 'diana-cuerpo'} data-sexo={sexo} data-lado={lado} style={{ display: 'block', margin: '4px auto 0' }}>
      <defs>
        <radialGradient id={pre + '-luz'} cx="38%" cy="28%" r="80%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.38" />
          <stop offset="45%" stopColor="#FFFFFF" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.38" />
        </radialGradient>
        <filter id={pre + '-sombra'} x="-20%" y="-10%" width="140%" height="120%">
          <feDropShadow dx="0" dy="6" stdDeviation="7" floodColor="#000000" floodOpacity="0.55" />
        </filter>
        {Object.keys(zonas).filter((r) => zonas[r].cols.length > 1).map((r) => {
          const cols = zonas[r].cols;
          return (
            <linearGradient key={r} id={pre + '-mix-' + r} x1="0" y1="0" x2="1" y2="0">
              {cols.map((c, i) => [<stop key={i + 'a'} offset={(i / cols.length) * 100 + '%'} stopColor={c} />, <stop key={i + 'b'} offset={((i + 1) / cols.length) * 100 + '%'} stopColor={c} />])}
            </linearGradient>
          );
        })}
        {fig.piezas.map((p, i) => (p.c ? <clipPath key={i} id={pre + '-c' + i}><rect x={p.c[0]} y={p.c[1]} width={p.c[2]} height={p.c[3]} /></clipPath> : null))}
      </defs>
      <g filter={'url(#' + pre + '-sombra)'}>
        {fig.piezas.map((p, i) => {
          const activa = !!(p.r && p.r !== 'pelo' && zonas[p.r] && zonas[p.r].ms.length && !mini);
          const sel = activa && selRegion === p.r;
          return (
            <g key={i} data-region={activa ? p.r : undefined} clipPath={p.c ? 'url(#' + pre + '-c' + i + ')' : undefined}
              onClick={activa ? () => tocar(p.r) : undefined} style={{ cursor: activa ? 'pointer' : 'default' }}>
              <path d={p.d} fill={relleno(p.r)} stroke={sel ? '#FFFFFF' : 'rgba(40,20,10,0.55)'} strokeWidth={sel ? 7 : 2} />
              <path d={p.d} fill={'url(#' + pre + '-luz)'} pointerEvents="none" />
            </g>
          );
        })}
      </g>
    </svg>
  );
}

/* ---------- Editor de músculos (crear, renombrar, zona del mapa, quitar) ---------- */
const SIN_ZONA = '__ninguna__';

function ZonaSelect({ value, onChange, label }) {
  return (
    <select aria-label={label || 'Zona del mapa'} value={value || SIN_ZONA} onChange={(e) => onChange(e.target.value === SIN_ZONA ? null : e.target.value)}
      className="font-body inp" style={{ fontSize: 13.5, padding: '8px 10px', width: '100%' }}>
      <option value={SIN_ZONA}>Sin zona en el mapa (solo en la lista)</option>
      {REGIONES_MAPA.map((r) => <option key={r[0]} value={r[0]}>Pinta la zona: {r[1]}</option>)}
    </select>
  );
}

function FilaMusculo({ m, total }) {
  const { state, commit, commitDeshacible, showToast } = useGym();
  const [nombre, setNombre] = useState(m.label);
  const [borrando, setBorrando] = useState(false);
  const usados = ejerciciosDeMusculo(state, m.id);
  const otros = (state.musculos || []).filter((x) => x.id !== m.id);
  const [destino, setDestino] = useState(otros.length ? otros[0].id : '');
  const guardarNombre = () => {
    if (nombre.trim() === m.label) return;
    const r = renombrarMusculo(state, m.id, nombre);
    if (!r.ok) { showToast(r.error, 'warn'); setNombre(m.label); return; }
    commitDeshacible(() => r.state, 'Renombrado a "' + r.state.musculos.find((x) => x.id === m.id).label + '"');
  };
  const quitar = () => {
    const r = borrarMusculo(state, m.id, usados.length ? destino : null);
    if (!r.ok) { showToast(r.error, 'warn'); return; }
    setBorrando(false);
    commitDeshacible(() => r.state, '"' + m.label + '" quitado' + (r.movidos ? ' · ' + r.movidos + ' ejercicio(s) pasan a ' + catInfo(CATS, destino).label : ''));
  };
  return (
    <div className="card" data-testid={'musculo-' + m.id} style={{ borderLeft: '3px solid ' + m.color, borderRadius: 14, padding: 12, marginBottom: 8 }}>
      <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
        <span style={{ width: 12, height: 12, borderRadius: 999, background: m.color, flexShrink: 0 }} />
        <input type="text" maxLength={40} value={nombre} aria-label={'Nombre de ' + m.label} onChange={(e) => setNombre(e.target.value)}
          onBlur={guardarNombre} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} className="font-body inp" style={{ fontSize: 13.5, flex: 1 }} />
        <MiniBtn title={'Quitar ' + m.label} disabled={total <= 1} onClick={() => setBorrando(!borrando)}><Icono n="papelera" size={17} /></MiniBtn>
      </div>
      <ZonaSelect value={m.region} label={'Zona del mapa de ' + m.label} onChange={(reg) => { const r = cambiarRegionMusculo(state, m.id, reg); if (r.ok) commit(() => r.state); }} />
      <div className="font-body" style={{ color: T.dim, fontSize: 13, marginTop: 6 }}>{usados.length ? usados.length + ' ejercicio(s) con este músculo' : 'Ningún ejercicio lo usa'}</div>
      {borrando && (
        <div style={{ marginTop: 10, padding: 10, borderRadius: 12, background: 'rgba(244,63,94,0.08)', border: '1px solid rgba(244,63,94,0.35)' }}>
          {usados.length ? (
            <>
              <div className="font-body" style={{ color: '#FECDD3', fontSize: 13.5, lineHeight: 1.5, marginBottom: 8 }}>
                "{m.label}" tiene {usados.length} ejercicio(s). No se pierde ninguno ni su historial: elige a qué músculo pasan.
              </div>
              <select aria-label="Músculo de destino" value={destino} onChange={(e) => setDestino(e.target.value)} className="font-body inp" style={{ fontSize: 13, marginBottom: 8 }}>
                {otros.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
              </select>
            </>
          ) : <div className="font-body" style={{ color: '#FECDD3', fontSize: 13.5, marginBottom: 8 }}>¿Quitar "{m.label}"? Ningún ejercicio lo usa.</div>}
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setBorrando(false)} className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13.5 }}>Cancelar</button>
            <button onClick={quitar} className="font-body btn" style={{ flex: 1, fontSize: 13.5, background: 'linear-gradient(135deg, #FB7185, #F43F5E)', color: '#fff' }}>Quitar músculo</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function EditorMusculosModal({ onClose }) {
  const { state, commitDeshacible, showToast } = useGym();
  const [nombre, setNombre] = useState('');
  const [zona, setZona] = useState(null);
  const musculos = state.musculos || [];
  const crear = () => {
    const r = crearMusculo(state, nombre, zona);
    if (!r.ok) { showToast(r.error, 'warn'); return; }
    commitDeshacible(() => r.state, '"' + r.state.musculos[r.state.musculos.length - 1].label + '" creado ✓');
    setNombre(''); setZona(null);
  };
  return (
    <Modal title="Tus músculos" onClose={onClose}>
      <Card style={{ marginBottom: 14 }}>
        <div className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.5, marginBottom: 10 }}>
          Crea, renombra o quita grupos musculares (por ejemplo, quita "Pecho" y crea "Pecho superior", "Pecho medio" y "Pecho inferior").
          Se usan en toda la app: al elegir el músculo de un ejercicio, en las series por semana, en los objetivos, en la Diana y en las copias.
          Si eliges una zona del mapa, el músculo pinta esa zona; si no, aparece solo en la lista.
        </div>
        <Label>Nuevo músculo</Label>
        <input type="text" maxLength={40} value={nombre} onChange={(e) => setNombre(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') crear(); }}
          placeholder="ej. Pecho superior" aria-label="Nombre del músculo nuevo" className="font-body inp" style={{ fontSize: 13.5, marginBottom: 8 }} />
        <ZonaSelect value={zona} onChange={setZona} label="Zona del mapa del músculo nuevo" />
        <button onClick={crear} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 10 }}>＋ Añadir músculo</button>
      </Card>
      {musculos.map((m) => <FilaMusculo key={m.id + ':' + m.label} m={m} total={musculos.length} />)}
    </Modal>
  );
}

const ESTADOS = [['fuerte', 'Punto fuerte', '#22C55E'], ['intermedio', 'Intermedio', '#F5B54A'], ['debil', 'Punto débil', '#F43F5E']];
const punto = (c, size = 11) => <span aria-hidden="true" style={{ width: size, height: size, borderRadius: 999, background: c, display: 'inline-block', flexShrink: 0 }} />;

// Tres botones: tocar uno lo marca; volver a tocarlo lo deja sin marcar
function BotonesEstado({ cat }) {
  const { state, commit } = useGym();
  const act = state.diana.estados[cat] || 'none';
  const poner = (est) => commit((prev) => {
    const e = { ...prev.diana.estados };
    if (est === 'none') delete e[cat]; else e[cat] = est;
    return { ...prev, diana: { ...prev.diana, estados: e } };
  });
  return (
    <div style={{ display: 'flex', gap: 6 }} onClick={(e) => e.stopPropagation()}>
      {ESTADOS.map((b) => <Chip key={b[0]} active={act === b[0]} accent={b[2]} onClick={() => poner(act === b[0] ? 'none' : b[0])} style={{ flex: 1, textAlign: 'center', padding: '11px 4px', fontSize: 13.5 }}>{b[1]}</Chip>)}
    </div>
  );
}

// Lo que los datos dicen de los músculos que no has marcado. Tú decides.
function Propuestas() {
  const { state, commit, commitDeshacible } = useGym();
  const vistas = state.meta.dianaPropVisto || {};
  const todas = useMemo(() => propuestaDiana(state), [state.days, state.exercises, state.diana.estados, state.musculos]);
  const lista = todas.filter((x) => vistas[x.id] !== x.estado);
  if (!lista.length) return null;
  const poner = (xs) => commitDeshacible((p) => aplicarPropuesta(p, xs), xs.length === 1 ? catInfo(CATS, xs[0].id).label + ' marcado ✓' : xs.length + ' músculos marcados ✓');
  return (
    <Card testid="diana-propuestas" style={{ marginBottom: 14 }}>
      <div style={{ fontWeight: 750, fontSize: 18, letterSpacing: '-0.01em' }}>{lista.length === 1 ? 'Un músculo que puedo marcar' : lista.length + ' músculos que puedo marcar'}</div>
      <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, marginTop: 3 }}>Sale de tus pesos y tus series. Tú decides.</div>
      {lista.map((x) => (
        <div key={x.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderTop: '1px solid var(--line)', marginTop: 6 }}>
          {punto(ESTADO_COLOR[x.estado], 14)}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: T.text, fontWeight: 650, fontSize: 15, lineHeight: 1.25 }}>{catInfo(CATS, x.id).label}: {ESTADO_LABEL[x.estado].toLowerCase()}</div>
            <div className="num" style={{ color: T.muted, fontSize: 13.5, marginTop: 1 }}>{x.porque}</div>
          </div>
          <button onClick={() => poner([x])} aria-label={'Marcar ' + catInfo(CATS, x.id).label} className="btn btn-ghost" style={{ flexShrink: 0 }}>Poner</button>
        </div>
      ))}
      <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
        <button onClick={() => commit((p) => ({ ...p, meta: { ...p.meta, dianaPropVisto: { ...(p.meta.dianaPropVisto || {}), ...Object.fromEntries(lista.map((x) => [x.id, x.estado])) } } }))} className="btn btn-ghost" style={{ flex: 1 }}>Ahora no</button>
        {lista.length > 1 && <button onClick={() => poner(lista)} className="btn btn-primary" style={{ flex: 1.6 }}>Marcar todos</button>}
      </div>
    </Card>
  );
}

// El cuerpo grande y, al lado, el otro lado en pequeño para darle la vuelta
function Mapa({ view, setView, selected, onSelect, colorDe, leyenda }) {
  const otro = view === 'front' ? 'back' : 'front';
  return (
    <div style={{ position: 'relative' }}>
      <div style={{ paddingRight: 74 }}><BodyMap view={view} onSelect={onSelect} selected={selected} colorDe={colorDe} alto={384} /></div>
      <button type="button" onClick={() => setView(otro)} className="font-body" style={{ position: 'absolute', right: 0, bottom: 8, width: 84, padding: '8px 4px 9px', border: 0, borderRadius: 18, background: 'var(--caja2)', color: T.text, fontWeight: 700, fontSize: 13.5, cursor: 'pointer' }}>
        <BodyMap view={otro} colorDe={colorDe} mini alto={130} />
        <span style={{ display: 'block', marginTop: 5 }}>{otro === 'back' ? 'Detrás' : 'Delante'}</span>
      </button>
      <div style={{ position: 'absolute', right: 0, top: 4, display: 'flex', flexDirection: 'column', gap: 9 }}>
        {leyenda.map((x) => <span key={x[0]} className="font-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 7, fontSize: 13, color: T.muted }}>{x[0]}{punto(x[1])}</span>)}
      </div>
    </div>
  );
}

function ElegirDeLaZona({ selected, onSelect }) {
  const { state } = useGym();
  const region = catInfo(CATS, selected).region;
  const ms = region ? musculosDeRegion(state.musculos, region) : [];
  if (ms.length < 2) return null;
  return <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>{ms.map((m) => <Chip key={m.id} active={m.id === selected} accent={m.color} onClick={() => onSelect(m.id)} style={{ padding: '7px 12px' }}>{m.label}</Chip>)}</div>;
}

function MisPuntos({ view, setView, selected, setSelected }) {
  const { state, commit } = useGym();
  const [abierto, setAbierto] = useState(null);
  const prog = useMemo(() => muscleProgress(state), [state.days, state.exercises]);
  const estados = state.diana.estados;
  const titulos = state.diana.titulos;
  const setTitulo = (cat, txt) => commit((prev) => ({ ...prev, diana: { ...prev.diana, titulos: { ...prev.diana.titulos, [cat]: txt } } }), { key: 'diana:' + cat });
  const p = prog[selected];
  const estSel = estados[selected] || 'none';
  let aviso = null;
  if (p && p.pct !== null) {
    if (estSel === 'debil' && p.pct >= 95) aviso = 'Lo tienes como débil, pero va al ' + Math.round(p.pct) + ' % de sus objetivos. Tú decides si lo cambias.';
    if (estSel === 'fuerte' && p.pct < 60) aviso = 'Lo tienes como fuerte, pero va al ' + Math.round(p.pct) + ' % de sus objetivos. Tú decides si lo cambias.';
  }
  const grupos = [['debil', 'Puntos débiles'], ['intermedio', 'Puntos intermedios'], ['fuerte', 'Puntos fuertes'], ['none', 'Sin marcar']];
  return (
    <>
      <Card style={{ marginBottom: 14 }}>
        <Mapa view={view} setView={setView} selected={selected} onSelect={setSelected} leyenda={[['Fuerte', ESTADO_COLOR.fuerte], ['Intermedio', ESTADO_COLOR.intermedio], ['Débil', ESTADO_COLOR.debil], ['Sin marcar', COLOR_SIN_MARCAR]]} />
        <div data-testid="diana-panel" style={{ borderTop: '1px solid var(--line)', marginTop: 12, paddingTop: 14 }}>
          <div className="font-body" style={{ color: T.text, fontWeight: 750, fontSize: 19, marginBottom: 10, letterSpacing: '-0.01em' }}>{catInfo(CATS, selected).label}</div>
          <ElegirDeLaZona selected={selected} onSelect={setSelected} />
          <BotonesEstado cat={selected} />
          {!catInfo(CATS, selected).region && <div className="font-body" style={{ color: T.muted, fontSize: 13.5, marginTop: 10 }}>No tiene zona en el mapa: se marca desde aquí o desde la lista.</div>}
          {p && p.pct !== null
            ? <div style={{ marginTop: 14 }}><div className="font-body num" style={{ display: 'flex', justifyContent: 'space-between', gap: 10, color: T.muted, fontSize: 14, marginBottom: 6 }}><span>Hacia tus objetivos</span><span><b style={{ color: T.text }}>{Math.round(p.pct)} %</b>, faltan {fmt(p.falta)} kg de media</span></div><Bar pct={p.pct} color={estSel === 'none' ? 'var(--ac)' : ESTADO_COLOR[estSel]} height={9} /></div>
            : <div className="font-body" style={{ color: T.muted, fontSize: 14, marginTop: 12 }}>Sin objetivos de peso en sus ejercicios.</div>}
          {aviso && <div className="font-body" style={{ marginTop: 10, fontSize: 14, color: '#F5B54A', lineHeight: 1.45 }}>{aviso}</div>}
          <Label style={{ marginTop: 14 }}>Título corto (opcional)</Label>
          <input type="text" maxLength={40} value={titulos[selected] || ''} onChange={(e) => setTitulo(selected, e.target.value)} placeholder="ej. Deltoides redondo" className="font-body inp" style={{ fontSize: 14.5 }} />
        </div>
      </Card>

      <Propuestas />

      {grupos.map((g) => {
        const lista = CAT_IDS.filter((k) => (estados[k] || 'none') === g[0]);
        if (!lista.length) return null;
        const col = g[0] === 'none' ? COLOR_SIN_MARCAR : ESTADO_COLOR[g[0]];
        return (
          <div key={g[0]} style={{ marginBottom: 16 }}>
            <div className="font-body" style={{ display: 'flex', alignItems: 'center', gap: 8, color: T.text, fontWeight: 700, fontSize: 15, marginBottom: 8 }}>{punto(col)}<span>{g[1]} ({lista.length})</span></div>
            <div className="card" style={{ padding: '2px 14px' }}>
              {lista.map((k, i) => {
                const ver = abierto === k;
                const q = prog[k];
                return (
                  <div key={k} data-testid={'diana-' + k} style={{ borderTop: i ? '1px solid var(--line)' : 0 }}>
                    <button type="button" data-testid={'diana-fila-' + k} aria-expanded={ver} onClick={() => { setSelected(k); setAbierto(ver ? null : k); }} className="tocable font-body" style={{ background: 'none', padding: '13px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <span style={{ display: 'block', color: T.text, fontWeight: 650, fontSize: 15.5, lineHeight: 1.25 }}>{catInfo(CATS, k).label}</span>
                        {titulos[k] ? <span style={{ display: 'block', color: T.muted, fontSize: 13.5, marginTop: 1 }}>{titulos[k]}</span> : null}
                      </span>
                      {q && q.pct !== null && <><span style={{ width: 64 }}><Bar pct={q.pct} color={col} height={7} /></span><b className="num" style={{ color: T.text, fontSize: 14, width: 44, textAlign: 'right' }}>{Math.round(q.pct)} %</b></>}
                      <Icono n="abajo" size={16} style={{ color: 'var(--dim)', transform: ver ? 'rotate(180deg)' : 'none' }} />
                    </button>
                    {ver && <div style={{ paddingBottom: 14 }}><BotonesEstado cat={k} /></div>}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
    </>
  );
}

/* ---------- Series de la semana: lo que llevas frente a lo que marca tu rutina ---------- */
const MEDIO = '#1F8A7D', LLENO = '#5EE6A5', NADA = '#3E5650', SIN = '#24352F';
export function colorSeries(x) {
  if (!x || (!x.plan && !x.hechas)) return SIN;
  const r = x.plan ? x.hechas / x.plan : 1;
  return r >= 1 ? LLENO : r >= 0.5 ? 'var(--ac)' : r > 0 ? MEDIO : NADA;
}

function SeriesSemana({ view, setView, selected, setSelected }) {
  const { state } = useGym();
  const datos = useMemo(() => seriesDeLaSemana(state, new Date()), [state.exercises, state.days, state.entrenosHechos, state.elegido]);
  const gym = gimnasioDe(state, ymd(new Date())); // con dos gimnasios, el plan es el de la rutina de hoy
  const colorDe = useMemo(() => (id) => { const c = colorSeries(datos[id]); return c === 'var(--ac)' ? T.cyan : c; }, [datos]);
  const x = datos[selected] || { hechas: 0, plan: 0 };
  const suyos = activeExerciseIds(state, gym).filter((id) => state.exercises[id].cat === selected);
  const filas = CAT_IDS.filter((k) => datos[k] && (datos[k].plan || datos[k].hechas)).sort((a, b) => (datos[b].plan - datos[b].hechas) - (datos[a].plan - datos[a].hechas) || datos[b].plan - datos[a].plan);
  const total = filas.reduce((a, k) => ({ h: a.h + datos[k].hechas, p: a.p + Math.max(datos[k].plan, datos[k].hechas) }), { h: 0, p: 0 });
  return (
    <>
      <Card style={{ marginBottom: 14 }} testid="diana-series">
        <div className="num" style={{ fontWeight: 780, fontSize: 24, letterSpacing: '-0.02em', color: T.text }}>{total.h} de {total.p} series</div>
        <div style={{ color: T.muted, fontSize: 14, marginBottom: 8 }}>hechas esta semana, de lunes a domingo{gym ? '. El total es el de la rutina de ' + nombreGim(state, gym) : ''}</div>
        <Mapa view={view} setView={setView} selected={selected} onSelect={setSelected} colorDe={colorDe} leyenda={[['Hecho', LLENO], ['Más de la mitad', T.cyan], ['Empezado', MEDIO], ['Pendiente', NADA]]} />
        <div data-testid="diana-panel" style={{ borderTop: '1px solid var(--line)', marginTop: 12, paddingTop: 14 }}>
          <div className="num" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}><span style={{ color: T.text, fontWeight: 750, fontSize: 19, letterSpacing: '-0.01em' }}>{catInfo(CATS, selected).label}</span><span style={{ color: T.muted, fontSize: 15 }}><b style={{ color: T.text }}>{x.hechas}</b> de {x.plan}</span></div>
          <div style={{ margin: '10px 0' }}><Bar pct={x.plan ? (x.hechas / x.plan) * 100 : x.hechas ? 100 : 0} color={colorSeries(x)} height={9} /></div>
          <ElegirDeLaZona selected={selected} onSelect={setSelected} />
          {suyos.map((id) => (
            <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '7px 0' }}>
              <EjMini id={id} size={42} /><span style={{ flex: 1, color: T.text, fontSize: 14.5, fontWeight: 600, lineHeight: 1.25 }}>{nombreDe(state, id)}</span><span className="num" style={{ color: T.muted, fontSize: 14 }}>{seriesDe(state.exercises[id])} series</span>
            </div>
          ))}
          {!suyos.length && <div style={{ color: T.muted, fontSize: 14 }}>Ningún ejercicio de tu rutina lo trabaja.</div>}
        </div>
      </Card>
      <Card style={{ marginBottom: 16, padding: '6px 14px' }}>
        {filas.map((k, i) => {
          const f = datos[k];
          return (
            <button key={k} type="button" onClick={() => setSelected(k)} className="tocable font-body" style={{ background: 'none', padding: '12px 0', borderTop: i ? '1px solid var(--line)' : 0, display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ flex: 1, minWidth: 0, color: T.text, fontWeight: 650, fontSize: 15 }}>{catInfo(CATS, k).label}</span>
              <span style={{ width: 92 }}><Bar pct={f.plan ? (f.hechas / f.plan) * 100 : 100} color={colorSeries(f)} height={8} /></span>
              <span className="num" style={{ color: T.muted, fontSize: 14, width: 46, textAlign: 'right' }}><b style={{ color: T.text }}>{f.hechas}</b> / {f.plan}</span>
            </button>
          );
        })}
      </Card>
    </>
  );
}

export function DianaFisicaTab() {
  const { state } = useGym();
  const [modo, setModo] = useState('puntos');
  const [view, setView] = useState('front');
  const [selectedRaw, setSelected] = useState('hombro');
  const [editando, setEditando] = useState(false);
  const selected = CATS[selectedRaw] ? selectedRaw : (CATS.hombro ? 'hombro' : CAT_IDS[0]);
  const Vista = modo === 'series' ? SeriesSemana : MisPuntos;
  const debiles = Object.values(state.diana.estados).filter((x) => x === 'debil').length;
  return (
    <div>
      <Segmentos opciones={[['puntos', 'Mis puntos'], ['series', 'Series de la semana']]} valor={modo} onChange={setModo} testid="diana-modo" />
      {editando && <EditorMusculosModal onClose={() => setEditando(false)} />}
      <Vista view={view} setView={setView} selected={selected} setSelected={setSelected} />
      {modo === 'puntos' && (
        <>
          <div className="font-body" style={{ color: T.text, fontWeight: 750, fontSize: 19, letterSpacing: '-0.015em', margin: '6px 0 10px' }}>{debiles === 1 ? 'Cómo mejorar tu punto débil' : 'Cómo mejorar tus puntos débiles'}</div>
          <ConsejosDianaCard />
        </>
      )}
      <button onClick={() => setEditando(true)} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 4, marginBottom: 6 }}>Crear, renombrar o quitar músculos</button>
    </div>
  );
}
