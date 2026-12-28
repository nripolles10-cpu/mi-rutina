/* =========================================================================
   DATOS EN DIRECTO DE LAS PANTALLAS (Hoy, Más, Diana y Progreso)
   Todo sale de lo que ya tienes apuntado. Funciones puras: reciben el estado y devuelven datos o un estado nuevo.
   ========================================================================= */
import { catIdsDe, catsDe } from '../data/catalog.js';
import { addDays, fromYmd, mondayOf, ymd } from './format.js';
import { nombreDe } from './nombres.js';
import { diaDeLaFecha, idsDelDia } from './auto.js';
import { diasDe, gimnasioDe } from './gimnasios.js';
import { historialEjercicio, sesionesDe } from './entreno.js';
import { indicePrincipal, pesoReps } from './progresion.js';
import { activeExerciseIds, bestSerie1, effectiveCount, weeklySets } from './training.js';

/* ---------- Suplementos: qué toca hoy y qué has tomado ----------
   extras.supTomados = { 'AAAA-MM-DD': [ids] }. Cada suplemento puede llevar cuando: 'diario' (de serie), 'entreno' o 'no'. */
export const CUANDO_SUP = [['diario', 'Cada día'], ['entreno', 'Días de entreno'], ['no', 'No seguirlo']];
export function cuandoDe(s) { return s && (s.cuando === 'entreno' || s.cuando === 'no') ? s.cuando : 'diario'; }

export function normalizarSupTomados(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const out = {};
  Object.keys(x).filter((k) => /^\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(x[k])).sort().slice(-120).forEach((k) => {
    const ids = x[k].filter((i, n, a) => typeof i === 'string' && i && a.indexOf(i) === n);
    if (ids.length) out[k] = ids;
  });
  return out;
}

export function tomadosEl(state, fecha) { return ((state.extras.supTomados || {})[fecha]) || []; }

// ¿Ese día es de entreno? Si ya está hecho (aunque sea otro día de la semana) o si toca
function diaDeEntreno(state, fecha) {
  if ((state.entrenosNo || {})[fecha]) return false;
  return !!(state.entrenosHechos || {})[fecha] || !!diaDeLaFecha(state, fecha);
}

// Suplementos que tocan ese día
export function suplementosDe(state, fecha) {
  return ((state.extras && state.extras.suplementos) || []).filter((s) => {
    const c = cuandoDe(s);
    return c === 'diario' || (c === 'entreno' && diaDeEntreno(state, fecha));
  });
}

export function resumenSup(state, fecha) {
  const tocan = suplementosDe(state, fecha);
  const tomados = tomadosEl(state, fecha);
  const hechos = tocan.filter((s) => tomados.includes(s.id)).length;
  return { tocan, total: tocan.length, hechos, completo: tocan.length > 0 && hechos === tocan.length };
}

function ponerTomados(state, fecha, ids) {
  const dias = { ...(state.extras.supTomados || {}) };
  if (ids.length) dias[fecha] = ids; else delete dias[fecha];
  return { ...state, extras: { ...state.extras, supTomados: normalizarSupTomados(dias) } };
}
export function alternarTomado(state, id, fecha) {
  const t = tomadosEl(state, fecha);
  return ponerTomados(state, fecha, t.includes(id) ? t.filter((x) => x !== id) : t.concat([id]));
}
// Marca todos los que tocan; si ya lo estaban, los quita
export function alternarTodos(state, fecha) {
  const r = resumenSup(state, fecha);
  const ids = r.tocan.map((s) => s.id);
  const t = tomadosEl(state, fecha);
  return ponerTomados(state, fecha, r.completo ? t.filter((x) => !ids.includes(x)) : t.concat(ids.filter((x) => !t.includes(x))));
}

// La dosis que se enseña en la fila: la destacada o, si no hay, la primera
export function dosisDe(s) {
  const f = (s.filas || []).filter((r) => r && r.value);
  const x = f.find((r) => r.destacado) || f[0];
  return x ? x.value : '';
}
// Días seguidos tomando todo lo que tocaba (hoy cuenta si ya está; un día sin nada que tomar no corta)
export function rachaSup(state, hoy) {
  let n = 0;
  for (let i = 0; i < 120; i++) {
    const r = resumenSup(state, ymd(addDays(hoy, -i)));
    if (r.completo) { n += 1; continue; }
    if (i === 0 || r.total === 0) continue;
    break;
  }
  return n;
}

