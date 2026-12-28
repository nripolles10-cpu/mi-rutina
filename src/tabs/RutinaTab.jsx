import React, { useState, useEffect } from 'react';
import { Banner, Card, Chip, DescansoPicker, Label, MiniBtn, NumField, TextField, useGym } from '../components/ui.jsx';
import { DESCANSO_APROX_DEFECTO, DESCANSO_CALENTAMIENTO_DEFECTO, DESCANSO_LADOS_DEFECTO, DESCANSO_SERIES_DEFECTO, minutosDelDia, textoDescanso } from '../utils/descanso.js';
import { CATS, CAT_IDS, SET_TYPES, TIPOS_SIN_SERIE, catInfo } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { Native } from '../native/index.js';
import { fmt, fmtDateShort, parseNum, ymd } from '../utils/format.js';
import { nombreDe, vezDe } from '../utils/nombres.js';
import { DIAS_CORTOS, DIAS_LARGOS } from '../utils/cardio.js';
import { computeScore, effectiveCount, ensureStruct, latestSerie1, serieUno } from '../utils/training.js';
import { EntrenoVivoModal } from '../components/EntrenoVivo.jsx';
import { HistorialEjercicioModal, SugerenciaProgresion } from '../components/HistorialEjercicio.jsx';
import { BotonesSemana } from '../components/AutoEntreno.jsx';
import { AnadirGimnasio, BarraGimnasios, CopiarDeOtro, NombreGim } from '../components/Gimnasios.jsx';
import { EjMini } from '../components/EjMini.jsx';
import { Icono } from '../components/Icono.jsx';
import { IMG_PORTADAS, imagenesMaterial, portadaDe } from '../data/imagenes.js';
import { idSegunLado } from '../data/ejercicios.js';
import { fotoDeEjercicio } from '../components/EjMini.jsx';
import { ElegirFoto } from '../components/ElegirFoto.jsx';
import { Foto } from '../components/Foto.jsx';
import { ElegirEjercicio } from '../components/ElegirEjercicio.jsx';
import { autoDe, diaDeLaFecha, estaMontando, registroDe, saltadoHoy, tocadoHoy } from '../utils/auto.js';
import { TEXTO_ORIGEN, indicePrincipal, pasoDe, pesoReps, rangoDe, saltoDe, sugerenciaProgresion } from '../utils/progresion.js';
import { estadoRegistroHoy, semanaDescarga, serieAzul, pesoAzul } from '../utils/entreno.js';
import { ladoInicioDe, pasosUnilateral } from '../utils/lados.js';
import { diaPropuesto, diasDe, gimDe, gimnasioDe, hayGimnasios, nombreGim } from '../utils/gimnasios.js';

/* =========================================================================
   SECCIÓN 7 · PESTAÑAS
   Entreno (Rutina · Cardio · Movilidad) · Progreso · Comida · Diana · Recursos · Ajustes
   ========================================================================= */

/* =========================================================================
   EJERCICIOS ALTERNOS (una semana uno, otra semana el otro)
   Dos ejercicios del mismo día se unen en UN solo bloque con dos pestañas. Cada uno conserva lo suyo
   (series, pesos, objetivo, técnica, comentarios, historial). Tú eliges cuál toca tocando la pestaña:
   nunca cambia solo.
   Dónde se guarda: dentro de cada día, en day.alternos = [{ a, b, activo }]. Los ejercicios no cambian
   y no se toca ninguna clave de localStorage. Los días antiguos, sin ese campo, funcionan igual.
   ========================================================================= */

// Pares válidos de un día: los dos ejercicios existen, están en el día y ninguno está en dos pares.
export function paresValidos(day, exercises) {
  const ids = (day && day.ids) || [];
  const usados = {};
  const out = [];
  ((day && day.alternos) || []).forEach((p) => {
    if (!p || p.a === p.b || usados[p.a] || usados[p.b]) return;
    if (ids.indexOf(p.a) === -1 || ids.indexOf(p.b) === -1 || !exercises[p.a] || !exercises[p.b]) return;
    usados[p.a] = true; usados[p.b] = true;
    out.push({ a: p.a, b: p.b, activo: p.activo === p.b ? p.b : p.a });
  });
  return out;
}

// Devuelve el par al que pertenece un ejercicio (o null)
export function parDe(pares, id) {
  for (let i = 0; i < pares.length; i++) { if (pares[i].a === id || pares[i].b === id) return pares[i]; }
  return null;
}

// Bloques visibles de un día: un ejercicio suelto, o un par (que se pinta una sola vez, en el sitio del principal)
export function bloquesDelDia(day, exercises) {
  const pares = paresValidos(day, exercises);
  const secundarios = {};
  pares.forEach((p) => { secundarios[p.b] = true; });
  const out = [];
  ((day && day.ids) || []).forEach((id) => {
    if (secundarios[id]) return;
    out.push({ id: id, par: parDe(pares, id) });
  });
  return out;
}

// Vuelve a la lista de ids del día: el alterno va justo detrás de su principal
export function idsDesdeBloques(bloques) {
  const ids = [];
  bloques.forEach((b) => { ids.push(b.id); if (b.par) ids.push(b.par.b); });
  return ids;
}

/* Opción de edición dentro de cada ejercicio: unirlo con otro, crear uno nuevo para alternar, o separarlos */
export function AlternoPicker({ day, id }) {
  const { state, updateDay, anadirDeCatalogo, showToast } = useGym();
  const [eligiendo, setEligiendo] = useState(false);
  const [pend, setPend] = useState(null); // ejercicio nuevo que se acaba de crear y falta unir

  const pares = paresValidos(day, state.exercises);
  const par = parDe(pares, id);
  const otroId = par ? (par.a === id ? par.b : par.a) : null;
  const otro = otroId ? state.exercises[otroId] : null;
  // Une `otro` con este ejercicio: queda justo detrás y este es el que se ve al principio
  const unir = (otroEj) => {
    const sin = day.ids.filter((i) => i !== otroEj);
    const pos = sin.indexOf(id);
    const ids = sin.slice(0, pos + 1).concat([otroEj]).concat(sin.slice(pos + 1));
    updateDay(day.id, { ids: ids, alternos: pares.concat([{ a: id, b: otroEj, activo: id }]) });
    showToast('Ejercicio alterno añadido ✓');
  };

  // Al crear un ejercicio nuevo, en cuanto aparece en el día se une a este
  useEffect(() => {
    if (!pend) return;
    const nuevo = day.ids.find((i) => pend.idsAntes.indexOf(i) === -1);
    if (!nuevo) return;
    unir(nuevo);
    setPend(null);
  }, [day.ids, pend]);

  const separar = () => {
    updateDay(day.id, { alternos: pares.filter((p) => !(p.a === par.a && p.b === par.b)) });
    showToast('Ejercicios separados');
  };

  if (par) {
    return (
      <div>
        <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.5 }}>
          Alterna con <b style={{ color: T.text }}>{otro ? otro.name : '…'}</b>. Toca las dos pestañas de arriba del bloque para elegir cuál haces esta semana. Cada uno guarda sus propias series, pesos, objetivo y comentarios.
        </div>
        <button onClick={separar} className="font-body btn btn-ghost" style={{ marginTop: 8, padding: '8px 12px', fontSize: 13 }}>Separar (dejarlos como dos ejercicios)</button>
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <button onClick={() => setEligiendo(true)} className="font-body btn btn-ghost" style={{ padding: '9px 12px', fontSize: 13.5 }}><Icono n="unir" size={17} />Crear un ejercicio alterno</button>
      {eligiendo && <ElegirEjercicio titulo="Ejercicio alterno" boton="Añadir alterno" dayId={day.id} catInicial={state.exercises[id] ? state.exercises[id].cat : undefined} onElegir={(e) => { setPend({ idsAntes: day.ids.slice() }); anadirDeCatalogo(day.id, e); setEligiendo(false); }} onClose={() => setEligiendo(false)} />}
    </div>
  );
}

/* Bloque de dos ejercicios alternos: pestañas arriba y debajo el ejercicio elegido, con todo lo suyo */
export function AlternoCard({ day, par }) {
  const { state, updateDay } = useGym();
  const ex = state.exercises;
  const activoId = par.activo === par.b ? par.b : par.a;
  const cambiar = (id) => {
    if (id === activoId) return;
    updateDay(day.id, { alternos: paresValidos(day, ex).map((p) => (p.a === par.a && p.b === par.b ? { ...p, activo: id } : p)) });
  };
  return (
    <div className="card" style={{ marginBottom: 12, padding: 0, overflow: 'hidden' }}>
      <div style={{ padding: '12px 12px 10px' }}>
        <div className="font-body" style={{ color: T.muted, fontSize: 13, marginBottom: 8 }}>Alternas cada semana. Toca el que haces esta.</div>
        <div style={{ display: 'flex', gap: 8 }}>
          {[par.a, par.b].map((id) => {
            const e = ex[id];
            const c = catInfo(CATS, e.cat).color;
            const on = id === activoId;
            return (
              <button key={id} onClick={() => cambiar(id)} className="font-body" style={{
                flex: 1, minWidth: 0, textAlign: 'left', padding: '9px 10px', borderRadius: 12, cursor: 'pointer',
                border: '1.5px solid ' + (on ? c : 'var(--line2)'), background: on ? c + '2E' : 'var(--caja2)',
                boxShadow: on ? '0 0 14px ' + c + '40' : 'none',
              }}>
                <div style={{ color: '#FFFFFF', fontWeight: 700, fontSize: 13, lineHeight: 1.25 }}>{nombreDe(state, id)}</div>
                <div style={{ color: on ? c : T.muted, fontSize: 13, marginTop: 2, fontWeight: on ? 700 : 500 }}>{catInfo(CATS, e.cat).label}{on ? ' · esta semana' : ''}</div>
              </button>
            );
          })}
        </div>
      </div>
      <ExerciseCard key={activoId} id={activoId} dayId={day.id} embedded />
    </div>
  );
}

/* =========================================================================
   SERIES: selector de tipo (emoticono + color) y huecos según el tipo
   ========================================================================= */

export function SetTypeSelect({ value, onChange }) {
  const t = SET_TYPES[value] || SET_TYPES.top;
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className="font-body set-select"
      style={{ borderColor: t.color + 'AA', color: '#FFFFFF', background: t.color + '26' }}>
      {Object.keys(SET_TYPES).map((k) => (
        <option key={k} value={k} style={{ background: '#13221F', color: '#F4F8F6' }}>{SET_TYPES[k].label}</option>
      ))}
    </select>
  );
}

// Número grande con − y + a los lados; también se puede escribir encima
function Ajuste({ etiqueta, unidad, value, onChange, paso, azul, onConfirm, min = 0 }) {
  const mover = (d) => {
    const v = Math.max(min, Math.round(((typeof value === 'number' ? value : 0) + d) * 100) / 100);
    onChange(v);
    if (onConfirm) onConfirm();
    Native.vibrate(12);
  };
  const b = { width: 44, height: 52, border: 0, background: 'transparent', color: 'var(--text)', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: 0, flexShrink: 0 };
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', background: azul ? 'rgba(var(--ac-rgb),0.17)' : 'var(--caja2)', borderRadius: 16 }}>
        <button type="button" onClick={() => mover(-paso)} aria-label={'Bajar ' + etiqueta} style={b}><Icono n="restar" size={20} grosor={2.2} /></button>
        <NumField forceEditable plano value={value} onChange={onChange} placeholder={unidad} w="100%" azul={azul} onBlur={onConfirm} />
        <button type="button" onClick={() => mover(paso)} aria-label={'Subir ' + etiqueta} style={b}><Icono n="sumar" size={20} grosor={2.2} /></button>
      </div>
      <div style={{ color: 'var(--muted)', fontSize: 13, textAlign: 'center', marginTop: 4 }}>{unidad}</div>
    </div>
  );
}

export function SetRow({ s, idx, onPatch, onRemove, canRemove, editMode, azul = false, onConfirm, pasos = null, pesoAzulSerie = false, onPeso, paso = 2.5 }) {
  const tandas = s.tandas || [];
  const drops = s.drops || [];
  const setDrop = (i, patch) => onPatch({ drops: drops.map((d, k) => (k === i ? { ...d, ...patch } : d)) });
  const small = { color: T.muted, fontSize: 13 };

  return (
    <div style={{ paddingTop: idx ? 14 : 0, borderTop: idx ? '1px solid var(--line)' : 0 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 15, flexShrink: 0, width: 62 }}>Serie {idx + 1}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <SetTypeSelect value={s.tipo} onChange={(v) => onPatch({ tipo: v })} />
        </div>
        {editMode && canRemove && <MiniBtn title="Quitar esta serie" onClick={onRemove}>✕</MiniBtn>}
      </div>

      {pasos && (
        <div role="list" aria-label={'Orden de la serie ' + (idx + 1)} style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 10, flexWrap: 'wrap' }}>
          {pasos.map((p, k) => (
            <React.Fragment key={k}>
              {k > 0 && <span aria-hidden="true" className="font-body" style={{ color: T.muted, fontWeight: 700 }}>→</span>}
              <span role="listitem" className="font-body" style={{ padding: '6px 10px', borderRadius: 10, fontSize: 13.5, fontWeight: 700, color: k === 0 ? '#06201B' : '#EDE9FE',
                background: k === 0 ? T.cyan : 'rgba(167,139,250,0.35)', border: '1px solid ' + (k === 0 ? T.cyan : 'rgba(167,139,250,0.6)') }}>
                Serie {idx + 1} · {p.texto}
              </span>
            </React.Fragment>
          ))}
        </div>
      )}

      {s.tipo === 'rp' && (
        <div style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span className="font-body" style={small}>Peso fijo</span>
            <NumField forceEditable value={s.weight} onChange={onPeso || ((v) => onPatch({ weight: v }))} placeholder="kg" w={60} azul={pesoAzulSerie} />
            <span className="font-body" style={small}>kg</span>
            <span style={{ flex: 1 }} />
            <span className="font-body" style={small}>Tandas</span>
            <MiniBtn title="Menos tandas" disabled={tandas.length <= 2} onClick={() => onPatch({ tandas: tandas.slice(0, -1) })}>−</MiniBtn>
            <span className="font-display" style={{ color: '#FFFFFF', fontWeight: 700, fontSize: 20, minWidth: 18, textAlign: 'center' }}>{tandas.length}</span>
            <MiniBtn title="Más tandas" disabled={tandas.length >= 8} onClick={() => onPatch({ tandas: tandas.concat([null]) })}>+</MiniBtn>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 10 }}>
            {tandas.map((r, i) => (
              <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                <span className="font-body" style={{ color: T.dim, fontSize: 13 }}>Tanda {i + 1}</span>
                <NumField forceEditable value={r} onChange={(v) => onPatch({ tandas: tandas.map((x, k) => (k === i ? v : x)) })} placeholder="reps" w={54} azul={azul} onBlur={onConfirm} />
              </div>
            ))}
          </div>
        </div>
      )}

      {s.tipo === 'drop' && (
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 8 }}>
          {drops.map((d, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="font-body" style={{ ...small, width: 82, flexShrink: 0 }}>{i === 0 ? 'Serie base' : 'Descenso ' + i}</span>
              <NumField forceEditable value={d.reps} onChange={(v) => setDrop(i, { reps: v })} placeholder="reps" w={52} azul={azul} onBlur={onConfirm} />
              <span className="font-body" style={small}>×</span>
              <NumField forceEditable value={d.weight} onChange={(v) => setDrop(i, { weight: v })} placeholder="kg" w={58} onBlur={onConfirm} />
              <span className="font-body" style={small}>kg</span>
            </div>
          ))}
          <div style={{ display: 'flex', gap: 8 }}>
            <button disabled={drops.length <= 2} onClick={() => onPatch({ drops: drops.slice(0, -1) })} className="font-body btn btn-ghost" style={{ flex: 1, padding: '8px', fontSize: 13 }}><Icono n="restar" size={16} />Quitar descenso</button>
            <button disabled={drops.length >= 8} onClick={() => onPatch({ drops: drops.concat([{ weight: null, reps: null }]) })} className="font-body btn btn-ghost" style={{ flex: 1, padding: '8px', fontSize: 13 }}><Icono n="sumar" size={16} />Añadir descenso</button>
          </div>
        </div>
      )}

      {s.tipo !== 'rp' && s.tipo !== 'drop' && (
        <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
          <Ajuste etiqueta={'repeticiones de la serie ' + (idx + 1)} unidad="reps" value={s.reps} paso={1} azul={azul} onChange={(v) => onPatch({ reps: v })} onConfirm={onConfirm} />
          <Ajuste etiqueta={'peso de la serie ' + (idx + 1)} unidad="kg" value={s.weight} paso={paso} azul={pesoAzulSerie} onChange={onPeso || ((v) => onPatch({ weight: v }))} />
        </div>
      )}

      <input type="text" placeholder="(nota de esta serie)" value={s.nota || ''} onChange={(e) => onPatch({ nota: e.target.value || null })}
        className="font-body inp" style={{ marginTop: 8, fontSize: 14, padding: '10px 12px' }} />
    </div>
  );
}

/* =========================================================================
   TARJETA DE EJERCICIO
   `embedded` = la tarjeta va dentro de un bloque de ejercicios alternos (sin marco propio)
   ========================================================================= */

/* Botones rápidos para un tiempo de descanso. Si `conGeneral`, un botón deja el valor del general. */
export function RapidosDescanso({ valor, opciones, onChange, conGeneral = null, textoGeneral = '' }) {
  const v = valor === null || valor === undefined ? null : Number(valor);
  // El valor guardado siempre aparece, aunque no sea uno de los botones rápidos
  const lista = v === null || opciones.indexOf(v) !== -1 ? opciones : opciones.concat([v]).sort((a, b) => a - b);
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
      {conGeneral !== null && <Chip active={v === null} onClick={() => onChange(null)} style={{ padding: '6px 12px', fontSize: 13 }}>{textoGeneral}</Chip>}
      {lista.map((o) => (
        <Chip key={o} active={v === o} onClick={() => onChange(o)} style={{ padding: '6px 12px', fontSize: 13 }}>{textoDescanso(o)}</Chip>
      ))}
    </div>
  );
}

// Bloque con número y título para ordenar la edición del ejercicio por partes
function Seccion({ num, titulo, children }) {
  return (
    <div style={{ padding: 12, borderRadius: 18, background: 'rgba(0,0,0,0.24)' }}>
      <div className="font-body" style={{ display: 'flex', alignItems: 'center', gap: 8, color: T.text, fontWeight: 700, fontSize: 15, marginBottom: 10 }}>
        {num && <span aria-hidden="true" style={{ width: 22, height: 22, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, background: 'rgba(var(--ac-rgb),0.22)', border: '1px solid ' + T.cyan, color: T.cyan, fontSize: 13, fontWeight: 700 }}>{num}</span>}
        <span>{titulo}</span>
      </div>
      {children}
    </div>
  );
}