/* ---------- La semana de un vistazo (lunes a domingo) ---------- */
// estado: 'hecho' | 'marcha' (hoy, a medias) | 'no' (dijiste que no fuiste o se pasó) | 'toca' (hoy o más adelante) | 'libre'
export function semanaDeEntrenos(state, hoy) {
  const hoyK = ymd(hoy);
  const lunes = mondayOf(hoy);
  const conRegistro = {};
  sesionesDe(state).forEach((s) => { conRegistro[s.fecha] = true; });
  return [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const fecha = ymd(addDays(lunes, i));
    const hechoId = (state.entrenosHechos || {})[fecha];
    const toca = diaDeLaFecha(state, fecha);
    const day = (hechoId && (state.days || []).find((d) => d.id === hechoId)) || toca;
    const dijoNo = !!(state.entrenosNo || {})[fecha];
    let estado = 'libre';
    if (hechoId && fecha === hoyK && (state.entrenosAuto || {})[fecha] === 'tocado') estado = 'marcha';
    else if (hechoId || conRegistro[fecha]) estado = 'hecho';
    else if (dijoNo) estado = 'no';
    else if (toca) estado = fecha < hoyK ? 'no' : 'toca';
    return { fecha, i, esHoy: fecha === hoyK, pasado: fecha < hoyK, day: day || null, estado, dijoNo };
  });
}

/* ---------- Series por músculo hechas esta semana, frente a las de tu rutina ---------- */
export function seriesDeLaSemana(state, hoy) {
  const plan = weeklySets(state);
  const lunes = ymd(mondayOf(hoy)), fin = ymd(addDays(mondayOf(hoy), 7));
  const hechas = {};
  sesionesDe(state).filter((s) => s.fecha >= lunes && s.fecha < fin).forEach((s) => {
    s.ejercicios.forEach((e) => { hechas[e.cat] = (hechas[e.cat] || 0) + e.series; });
  });
  const out = {};
  catIdsDe(state).forEach((k) => { out[k] = { hechas: hechas[k] || 0, plan: plan[k] || 0 }; });
  return out;
}

/* ---------- Tu máximo (1RM estimado) y cómo va cada ejercicio ---------- */
const DIAS_TENDENCIA = 42;
// estado: 'sube' | 'parado' | 'baja' | 'igual' | 'nuevo'. pct = cambio del 1RM en las últimas seis semanas
export function tendenciaDe(ex) {
  const h = historialEjercicio(ex);
  const conRm = h.registros.filter((r) => r.rm !== null);
  const regs = conRm.filter((r) => !r.seed);
  const ult = regs[regs.length - 1] || conRm[conRm.length - 1] || null;
  const base = { mejor: h.mejor1RM, ultimo: ult ? ult.rm : null, fecha: ult && !ult.seed ? ult.date : null, registros: regs.length, records: h.records, valores: regs.slice(-12).map((r) => r.rm) };
  if (regs.length < 2) return { ...base, estado: 'nuevo', pct: null };
  const corte = new Date(ult.date).getTime() - DIAS_TENDENCIA * 86400000;
  const ventana = regs.filter((r) => new Date(r.date).getTime() >= corte);
  const primero = ventana.length > 1 ? ventana[0] : regs[regs.length - 2];
  const pct = ((ult.rm - primero.rm) / primero.rm) * 100;
  const estado = pct >= 1 ? 'sube' : pct <= -2 ? 'baja' : ventana.length >= 4 ? 'parado' : 'igual';
  return { ...base, estado, pct };
}

// Todos los ejercicios de tu rutina con su máximo estimado, del más alto al más bajo
export function maximosDe(state) {
  return activeExerciseIds(state).map((id) => ({ id, ex: state.exercises[id], ...tendenciaDe(state.exercises[id]) }))
    .filter((x) => x.mejor !== null).sort((a, b) => b.mejor - a.mejor);
}