// Botón grande bilateral / unilateral (la "casilla" de cada ejercicio)
function LadoBoton({ activo, onClick, titulo, texto }) {
  return (
    <button type="button" role="radio" aria-checked={activo} onClick={onClick} className="font-body"
      style={{ padding: '12px 10px', borderRadius: 14, cursor: 'pointer', textAlign: 'left', minHeight: 66, color: T.text,
        border: '2px solid ' + (activo ? T.cyan : 'var(--line2)'),
        background: activo ? 'rgba(var(--ac-rgb),0.2)' : 'var(--caja2)' }}>
      <div style={{ fontSize: 14, fontWeight: 700 }}>{titulo}{activo ? ' ✓' : ''}</div>
      <div style={{ color: T.muted, fontSize: 13, marginTop: 3, lineHeight: 1.35 }}>{texto}</div>
    </button>
  );
}

/* Cuándo te aviso de subir el peso y de cuánto en cuánto: se deduce solo (tipo de ejercicio, tus notas y tus pesos) y se puede fijar */
function RangoSubida({ id }) {
  const { state, updateExercise } = useGym();
  const ex = state.exercises[id];
  const r = rangoDe(ex);
  const p = ex.prog || {};
  const ref = pesoReps(ex.currentSets[indicePrincipal(ex.currentSets)]).peso || 0;
  const inc = Math.round(saltoDe(ex, ref) * 100) / 100;
  const poner = (patch) => {
    const n = { min: p.min ?? r.min, max: p.max ?? r.max, ...(p.inc ? { inc: p.inc } : {}), ...patch };
    if (n.max < n.min) { if ('min' in patch) n.max = n.min; else n.min = n.max; }
    updateExercise(id, { prog: n }, 'ex:' + id + ':prog');
  };
  const campo = (etq, valor, fn) => (
    <div style={{ flex: 1, minWidth: 0 }}><Label>{etq}</Label><NumField forceEditable w="100%" value={valor} onChange={(v) => { if (v !== null && v > 0) fn(v); }} /></div>
  );
  return (
    <div data-testid={'rango-' + id}>
      <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, marginBottom: 10 }}>Cuando llegues a {r.max} reps te propongo subir ({TEXTO_ORIGEN[r.origen]}).</div>
      <div style={{ display: 'flex', gap: 8 }}>
        {campo('Reps mín.', r.min, (v) => poner({ min: Math.round(v) }))}
        {campo('Reps máx.', r.max, (v) => poner({ max: Math.round(v) }))}
        {campo('Subir (kg)', inc, (v) => poner({ inc: v }))}
      </div>
      {ex.prog && <button onClick={() => updateExercise(id, { prog: undefined })} className="btn btn-ghost" style={{ width: '100%', marginTop: 10 }}>Volver a automático</button>}
    </div>
  );
}

/* Qué ha pasado hoy con este ejercicio. Con el registro automático no hay que guardar nada */
function EstadoHoy({ id, dayId, est, mc }) {
  const { state, saveEntry, confirmarSerie, alternarSaltado } = useGym();
  const ex = state.exercises[id];
  const hoyK = ymd(new Date());
  const nSeries = ex.currentSets.length;
  if (!autoDe(state).activo) {
    const off = est.yaGuardado || !est.listo;
    return (
      <div style={{ marginTop: 14 }}>
        <button onClick={() => saveEntry(id)} disabled={off} className="font-body btn" style={{ width: '100%', background: off ? 'var(--caja2)' : mc, color: off ? T.muted : '#06201B' }}>
          {est.yaGuardado ? 'Guardado hoy. Cambia algo para volver a guardar' : est.listo ? 'Guardar registro de hoy' : 'Guardar (faltan ' + est.pendientes.length + (est.pendientes.length === 1 ? ' serie' : ' series') + ' en azul)'}
        </button>
        {!est.listo && <button onClick={() => ex.currentSets.forEach((_, i) => confirmarSerie(id, i))} className="btn btn-ghost" style={{ width: '100%', marginTop: 8 }}>Igual que siempre: marcar todas</button>}
      </div>
    );
  }
  const saltado = saltadoHoy(ex, hoyK);
  const reg = registroDe(ex, hoyK);
  const tocado = tocadoHoy(ex, hoyK);
  const hechas = nSeries - est.pendientes.length;
  if (saltado) {
    return (
      <div data-testid={'estado-' + id} style={{ marginTop: 14, display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ flex: 1, color: T.muted, fontSize: 14.5 }}>Hoy no lo has hecho. No se guarda.</span>
        <button onClick={() => alternarSaltado(id)} className="btn btn-ghost">Sí lo he hecho</button>
      </div>
    );
  }
  const toca = diaDeLaFecha(state, hoyK);
  const suelto = tocado && !reg && !(toca && toca.id === dayId);
  return (
    <div data-testid={'estado-' + id} style={{ marginTop: 14 }}>
      {(reg || tocado) && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: suelto ? T.muted : '#5EE6A5', fontWeight: 650, fontSize: 14.5, lineHeight: 1.4, marginBottom: 10 }}>
          {!suelto && <Icono n="check" size={19} grosor={2.5} />}
          <span>{reg ? 'Guardado hoy ✓' : suelto ? 'Cambia otro ejercicio de este día y lo apunto como entreno de hoy.' : 'Guardando…'}</span>
        </div>
      )}
      <div style={{ display: 'flex', gap: 8 }}>
        {hechas < nSeries && !reg && <button onClick={() => ex.currentSets.forEach((_, i) => confirmarSerie(id, i))} className="btn btn-ghost" style={{ flex: 1.3 }}>Igual que siempre</button>}
        <button onClick={() => alternarSaltado(id)} className="btn btn-ghost" style={{ flex: 1, color: T.muted }}>{reg ? 'No lo he hecho' : 'Hoy no lo hago'}</button>
      </div>
    </div>
  );
}

export function ExerciseCard({ id, dayId, embedded }) {
  const { state, updateExercise, updateDay, confirmarSerie, actualizarPeso, suggestObjetivo, removeFromDay, addSerie, removeSerieAt, askConfirm, fotos, setFoto, delFoto, showToast, cambiarPorOtro, duplicarEjercicio } = useGym();
  const [cambiando, setCambiando] = useState(false);
  const [open, setOpen] = useState(false);
  const [verHistorial, setVerHistorial] = useState(false);
  const [mas, setMas] = useState(false);
  const [fotoOcupada, setFotoOcupada] = useState(false);
  const [eligiendoFoto, setEligiendoFoto] = useState(false);
  const ex = state.exercises[id];
  if (!ex) return null;

  const editMode = state.meta.editMode;
  const day = dayId ? (state.days || []).find((d) => d.id === dayId) : null;
  // Posición del bloque (un ejercicio suelto o un par de alternos) para ordenarlo en el día
  const bloques = day ? bloquesDelDia(day, state.exercises) : [];
  const posBloque = bloques.findIndex((b) => b.id === id || (b.par && (b.par.a === id || b.par.b === id)));
  const isFirst = posBloque <= 0;
  const isLast = posBloque === -1 || posBloque === bloques.length - 1;
  const par = day ? parDe(paresValidos(day, state.exercises), id) : null;
  const uni = ex.lado === 'unilateral';
  const hoyK = ymd(new Date());
  const est = estadoRegistroHoy(ex, hoyK);
  const general = state.preferencias || {};

  // Lleva el bloque a la posición indicada (0 = arriba del todo)
  const moverA = (nueva) => {
    if (!day || posBloque === -1) return;
    const dest = Math.max(0, Math.min(bloques.length - 1, nueva));
    if (dest === posBloque) return;
    const nuevos = bloques.slice();
    const [b] = nuevos.splice(posBloque, 1);
    nuevos.splice(dest, 0, b);
    updateDay(day.id, { ids: idsDesdeBloques(nuevos) });
  };
  const moverBloque = (dir) => moverA(posBloque + dir);
  const nombreBloque = (b) => (b.par ? [b.par.a, b.par.b].map((x) => nombreDe(state, x) || '?').join(' / ') : nombreDe(state, b.id) || '?');

  // El trofeo muestra el peso de la serie 1 de tu ÚLTIMO registro guardado (suba o baje), tal como lo pidió el dueño.
  // La mejor marca de siempre está en "📈 Historial, récords y 1RM".
  // La primera serie de trabajo: si empiezas con calentamiento, enseñar ese peso confunde
  const i0 = indicePrincipal(ex.currentSets);
  const record = latestSerie1(i0 ? { currentSets: ex.currentSets.slice(i0), history: (ex.history || []).slice(-1).map((h) => ({ ...h, sets: (h.sets || []).slice(i0) })) } : ex);
  const hist = ex.history || [];
  const last = hist.length ? hist[hist.length - 1] : null;
  const prevLast = hist.length > 1 ? hist[hist.length - 2] : null;
  let trend = null;
  if (last && prevLast) {
    const a = computeScore(serieUno(last.sets));
    const b = computeScore(serieUno(prevLast.sets));
    if (a > 0 && b > 0) trend = a > b ? 'up' : a < b ? 'down' : 'same';
  }
  const { src: imagen, propia } = fotoDeEjercicio(id, ex, fotos);
  const mc = catInfo(CATS, ex.cat).color; // cada músculo tiene su color; todos los ejercicios del mismo músculo comparten color
  const etq = { fontSize: 13, fontWeight: 650, padding: '4px 9px', borderRadius: 9, background: 'var(--caja2)', color: T.muted, lineHeight: 1.3 };
  const etqI = { ...etq, display: 'inline-flex', alignItems: 'center', gap: 5 };
  const nSeries = (ex.currentSets || []).length;
  const enAzul = nSeries - est.pendientes.length;
  const reg = registroDe(ex, hoyK);
  const ref = pesoReps(ex.currentSets[indicePrincipal(ex.currentSets)]);
  const sug = reg ? null : sugerenciaProgresion(ex);
  // El mismo ejercicio más de una vez en este día: se ve cómo haces cada uno (top set, rest-pause…)
  const repetido = !!day && vezDe(state, id).de > 1;
  const tipos = Array.from(new Set(ex.currentSets.map((x) => x.tipo))).filter((t) => SET_TYPES[t] && !TIPOS_SIN_SERIE.includes(t));
  const efectivas = ex.currentSets.reduce((a, x) => a + effectiveCount(x), 0);
  const paso = pasoDe(ex);

  const setSet = (idx, patch) => {
    const cur = ex.currentSets[idx];
    const sets = ex.currentSets.map((s, i) => (i === idx ? ensureStruct({ ...s, ...patch }) : s));
    let key = null;
    if ('reps' in patch || 'weight' in patch || 'nota' in patch) key = 'set:' + id + ':' + idx + ':' + Object.keys(patch).join();
    else if (patch.tandas && cur.tandas && patch.tandas.length === cur.tandas.length) key = 'set:' + id + ':' + idx + ':tandas';
    else if (patch.drops && cur.drops && patch.drops.length === cur.drops.length) key = 'set:' + id + ':' + idx + ':drops';
    updateExercise(id, { currentSets: sets }, key);
  };

  // origen: 'camara' o 'galeria'
  const onPickPhoto = async (origen) => {
    if (fotoOcupada) return;
    setFotoOcupada(true);
    try {
      const url = await Native.pickPhoto(origen);
      if (url && await setFoto(id, url) && ex.imagen) updateExercise(id, { imagen: null }); // manda la última que pones
    } catch (e) {
      showToast('No se pudo abrir la ' + (origen === 'camara' ? 'cámara' : 'galería') + '. Revisa los permisos de la app.', 'warn');
    } finally { setFotoOcupada(false); }
  };

  const askRemove = () => {
    const otroEj = par ? state.exercises[par.a === id ? par.b : par.a] : null;
    askConfirm({
      title: '¿Quitar ejercicio?',
      text: 'Se quitará "' + nombreDe(state, id) + '" de este día. Desaparecerá también de Progreso, de las series semanales y de tus objetivos.'
        + (otroEj ? ' Su alterno "' + otroEj.name + '" se queda como ejercicio normal.' : ''),
      confirmLabel: 'Quitar',
      onConfirm: () => {
        if (par) {
          updateDay(day.id, { ids: day.ids.filter((i) => i !== id), alternos: paresValidos(day, state.exercises).filter((p) => !(p.a === par.a && p.b === par.b)) });
          showToast('Ejercicio quitado (puedes deshacerlo)');
        } else removeFromDay(dayId, id);
      },
    });
  };

  // Si elegiste tú la foto y existe la misma con el otro lado, cambia con él
  const cambiarLado = (lado) => updateExercise(id, { lado, ...(ex.imagen ? { imagen: idSegunLado(ex.imagen, lado) } : {}) });
  const abrirFotos = (e) => { e.stopPropagation(); setEligiendoFoto(true); };

  return (
    <div className={embedded ? '' : 'card'} style={embedded ? { borderTop: '1px solid var(--line)' } : { marginBottom: 12, padding: 0, overflow: 'hidden' }}>
      <div onClick={() => setOpen(!open)} style={{ textAlign: 'left', padding: '14px', display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer' }}>
        {editMode && dayId && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flexShrink: 0 }} onClick={(e) => e.stopPropagation()}>
            <MiniBtn title="Subir uno" disabled={isFirst} onClick={() => moverBloque(-1)}>▲</MiniBtn>
            <MiniBtn title="Bajar uno" disabled={isLast} onClick={() => moverBloque(1)}>▼</MiniBtn>
          </div>
        )}
        {imagen
          ? <Foto src={imagen} titulo={ex.name} brillo={propia ? undefined : 1.35} style={{ width: editMode ? 62 : 76, height: editMode ? 74 : 88, borderRadius: 18, flexShrink: 0 }} />
          : <span role="button" tabIndex={0} aria-label={'Poner foto a ' + ex.name} onClick={abrirFotos} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); abrirFotos(e); } }}
              className="font-body" style={{ width: 76, height: 88, boxSizing: 'border-box', borderRadius: 18, flexShrink: 0, display: 'inline-flex', flexDirection: 'column', gap: 5, alignItems: 'center', justifyContent: 'center', textAlign: 'center', background: mc + '1f', color: mc, fontSize: 12.5, fontWeight: 700, lineHeight: 1.15, cursor: 'pointer' }}><Icono n="camara" size={24} />Poner foto</span>}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 16.5, lineHeight: 1.25, letterSpacing: '-0.01em' }}>
            {nombreDe(state, id)}{(trend === 'up' || trend === 'down' || ex.comentario) && '\u00A0'}
            {trend === 'up' && <span title="Mejorando" style={{ color: '#5EE6A5', display: 'inline-flex', verticalAlign: '-3px', marginLeft: 6 }}><Icono n="subir" size={17} grosor={2.4} /></span>}
            {trend === 'down' && <span title="Ha bajado" style={{ color: '#F5B54A', display: 'inline-flex', verticalAlign: '-3px', marginLeft: 6 }}><Icono n="subir" size={17} grosor={2.4} style={{ transform: 'rotate(180deg)' }} /></span>}
            {ex.comentario ? <span title="Tiene comentarios" style={{ color: T.muted, display: 'inline-flex', verticalAlign: '-3px', marginLeft: 6 }}><Icono n="nota" size={16} /></span> : null}
          </div>
          <div className="font-body num" style={{ color: T.muted, fontSize: 14, marginTop: 3, lineHeight: 1.35 }}>
            {ref.peso !== null ? <b style={{ color: T.text, fontWeight: 650 }}>{fmt(ref.peso, 2)} kg{ref.reps !== null ? ' × ' + ref.reps : ''}</b> : 'Sin peso'}, {fmt(efectivas, 1)} {efectivas === 1 ? 'serie' : 'series'} de <span style={{ color: mc }}>{catInfo(CATS, ex.cat).label}</span>
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 7, flexWrap: 'wrap', alignItems: 'center' }}>
            {reg && <span className="font-body" style={{ ...etq, color: '#5EE6A5', background: 'rgba(94,230,165,0.14)' }}>Hoy ✓</span>}
            {!reg && enAzul > 0 && <span className="font-body num" style={{ ...etq, color: T.cyan }}>{enAzul}/{nSeries} hechas</span>}
            {sug && sug.tipo === 'subir' && sug.peso !== null && <span className="font-body num" style={{ ...etq, color: '#5EE6A5', background: 'rgba(94,230,165,0.14)' }}>↑ Sube a {fmt(sug.peso, 2)} kg</span>}
            {sug && sug.tipo === 'bajar' && sug.peso !== null && <span className="font-body num" style={{ ...etq, color: '#F5B54A', background: 'rgba(245,181,74,0.14)' }}>↓ Prueba con {fmt(sug.peso, 2)} kg</span>}
            {editMode
              ? <span role="button" tabIndex={0} title="Cambiar entre bilateral y unilateral" onClick={(e) => { e.stopPropagation(); cambiarLado(uni ? 'bilateral' : 'unilateral'); }}
                  className="font-body" style={{ ...etq, cursor: 'pointer', color: T.cyan, minHeight: 40, boxSizing: 'border-box', display: 'inline-flex', alignItems: 'center', padding: '4px 12px' }}>{uni ? 'Unilateral' : 'Bilateral'} ⇄</span>
              : uni && <span className="font-body" style={etq}>Un lado cada vez</span>}
            {repetido && tipos.map((t) => <span key={t} className="font-body" data-testid="tipo-repetido" style={{ ...etq, color: SET_TYPES[t].soft, background: SET_TYPES[t].color + '24' }}>{SET_TYPES[t].label}</span>)}
            {record !== null && <span className="font-body num" title="Peso de la serie 1 en tu último registro" style={etqI}><Icono n="trofeo" size={14} />{fmt(record, 2)} kg</span>}
            {ex.objetivo && <span className="font-body" title="Tu objetivo" style={etqI}><Icono n="diana" size={14} />{ex.objetivo.text}</span>}
            {ex.marcaAntigua && <span className="font-body" title="Marca antigua a recuperar" style={etqI}><Icono n="copiar" size={14} />{ex.marcaAntigua.text}</span>}
          </div>
        </div>
        <span style={{ color: T.muted, flexShrink: 0, display: 'inline-flex', transform: open ? 'rotate(180deg)' : 'none', transition: 'transform .2s' }}><Icono n="abajo" size={20} /></span>
      </div>

      {eligiendoFoto && <ElegirFoto id={id} onClose={() => setEligiendoFoto(false)} />}
      {open && (
        <div style={{ padding: '0 14px 16px 14px', borderTop: '1px solid var(--line)' }}>
          {editMode && (
            <div style={{ marginTop: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Seccion num="1" titulo="Tipo: bilateral o unilateral">
                <div role="radiogroup" aria-label="Bilateral o unilateral" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <LadoBoton activo={!uni} onClick={() => cambiarLado('bilateral')} titulo="Bilateral" texto="Los dos lados a la vez, como siempre" />
                  <LadoBoton activo={uni} onClick={() => cambiarLado('unilateral')} titulo="Unilateral" texto="Un lado, descanso y el otro lado" />
                </div>
                {uni && (
                  <div style={{ marginTop: 12 }}>
                    <Label>Empiezo con</Label>
                    <div role="radiogroup" aria-label="Lado con el que empiezas" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                      {[['izquierdo', 'Izquierdo'], ['derecho', 'Derecho']].map(([val, txt]) => {
                        const act = ladoInicioDe(ex) === val;
                        return (
                          <button key={val} type="button" role="radio" aria-checked={act} onClick={() => updateExercise(id, { ladoInicio: val })} className="font-body"
                            style={{ padding: '10px 8px', borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 13, color: T.text,
                              border: '2px solid ' + (act ? T.cyan : 'var(--line2)'), background: act ? 'rgba(var(--ac-rgb),0.2)' : 'var(--caja2)' }}>
                            {txt}{act ? ' ✓' : ''}
                          </button>
                        );
                      })}
                    </div>
                    <div className="font-body" style={{ color: T.muted, fontSize: 13, marginTop: 6 }}>Orden de cada serie: {pasosUnilateral(ex).map((p) => p.texto).join(' → ')}</div>
                  </div>
                )}
                {uni && (
                  <div style={{ marginTop: 12 }}>
                    <Label>Descanso entre un lado y el otro</Label>
                    <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
                      <Chip active={ex.descansoLados === null || ex.descansoLados === undefined} onClick={() => updateExercise(id, { descansoLados: null })} style={{ padding: '6px 12px', fontSize: 13 }}>
                        Igual que el general ({textoDescanso(general.descansoLados || DESCANSO_LADOS_DEFECTO)})
                      </Chip>
                      <DescansoPicker value={ex.descansoLados ?? (general.descansoLados || DESCANSO_LADOS_DEFECTO)} onChange={(v) => updateExercise(id, { descansoLados: v })} />
                    </div>
                  </div>
                )}
              </Seccion>

              <Seccion num="2" titulo="Nombre y músculo">
                <Label>Nombre del ejercicio</Label>
                <TextField value={ex.name} onChange={(v) => updateExercise(id, { name: v }, 'ex:' + id + ':name')} placeholder="Nombre del ejercicio" />
                <div style={{ marginTop: 10 }}>
                  <Label>Músculo (el ejercicio cuenta solo para este)</Label>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {CAT_IDS.map((k) => (
                      <Chip key={k} active={ex.cat === k} onClick={() => updateExercise(id, { cat: k })} accent={catInfo(CATS, k).color} style={{ padding: '6px 12px', fontSize: 13 }}>{catInfo(CATS, k).label}</Chip>
                    ))}
                  </div>
                </div>
              </Seccion>

              {day && (
                <Seccion num="3" titulo="Orden dentro del día">
                  <div className="font-body" style={{ color: T.muted, fontSize: 13, marginBottom: 8 }}>Puesto {posBloque + 1} de {bloques.length}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                    <button type="button" disabled={isFirst} onClick={() => moverA(0)} className="font-body btn btn-ghost" style={{ padding: '10px 6px', fontSize: 13.5 }}>⤒ Arriba del todo</button>
                    <button type="button" disabled={isLast} onClick={() => moverA(bloques.length - 1)} className="font-body btn btn-ghost" style={{ padding: '10px 6px', fontSize: 13.5 }}>⤓ Abajo del todo</button>
                    <button type="button" disabled={isFirst} onClick={() => moverBloque(-1)} className="font-body btn btn-ghost" style={{ padding: '10px 6px', fontSize: 13.5 }}>▲ Subir uno</button>
                    <button type="button" disabled={isLast} onClick={() => moverBloque(1)} className="font-body btn btn-ghost" style={{ padding: '10px 6px', fontSize: 13.5 }}>▼ Bajar uno</button>
                  </div>
                  <Label style={{ marginTop: 10 }}>O toca el puesto exacto al que lo quieres mover</Label>
                  <div role="group" aria-label="Puestos del día" style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {bloques.map((b, i) => {
                      const actual = i === posBloque;
                      return (
                        <button key={i} type="button" disabled={actual} aria-current={actual ? 'step' : undefined} onClick={() => moverA(i)}
                          title={'Pasar a la posición ' + (i + 1)} className="font-body"
                          style={{ padding: '8px 13px', minHeight: 40, borderRadius: 13, fontSize: 13.5, fontWeight: 700, maxWidth: '100%', textAlign: 'left', lineHeight: 1.25, cursor: actual ? 'default' : 'pointer', color: actual ? '#06201B' : T.text,
                            border: '1.5px solid ' + (actual ? T.cyan : 'var(--line2)'), background: actual ? T.cyan : 'var(--caja2)' }}>
                          {i + 1}. {nombreBloque(b)}
                        </button>
                      );
                    })}
                  </div>
                </Seccion>
              )}

              {day && (
                <Seccion num="4" titulo="Alternar con otro ejercicio">
                  <div className="font-body" style={{ color: T.dim, fontSize: 13, marginBottom: 8 }}>Una semana uno y otra semana el otro.</div>
                  <AlternoPicker day={day} id={id} />
                </Seccion>
              )}
            </div>
          )}

          <div style={{ marginTop: 14 }}>
            {editMode && (
              <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.45, marginBottom: 10, padding: '8px 10px', borderRadius: 10, background: 'var(--caja2)' }}>
                Cuentan como serie efectiva: Top Set, Back-off, Rest-Pause y Dropset. No cuentan: Calentamiento y Aproximación.
                {estaMontando(state, id, hoyK) && ' Con el candado abierto estás montando la rutina: lo que pongas aquí no se apunta como entreno de hoy.'}
              </div>
            )}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {ex.currentSets.map((s, idx) => (
                <SetRow key={idx} s={s} idx={idx} editMode={editMode} canRemove={ex.currentSets.length > 1}
                  azul={serieAzul(ex, idx, hoyK)} onConfirm={() => { if (!estaMontando(state, id, hoyK)) confirmarSerie(id, idx); }}
                  pasos={uni ? pasosUnilateral(ex) : null} paso={paso} pesoAzulSerie={pesoAzul(ex, idx, hoyK)} onPeso={(v) => actualizarPeso(id, idx, v)}
                  onPatch={(patch) => setSet(idx, patch)} onRemove={() => removeSerieAt(id, idx)} />
              ))}
            </div>
            {editMode && (
              <button disabled={ex.currentSets.length >= 8} onClick={() => addSerie(id)} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 10, padding: '9px', fontSize: 13.5 }}>
                <Icono n="sumar" size={17} />Añadir serie
              </button>
            )}
          </div>

          <EstadoHoy id={id} dayId={dayId} est={est} mc={mc} />
          <SugerenciaProgresion id={id} />

          <div style={{ marginTop: 16 }}>
            <Label>Comentarios / técnica</Label>
            <TextField forceEditable multiline value={ex.comentario || ''} onChange={(v) => updateExercise(id, { comentario: v }, 'ex:' + id + ':com')}
              placeholder="Técnica, ajustes de la máquina, sensaciones… Si pones «8-12 reps» o «no subir», lo tengo en cuenta." />
          </div>

          <button onClick={() => setVerHistorial(true)} className="font-body btn btn-ghost" style={{ marginTop: 12, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icono n="grafica" size={19} />Historial, récords y 1RM</button>
          <div className="font-body" style={{ marginTop: 6, fontSize: 13, color: T.dim, textAlign: 'center' }}>{last && !last.seed ? 'Último registro: ' + fmtDateShort(last.date) + (record !== null ? ', ' + fmt(record, 2) + ' kg' : '') : 'Sin registros guardados aún'}</div>
          {verHistorial && <HistorialEjercicioModal id={id} onClose={() => setVerHistorial(false)} />}

          <button type="button" onClick={() => setMas(!mas)} aria-expanded={mas} className="font-body" style={{ width: '100%', marginTop: 10, background: 'none', border: 0, padding: '12px 0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: T.text, fontWeight: 700, fontSize: 15, cursor: 'pointer' }}>
            Objetivo y cuándo subir<span style={{ color: T.muted, display: 'inline-flex', transform: mas ? 'rotate(180deg)' : 'none' }}><Icono n="abajo" size={19} /></span>
          </button>
          {(mas || editMode) && (
            <div>
              <Label>Objetivo</Label>
              <TextField value={ex.objetivo ? ex.objetivo.text : ''} forceEditable placeholder="Pon tu próximo objetivo (ej. 120 kg)"
                onChange={(v) => updateExercise(id, { objetivo: v ? { ...(ex.objetivo || {}), text: v, value: parseNum(v), sugerido: false } : null }, 'ex:' + id + ':obj')} />
              <button onClick={() => suggestObjetivo(id)} className="font-body btn btn-ghost" style={{ marginTop: 6 }}>
                Sugerir objetivo (+12,5% de tu marca actual)
              </button>
              <div style={{ marginTop: 14 }}>
                <Label>Marca antigua a recuperar</Label>
                <TextField value={ex.marcaAntigua ? ex.marcaAntigua.text : ''} forceEditable placeholder="ej. 230 kg"
                  onChange={(v) => updateExercise(id, { marcaAntigua: v ? { ...(ex.marcaAntigua || {}), text: v, value: parseNum(v) } : null }, 'ex:' + id + ':marca')} />
              </div>
              <div style={{ marginTop: 16 }}>
                <Label>Cuándo subir el peso</Label>
                <RangoSubida id={id} />
              </div>
            </div>
          )}

          {editMode && (
            <div style={{ marginTop: 12 }}>
              <Label>Foto del ejercicio</Label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button disabled={fotoOcupada} onClick={() => onPickPhoto('camara')} className="font-body btn btn-ghost" style={{ padding: '8px 12px', fontSize: 13 }}><Icono n="camara" size={17} />Cámara</button>
                <button disabled={fotoOcupada} onClick={() => onPickPhoto('galeria')} className="font-body btn btn-ghost" style={{ padding: '8px 12px', fontSize: 13 }}>Galería</button>
                <button disabled={fotoOcupada} onClick={() => setEligiendoFoto(true)} className="font-body btn btn-ghost" style={{ padding: '8px 12px', fontSize: 13 }}><Icono n="pesa" size={17} />Fotos de la app</button>
                {propia && <button disabled={fotoOcupada} onClick={() => delFoto(id)} className="font-body btn btn-ghost" style={{ padding: '8px 12px', fontSize: 13 }}>Quitar foto</button>}
              </div>
            </div>
          )}
          {editMode && dayId && (
            <button onClick={() => setCambiando(true)} className="font-body btn btn-ghost" style={{ marginTop: 16, width: '100%', fontSize: 13.5 }}>
              <Icono n="copiar" size={17} />Cambiar por otro ejercicio
            </button>
          )}
          {cambiando && <ElegirEjercicio titulo={'Cambiar ' + ex.name} boton="Cambiar por este" dayId={dayId} menos={id} catInicial={ex.cat} onElegir={(e) => { setCambiando(false); cambiarPorOtro(dayId, id, e); }} onClose={() => setCambiando(false)} />}
          {editMode && dayId && (
            <button onClick={() => duplicarEjercicio(dayId, id)} className="font-body btn btn-ghost" style={{ marginTop: 8, width: '100%', fontSize: 13.5 }}>
              <Icono n="sumar" size={17} />Repetirlo en este día
            </button>
          )}
          {editMode && dayId && (
            <button onClick={askRemove} className="font-body btn btn-danger" style={{ marginTop: 8, width: '100%', fontSize: 13.5 }}>
              <Icono n="papelera" size={17} />Quitar este ejercicio del día
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/* =========================================================================
   TAB: RUTINA (carrusel de días)
   ========================================================================= */

export function AddExerciseForm({ dayId }) {
  const { anadirDeCatalogo } = useGym();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)} className="font-body btn btn-ghost" style={{ width: '100%', padding: '13px', borderRadius: 14 }}>
        <Icono n="sumar" size={19} />Añadir ejercicio a este día
      </button>
      {open && <ElegirEjercicio titulo="Añadir ejercicio" boton="Añadir ejercicio" dayId={dayId} onElegir={(e) => { anadirDeCatalogo(dayId, e); setOpen(false); }} onClose={() => setOpen(false)} />}
    </>
  );
}

export function AddDayForm({ gym }) {
  const { addDay } = useGym();
  const [open, setOpen] = useState(false);
  const [label, setLabel] = useState('');
  const [equipo, setEquipo] = useState('');

  if (!open) {
    return (
      <button onClick={() => setOpen(true)} className="font-body btn btn-ghost" style={{ width: '100%', padding: '13px', borderRadius: 14, marginTop: 10 }}>
        <Icono n="semana" size={19} />Crear un día nuevo de rutina
      </button>
    );
  }
  return (
    <Card style={{ marginTop: 10 }}>
      <Label>Nombre del día</Label>
      <input type="text" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="ej. Brazo y hombro" className="font-body inp" style={{ marginBottom: 12, fontSize: 13 }} />
      <Label>Lo que llevo ese día (opcional)</Label>
      <input type="text" value={equipo} onChange={(e) => setEquipo(e.target.value)} placeholder="ej. Muñequeras, straps y cinturón" className="font-body inp" style={{ marginBottom: 14, fontSize: 13 }} />
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => setOpen(false)} className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13.5 }}>Cancelar</button>
        <button onClick={() => { if (label.trim()) { addDay(label.trim(), equipo.trim(), gym); setLabel(''); setEquipo(''); setOpen(false); } }} className="font-body btn btn-primary" style={{ flex: 2 }}>Crear día</button>
      </div>
    </Card>
  );
}