/* ---------- Pesos del próximo entreno (para la calculadora de discos) ---------- */
export function proximoEntreno(state, hoy) {
  const hoyK = ymd(hoy);
  for (let i = 0; i < 8; i++) {
    const k = ymd(addDays(hoy, i));
    const d = diaDeLaFecha(state, k);
    if (!d || (k === hoyK && ((state.entrenosNo || {})[k] || ((state.entrenosHechos || {})[k] && (state.entrenosAuto || {})[k] !== 'tocado')))) continue;
    return { day: d, fecha: k, dias: i };
  }
  const suyos = diasDe(state, gimnasioDe(state, hoyK));
  const activo = suyos.find((d) => d.id === (state.meta || {}).activeDay) || suyos[0] || null;
  return activo ? { day: activo, fecha: null, dias: null } : null;
}
export function pesosDelDia(state, day) {
  if (!day) return [];
  return idsDelDia(day, state.exercises).map((id) => {
    const ex = state.exercises[id];
    return { id, nombre: nombreDe(state, id), kg: pesoReps(ex.currentSets[indicePrincipal(ex.currentSets)]).peso };
  }).filter((x) => typeof x.kg === 'number' && x.kg > 0);
}

/* ---------- Diana: propuesta para los músculos que no has marcado ----------
   Solo propone cuando hay un dato claro: tus objetivos (los que has puesto tú) o varias semanas sin subir. La decisión siempre es tuya. */
export function propuestaDiana(state) {
  const cats = catsDe(state);
  const estados = (state.diana && state.diana.estados) || {};
  const porCat = {};
  activeExerciseIds(state).forEach((id) => { const ex = state.exercises[id]; (porCat[ex.cat] = porCat[ex.cat] || []).push(ex); });
  return catIdsDe(state).filter((k) => cats[k] && !estados[k] && porCat[k]).map((k) => {
    const pcts = porCat[k].map((ex) => {
      const o = ex.objetivo, best = bestSerie1(ex);
      return o && !o.sugerido && typeof o.value === 'number' && o.value > 0 && best !== null ? Math.min(1, best / o.value) * 100 : null;
    }).filter((x) => x !== null);
    if (pcts.length) {
      const v = Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length);
      return { id: k, estado: v >= 95 ? 'fuerte' : v < 75 ? 'debil' : 'intermedio', porque: 'Vas al ' + v + ' % de tus objetivos' };
    }
    const t = porCat[k].map((ex) => tendenciaDe(ex).estado).filter((x) => x !== 'nuevo' && x !== 'igual');
    if (t.length && !t.includes('sube')) return { id: k, estado: 'debil', porque: t.length === 1 ? 'Su ejercicio lleva semanas sin subir' : 'Ningún ejercicio sube desde hace semanas' };
    return null;
  }).filter(Boolean);
}
export function aplicarPropuesta(state, lista) {
  const estados = { ...state.diana.estados };
  lista.forEach((x) => { estados[x.id] = x.estado; });
  return { ...state, diana: { ...state.diana, estados } };
}

/* ---------- Días que han pasado desde la última vez que te pesaste ---------- */
export function diasSinPesarse(state, hoy) {
  const h = (state.peso && state.peso.historial) || [];
  if (!h.length) return null;
  const ult = h.reduce((m, r) => Math.max(m, new Date(r.date).getTime()), 0);
  return Math.max(0, Math.round((fromYmd(ymd(hoy)) - fromYmd(ymd(new Date(ult)))) / 86400000));
}

export const seriesDe = (ex) => (ex.currentSets || []).reduce((a, s) => a + effectiveCount(s), 0);

/* ---------- Para el glosario: qué hay de cada cosa en tu rutina ---------- */
const rutinaDeHoy = (state) => diasDe(state, gimnasioDe(state, ymd(new Date())));
export function seriesPorTipo(state) {
  const out = {};
  rutinaDeHoy(state).forEach((d) => idsDelDia(d, state.exercises).forEach((id) => {
    const ex = state.exercises[id];
    (ex.currentSets || []).forEach((s) => {
      if (!s) return;
      if (!out[s.tipo]) out[s.tipo] = { n: 0, ejemplo: ex.name };
      out[s.tipo].n += 1;
    });
  }));
  return out;
}
export const paresDe = (state) => rutinaDeHoy(state).reduce((a, d) => a + (d.alternos || []).length, 0);