// Aviso de semana de descarga (Ajustes → Entreno)
export function AvisoDescarga() {
  const { state } = useGym();
  const d = semanaDescarga(state.preferencias && state.preferencias.descarga, new Date());
  if (!d.activa || !d.es) return null;
  return (
    <Banner testid="aviso-descarga" src={IMG_PORTADAS.descarga} alto={148} style={{ marginBottom: 12 }}>
      <div style={{ color: '#FFFFFF', fontWeight: 780, fontSize: 21, letterSpacing: '-0.02em' }}>Semana de descarga</div>
      <div className="font-body" style={{ color: '#DCE8E4', fontSize: 14.5, lineHeight: 1.45, marginTop: 4 }}>Semana {d.semanaDelCiclo} de {d.cadaSemanas}. Baja el peso un 40–50 % o haz la mitad de las series, sin llegar al fallo. Así te recuperas y vuelves más fuerte.</div>
    </Banner>
  );
}

/* ---------- Lista de días (lo primero que se ve en Entreno → Rutina) ---------- */

const mayus = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);
// Día de la semana de hoy: 1 = lunes … 7 = domingo
export const semanaDeHoy = (fecha) => (((fecha || new Date()).getDay() + 6) % 7) + 1;
// Ejercicios que se hacen ese día (de cada pareja de alternos, el que toca esta semana)
export function idsActivosDelDia(day, exercises) {
  return bloquesDelDia(day, exercises).map((b) => (b.par ? b.par.activo : b.id)).filter((id) => exercises[id]);
}
export function guardadoHoy(ex, hoyK) {
  return (ex.history || []).some((h) => h && !h.seed && h.date && ymd(new Date(h.date)) === hoyK);
}

export function DiasLista({ onAbrir }) {
  const { state, setActiveDay, gimVisto } = useGym();
  const [semana, setSemana] = useState(false);
  const gims = hayGimnasios(state);
  const days = diasDe(state, gimVisto);
  const editMode = state.meta.editMode;
  const hoyK = ymd(new Date());
  const gimHoy = gimnasioDe(state, hoyK);
  const hoySem = semanaDeHoy();
  const hechoId = (state.entrenosHechos || {})[hoyK];
  const hayAsignados = days.some((d) => d.semana);
  const toca = diaDeLaFecha(state, hoyK);
  const deHoy = days.find((d) => toca && d.id === toca.id);
  if (gims && !days.length) {
    return (
      <div>
        <BarraGimnasios />
        <Card testid="gimnasio-vacio">
          <div className="font-body" style={{ color: T.text, fontWeight: 750, fontSize: 18, letterSpacing: '-0.01em', lineHeight: 1.25 }}>Monta aquí la rutina de {nombreGim(state, gimVisto)}</div>
          <div className="font-body" style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.5, marginTop: 4 }}>Crea un día y añádele sus ejercicios. Los pesos que pongas aquí son solo de este gimnasio.</div>
        </Card>
        <AddDayForm gym={gimVisto} />
        <CopiarDeOtro gym={gimVisto} />
      </div>
    );
  }
  if (!days.length) {
    return (
      <div>
        <Card><p className="font-body" style={{ color: T.muted, fontSize: 13, textAlign: 'center', margin: 0, lineHeight: 1.5 }}>No tienes ningún día de rutina. {editMode ? 'Crea el primero aquí abajo.' : 'Abre el candado de arriba para crear uno.'}</p></Card>
        {editMode && <AddDayForm />}
      </div>
    );
  }

  return (
    <div>
      <BarraGimnasios />
      {!hayAsignados && !semana && (
        <div className="font-body" data-testid="aviso-asignar" style={{ marginBottom: 12, color: T.muted, fontSize: 14.5, lineHeight: 1.5 }}>
          Dime qué día haces cada entreno y te marco cuál toca hoy.
        </div>
      )}
      {hayAsignados && !deHoy && gimHoy === gimVisto && !diaPropuesto(state, hoyK) && (
        <div className="font-body" data-testid="hoy-descansas" style={{ color: T.muted, fontSize: 15, marginBottom: 12 }}>Hoy ({DIAS_LARGOS[hoySem - 1]}) descansas</div>
      )}
      {days.map((d, i) => {
        const ids = idsActivosDelDia(d, state.exercises);
        const series = ids.reduce((a, id) => a + (state.exercises[id].currentSets || []).reduce((b, x) => b + effectiveCount(x), 0), 0);
        const cats = Array.from(new Set(ids.map((id) => state.exercises[id].cat))).slice(0, 4).map((c) => catInfo(CATS, c));
        const esHoy = !!deHoy && d.id === deHoy.id;
        const hecho = hechoId === d.id;
        const suben = ids.filter((id) => { const e = state.exercises[id]; if (registroDe(e, hoyK)) return false; const x = sugerenciaProgresion(e); return x.tipo === 'subir' && x.peso !== null; }).length;
        return (
          <div key={d.id} data-testid={'dia-' + d.id} data-activo={d.id === state.meta.activeDay ? 'true' : undefined} role="button" tabIndex={0} className="card"
            onClick={(e) => { if (e.target.closest('[data-asignar]')) return; setActiveDay(d.id); onAbrir(); }}
            onKeyDown={(e) => { if (e.key === 'Enter') { setActiveDay(d.id); onAbrir(); } }}
            style={{ marginBottom: 10, padding: 16, cursor: 'pointer', ...(esHoy ? { background: 'rgba(var(--ac-rgb),0.17)' } : {}) }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
              <span style={{ width: 48, height: 48, borderRadius: 16, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 780, fontSize: 19, background: hecho ? '#5EE6A5' : esHoy ? T.cyan : 'var(--caja2)', color: hecho || esHoy ? '#06201B' : T.muted }}>
                {hecho ? <Icono n="check" size={24} grosor={2.6} /> : d.semana ? DIAS_CORTOS[d.semana - 1] : '–'}
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div className="font-body" style={{ color: esHoy ? T.cyan : T.muted, fontSize: 14, fontWeight: 600 }}>
                  Día {i + 1}, {d.semana ? DIAS_LARGOS[d.semana - 1] : 'sin día asignado'}
                  {esHoy && <span data-testid="marca-hoy">, hoy</span>}
                  {hecho && <span data-testid="marca-hecho" style={{ color: '#5EE6A5' }}>, hecho</span>}
                </div>
                <div className="font-body" style={{ color: '#FFFFFF', fontWeight: 750, fontSize: 19, letterSpacing: '-0.015em', lineHeight: 1.2, marginTop: 1 }}>{d.label}</div>
                <div className="font-body num" style={{ color: T.muted, fontSize: 14, marginTop: 4 }}>{ids.length} {ids.length === 1 ? 'ejercicio' : 'ejercicios'}, {fmt(series, 1)} series</div>
              </div>
              <span style={{ color: T.muted, display: 'inline-flex' }}><Icono n="chevron" size={20} /></span>
            </div>
            {ids.length > 0 && (
              <div aria-hidden="true" style={{ display: 'flex', gap: 6, marginTop: 14 }}>
                {ids.slice(0, ids.length > 6 ? 5 : 6).map((id) => <EjMini key={id} id={id} size={48} radio={14} style={{ flex: '0 1 48px', minWidth: 0 }} />)}
                {ids.length > 6 && <span className="num" style={{ flex: '0 1 48px', height: 48, borderRadius: 14, background: 'var(--caja2)', color: T.muted, fontWeight: 700, fontSize: 14.5, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>+{ids.length - 5}</span>}
              </div>
            )}
            {(cats.length > 0 || suben > 0) && (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 12 }}>
                {suben > 0 && <span className="num" style={{ fontSize: 13, fontWeight: 650, padding: '4px 9px', borderRadius: 9, color: '#5EE6A5', background: 'rgba(94,230,165,0.14)' }}>↑ {suben} {suben === 1 ? 'peso sube' : 'pesos suben'}</span>}
                {cats.map((c) => <span key={c.label} style={{ fontSize: 13, fontWeight: 600, padding: '4px 9px', borderRadius: 9, color: c.color, background: c.color + '1F' }}>{c.label}</span>)}
              </div>
            )}
            {(editMode || semana) && <BotonesSemana day={d} />}
          </div>
        );
      })}
      {!editMode && <button onClick={() => setSemana(!semana)} className="btn btn-ghost" style={{ width: '100%', marginTop: 2 }}>{semana ? 'Listo' : hayAsignados ? 'Cambiar los días de la semana' : 'Elegir mis días'}</button>}
      {editMode && <AddDayForm gym={gimVisto} />}
      {editMode && <CopiarDeOtro gym={gimVisto} />}
      <AnadirGimnasio />
    </div>
  );
}

/* ---------- Descansos: se pueden cambiar desde el principio y se usan en el entreno en vivo ---------- */
function DescansosLinea() {
  const { state, setPreferencia } = useGym();
  const [abierto, setAbierto] = useState(false);
  const p = state.preferencias || {};
  const series = p.descanso || DESCANSO_SERIES_DEFECTO;
  const aprox = p.descansoAproximacion || DESCANSO_APROX_DEFECTO;
  const cal = p.descansoCalentamiento || DESCANSO_CALENTAMIENTO_DEFECTO;
  const lados = p.descansoLados || DESCANSO_LADOS_DEFECTO;
  const filas = [
    { clave: 'descanso', titulo: 'Series efectivas', sub: 'Top set, back-off, rest-pause y dropset', valor: series },
    { clave: 'descansoAproximacion', titulo: 'Aproximación', sub: 'La serie antes de la efectiva', valor: aprox },
    { clave: 'descansoCalentamiento', titulo: 'Calentamiento', sub: 'Series para entrar en calor', valor: cal },
    { clave: 'descansoLados', titulo: 'Entre lados', sub: 'Ejercicios unilaterales: un lado y luego el otro', valor: lados },
  ];
  return (
    <Card style={{ marginBottom: 12, padding: abierto ? 12 : '2px 14px' }}>
      <button type="button" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} data-testid="descansos-linea" className="font-body"
        style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, background: 'transparent', border: 0, padding: 0, minHeight: 44, cursor: 'pointer', textAlign: 'left', color: T.text }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 15 }}><span style={{ color: T.cyan, display: 'inline-flex' }}><Icono n="reloj" size={20} /></span><span>Descansos: <b>{textoDescanso(series)}</b></span></span>
        <span style={{ color: T.cyan, fontSize: 14.5, fontWeight: 700, flexShrink: 0 }}>{abierto ? 'Cerrar' : 'Cambiar'}</span>
      </button>
      {abierto && (
        <div style={{ marginTop: 10 }}>
          <div className="font-body" style={{ color: T.muted, fontSize: 13, marginBottom: 6 }}>Elige cuánto descansas en cada tipo de serie. Se usan en el entreno en vivo y se guardan al cambiarlos.</div>
          {filas.map((f) => (
            <div key={f.clave} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderTop: '1px solid var(--line)' }}>
              <div style={{ minWidth: 0 }}>
                <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13 }}>{f.titulo}</div>
                <div className="font-body" style={{ color: T.dim, fontSize: 13 }}>{f.sub}</div>
              </div>
              <DescansoPicker value={f.valor} onChange={(v) => setPreferencia({ [f.clave]: v })} />
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

/* ---------- Terminar el entreno del día ---------- */
function TerminarEntreno({ day }) {
  const { state, askConfirm, terminarEntreno } = useGym();
  const hoyK = ymd(new Date());
  const ids = idsActivosDelDia(day, state.exercises);
  const sinGuardar = ids.filter((id) => !guardadoHoy(state.exercises[id], hoyK) && !saltadoHoy(state.exercises[id], hoyK));
  const listos = sinGuardar.filter((id) => estadoRegistroHoy(state.exercises[id], hoyK).listo).length;
  const incompletos = sinGuardar.length - listos;
  const hecho = (state.entrenosHechos || {})[hoyK] === day.id;
  if (!ids.length) return null;
  if (hecho && sinGuardar.length === 0) {
    return <div data-testid="entreno-terminado" className="font-body" style={{ marginTop: 14, padding: 13, borderRadius: 16, textAlign: 'center', background: 'rgba(94,230,165,0.14)', color: '#5EE6A5', fontWeight: 700, fontSize: 15.5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icono n="check" size={20} grosor={2.6} />Entreno de hoy terminado</div>;
  }
  const auto = autoDe(state).activo;
  if (auto && !hecho && !sinGuardar.some((id) => tocadoHoy(state.exercises[id], hoyK)) && sinGuardar.length === ids.length) {
    return (
      <div style={{ marginTop: 14 }}>
        <button onClick={() => terminarEntreno(day.id, ids)} data-testid="terminar-entreno" className="font-body btn btn-primary" style={{ width: '100%' }}>Hecho con los pesos de siempre</button>
      </div>
    );
  }
  const pedir = () => askConfirm(auto ? {
    title: '¿Terminar el entreno?',
    text: sinGuardar.length ? 'Lo que no has tocado (' + sinGuardar.length + (sinGuardar.length === 1 ? ' ejercicio' : ' ejercicios') + ') se guarda con sus pesos de siempre. Si alguno no lo has hecho, márcalo antes con «Hoy no lo hago».' : 'Ya está todo guardado.',
    confirmLabel: 'Terminar',
    danger: false,
    onConfirm: () => terminarEntreno(day.id, ids),
  } : {
    title: '¿Terminar el entreno?',
    text: (listos ? 'Se guardará el registro de hoy de ' + listos + (listos === 1 ? ' ejercicio' : ' ejercicios') + ' con todas sus series en azul. ' : '')
      + (incompletos ? incompletos + (incompletos === 1 ? ' ejercicio se queda sin guardar: le faltan series en azul.' : ' ejercicios se quedan sin guardar: les faltan series en azul.') : '')
      + (!listos && !incompletos ? 'Todos los ejercicios ya tienen su registro de hoy. Se marcará el día como hecho.' : ' Cuenta para tu racha y sale en el calendario.'),
    confirmLabel: 'Terminar',
    danger: false,
    onConfirm: () => terminarEntreno(day.id, ids),
  });
  return (
    <div style={{ marginTop: 14 }}>
      <button onClick={pedir} data-testid="terminar-entreno" className="font-body btn" style={{ width: '100%', background: '#5EE6A5', color: '#06201B' }}>Terminar entreno</button>
      <div className="font-body" style={{ color: T.dim, fontSize: 13.5, textAlign: 'center', marginTop: 8 }}>
        {auto ? 'Si no lo pulsas, también se guarda solo.' : incompletos ? 'Quedan ' + incompletos + ' ejercicio' + (incompletos === 1 ? '' : 's') + ' con series sin confirmar (en azul).' : 'Cuenta para tu racha y sale en el calendario.'}
      </div>
    </div>
  );
}

export function RutinaTab({ onVolver }) {
  const { state, setActiveDay, updateDay, moveDay, removeDay, askConfirm, duplicarDia, gimVisto } = useGym();
  const [vivo, setVivo] = useState(null);
  const abierto = (state.days || []).find((d) => d.id === state.meta.activeDay);
  const gym = abierto ? gimDe(state, abierto) : gimVisto;
  const days = diasDe(state, gym); // con dos gimnasios, solo los del suyo
  const editMode = state.meta.editMode;
  const dayIndex = Math.max(0, days.findIndex((d) => d.id === state.meta.activeDay));
  const day = days[dayIndex] || days[0];

  const goTo = (delta) => {
    if (!days.length) return;
    setActiveDay(days[(dayIndex + delta + days.length) % days.length].id);
  };

  if (!day) {
    return (
      <div className="rutina-scope">
        <Card><p className="font-body" style={{ color: T.muted, fontSize: 13, textAlign: 'center', margin: 0, lineHeight: 1.5 }}>No tienes ningún día de rutina. {editMode ? 'Crea el primero aquí abajo.' : 'Abre el candado de arriba para crear uno.'}</p></Card>
        {editMode && <AddDayForm />}
      </div>
    );
  }

  const idsActivos = idsActivosDelDia(day, state.exercises);
  const seriesDia = idsActivos.reduce((a, id) => a + (state.exercises[id].currentSets || []).reduce((b, x) => b + effectiveCount(x), 0), 0);
  const tocaHoy = diaDeLaFecha(state, ymd(new Date()));
  const minutos = minutosDelDia(idsActivos.map((id) => state.exercises[id]), state.preferencias);

  return (
    <div className="rutina-scope">
      {onVolver && (
        <button onClick={onVolver} data-testid="volver-dias" className="font-body" style={{ background: 'transparent', border: 0, color: T.cyan, fontWeight: 700, fontSize: 15, padding: '4px 0 12px', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4 }}><Icono n="chevron" size={18} grosor={2.3} style={{ transform: 'rotate(180deg)' }} />Todos los días</button>
      )}

      <div>
        <Banner src={portadaDe(idsActivos.map((id) => state.exercises[id].cat))} alto={150} style={{ marginBottom: 10 }}>
          <NombreGim dia={day} style={{ color: '#FFFFFF', marginBottom: 4 }} />
          <div className="font-body" data-testid="dia-subtitulo" style={{ color: day.semana ? 'var(--ac-claro)' : 'rgba(255,255,255,0.8)', fontSize: 14.5, fontWeight: 700 }}>
            {day.semana ? mayus(DIAS_LARGOS[day.semana - 1]) : 'Sin día asignado'}
            {tocaHoy && tocaHoy.id === day.id && ', hoy'}
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10 }}>
            {editMode ? (
              <input value={day.label} aria-label="Nombre del día" onChange={(e) => updateDay(day.id, { label: e.target.value }, 'day:' + day.id + ':label')} className="font-display inp"
                style={{ fontSize: 20, fontWeight: 700, letterSpacing: '-0.01em', flex: 1, minWidth: 0, padding: '6px 10px', marginTop: 6 }} />
            ) : (
              <div className="font-display" style={{ fontSize: 27, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.08, textWrap: 'balance', flex: 1, minWidth: 0, color: '#FFFFFF', marginTop: 2 }}>{day.label}</div>
            )}
            {days.length > 1 && (
              <span style={{ display: 'inline-flex', gap: 6, flexShrink: 0 }}>
                {[[-1, 'Día anterior'], [1, 'Día siguiente']].map(([d, t]) => <button key={d} type="button" onClick={() => goTo(d)} aria-label={t} style={{ width: 40, height: 40, borderRadius: 14, border: 0, background: 'rgba(11,22,21,0.6)', color: '#FFFFFF', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icono n="chevron" size={19} grosor={2.3} style={{ transform: d < 0 ? 'rotate(180deg)' : 'none' }} /></button>)}
              </span>
            )}
          </div>
          <div className="font-body num" style={{ color: 'rgba(255,255,255,0.86)', fontSize: 14, marginTop: 5 }}>{idsActivos.length} {idsActivos.length === 1 ? 'ejercicio' : 'ejercicios'}, {fmt(seriesDia, 1)} {seriesDia === 1 ? 'serie' : 'series'}{minutos ? ', unos ' + minutos + ' min' : ''}</div>
        </Banner>

        {editMode && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, margin: '8px 0 2px', flexWrap: 'wrap' }}>
            <button disabled={dayIndex === 0} onClick={() => moveDay(day.id, -1)} className="font-body btn btn-ghost" style={{ padding: '6px 12px', fontSize: 13 }}>Mover antes</button>
            <button disabled={dayIndex === days.length - 1} onClick={() => moveDay(day.id, 1)} className="font-body btn btn-ghost" style={{ padding: '6px 12px', fontSize: 13 }}>Mover después</button>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'center', gap: 6, margin: '4px 0 14px', flexWrap: 'wrap' }}>
          {days.map((d, i) => (
            <span key={d.id} onClick={() => setActiveDay(d.id)} style={{
              width: i === dayIndex ? 22 : 7, height: 7, borderRadius: 999, cursor: 'pointer', transition: 'all .2s',
              background: i === dayIndex ? T.cyan : 'rgba(255,255,255,0.3)', 
            }} />
          ))}
        </div>
      </div>

      <AvisoDescarga />
      {vivo && <EntrenoVivoModal dayId={vivo} onClose={() => setVivo(null)} />}
      {day.ids.length > 0 && <DescansosLinea />}
      {!editMode && day.ids.length > 0 && (
        <button onClick={() => setVivo(day.id)} className="font-body btn btn-primary" style={{ width: '100%', marginBottom: 12, minHeight: 54, fontSize: 16.5 }}><Icono n="play" size={20} />Empezar entreno en vivo</button>
      )}

      {editMode ? (
        <Card style={{ marginBottom: 14 }}>
          <Label>Lo que llevo este día al gimnasio</Label>
          <TextField value={day.equipo} onChange={(v) => updateDay(day.id, { equipo: v }, 'day:' + day.id + ':equipo')} placeholder="ej. Muñequeras, straps, cinturón, banda…" />
          <Label style={{ marginTop: 12 }}>Nota del día</Label>
          <TextField multiline value={day.nota} onChange={(v) => updateDay(day.id, { nota: v }, 'day:' + day.id + ':nota')} placeholder="Texto libre: enfoque del día, recordatorios, lo que quieras…" />
        </Card>
      ) : (
        <>
          {day.equipo && (
            <div className="font-body" style={{ display: 'flex', gap: 9, alignItems: 'center', color: T.text, fontWeight: 600, fontSize: 15, marginBottom: 12, whiteSpace: 'pre-wrap' }}>{imagenesMaterial(day.equipo).length
              ? <span style={{ display: 'inline-flex', gap: 5, flexShrink: 0 }}>{imagenesMaterial(day.equipo).slice(0, 3).map((x) => <Foto key={x} src={x} titulo="material" style={{ width: 42, height: 42, borderRadius: 13 }} />)}</span>
              : <span style={{ color: '#F5B54A', display: 'inline-flex' }}><Icono n="bolsa" size={20} /></span>}<span>Llevar: {day.equipo}</span></div>
          )}
          {day.nota && (
            <div className="font-body" style={{ color: T.text, fontSize: 14.5, marginBottom: 14, lineHeight: 1.5, whiteSpace: 'pre-wrap', padding: '12px 14px', borderRadius: 16, background: 'var(--caja)', display: 'flex', gap: 10 }}><Icono n="nota" size={19} style={{ color: 'var(--ac)', flexShrink: 0, marginTop: 1 }} /><span>{day.nota}</span></div>
          )}
        </>
      )}

      <div>
        {bloquesDelDia(day, state.exercises).map((b) => (
          b.par
            ? <AlternoCard key={b.id} day={day} par={b.par} />
            : <ExerciseCard key={b.id} id={b.id} dayId={day.id} />
        ))}
        {!editMode && <TerminarEntreno day={day} />}
        {editMode && <AddExerciseForm dayId={day.id} />}
        {editMode && <AddDayForm gym={gym} />}
        {editMode && (
          <button onClick={() => duplicarDia(day.id)} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 10, fontSize: 13.5 }}>Duplicar este día</button>
        )}
        {editMode && (
          <button onClick={() => askConfirm({ title: '¿Eliminar este día?', text: 'Se eliminará "' + day.label + '" con todos sus ejercicios. No se puede deshacer, pero tienes tus copias de seguridad.', confirmLabel: 'Eliminar día', onConfirm: () => removeDay(day.id) })}
            className="font-body btn btn-danger" style={{ width: '100%', marginTop: 10, fontSize: 13.5 }}>
            <Icono n="papelera" size={17} />Eliminar este día
          </button>
        )}
      </div>
    </div>
  );
}
