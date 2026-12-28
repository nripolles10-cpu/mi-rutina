/* =========================================================================
   REGISTRO AUTOMÁTICO DEL ENTRENO
   · Si hoy tocas pesos o repeticiones, el entreno se detecta y se guarda solo.
   · Si hoy tocaba entrenar y no has tocado nada, al llegar tu hora (o la próxima vez que abras la app)
     se apunta como hecho con los pesos que ya tenías.
   · Siempre se puede quitar con un toque ("No fui"), y entonces no se vuelve a apuntar.
   Funciones puras: reciben el estado y la hora, y devuelven un estado nuevo (o el mismo si no hay nada que hacer).

   En los datos:
   · entrenosHechos[fecha] = idDelDía (igual que siempre: es lo que pinta el calendario)
   · entrenosAuto[fecha]   = 'tocado' (en marcha) | 'cerrado' (completo) | 'solo' (apuntado sin tocar nada) | 'visto'
   · entrenosNo[fecha]     = true (dijiste que no fuiste)
   · los registros que escribe la app llevan auto: true y conf: [series que confirmaste tú]
   ========================================================================= */
import { addDays, clone, fromYmd, ymd } from './format.js';
import { nombreDe } from './nombres.js';
import { firmaSets, marcasDeHoy, pesosDeHoy, tieneReps } from './entreno.js';
import { diaPrevisto, diaPropuesto, esDelGimnasio, gimDe, gimnasioDe, nombreGim } from './gimnasios.js';
import { elegirPara } from './gimnasiosCambios.js';
import { computeScore, serieUno } from './training.js';

export const AUTO_DEFECTO = { activo: true, sinTocar: true, hora: '22:00', aviso: true, desde: null, pausaHasta: null };
export const DIAS_ATRAS = 7;
export const AVISO_ID_BASE = 4000; // ids 4000–4099 reservados para el aviso de la noche

export function autoDe(state) { return { ...AUTO_DEFECTO, ...((state.preferencias && state.preferencias.auto) || {}) }; }
export const semanaDeFecha = (f) => ((f.getDay() + 6) % 7) + 1; // 1 = lunes … 7 = domingo

// Ejercicios que se hacen ese día (de cada pareja de alternos, el que toca)
export function idsDelDia(day, exercises) {
  const fuera = {};
  ((day && day.alternos) || []).forEach((p) => {
    if (!p || p.a === p.b || !day.ids.includes(p.a) || !day.ids.includes(p.b) || !exercises[p.a] || !exercises[p.b]) return;
    fuera[p.activo === p.b ? p.a : p.b] = true;
  });
  return ((day && day.ids) || []).filter((id) => exercises[id] && !fuera[id]);
}

const esDe = (h, k) => !!(h && !h.seed && h.date && ymd(new Date(h.date)) === k);
export const registroDe = (ex, k) => ((ex && ex.history) || []).find((h) => esDe(h, k)) || null;
export const tocadoHoy = (ex, k) => marcasDeHoy(ex, k).length > 0 || pesosDeHoy(ex, k).length > 0;
export const saltadoHoy = (ex, k) => !!ex && ex.saltado === k;

function tieneDatos(ex) {
  return (ex.currentSets || []).some((s) => tieneReps(s) || typeof s.weight === 'number' || (s.drops || []).some((d) => d && typeof d.weight === 'number'));
}

// El entreno que toca en una fecha (en el gimnasio de ese día, o el que hayas elegido tú): utils/gimnasios.js
export const diaDeLaFecha = diaPrevisto;

// ¿Qué día de la rutina estás haciendo? El que tenga más ejercicios tocados hoy; si empatan, el que toca hoy (o el propuesto, si has dicho que vas a ese gimnasio o ya has hecho una serie).
// Para no confundir un retoque suelto con un entreno, un día que no toca hoy necesita al menos dos ejercicios.
// Si has dicho en qué gimnasio estás, lo que guardaste antes en otro ya no cuenta para esto: solo lo que toques después.
export function detectarDia(state, k) {
  const toca = diaDeLaFecha(state, k);
  const propuesto = toca ? null : diaPropuesto(state, k);
  const elegido = ((state.elegido || {})[k] || {}).gym;
  const enUno = !!elegido && gimDe(state, { gym: elegido }) === elegido;
  let mejor = null;
  (state.days || []).forEach((d) => {
    const ids = d.ids.filter((id) => state.exercises[id]);
    const fuera = enUno && gimDe(state, d) !== elegido;
    const n = ids.filter((id) => tocadoHoy(state.exercises[id], k) || (!fuera && registroDe(state.exercises[id], k))).length;
    const esHoy = toca ? toca.id === d.id : !!propuesto && propuesto.id === d.id && (enUno || ids.some((id) => marcasDeHoy(state.exercises[id], k).length > 0));
    if (n < (esHoy ? 1 : Math.min(2, ids.length)) || n === 0) return;
    if (!mejor || n > mejor.n || (n === mejor.n && esHoy)) mejor = { id: d.id, n };
  });
  return mejor ? mejor.id : null;
}

// Guarda (o actualiza) el registro de un ejercicio en una fecha, en su sitio por orden de fecha
function ponerRegistro(ex, k, cuando) {
  const firma = firmaSets(ex.currentSets);
  const prev = registroDe(ex, k);
  const conf = Array.from(new Set(marcasDeHoy(ex, k))).sort((a, b) => a - b);
  if (prev && firmaSets(prev.sets) === firma && (!prev.auto || JSON.stringify(prev.conf || []) === JSON.stringify(conf))) {
    return ex.guardadoHoy && ex.guardadoHoy.fecha === k && ex.guardadoHoy.firma === firma ? ex : { ...ex, guardadoHoy: { fecha: k, firma } };
  }
  const entrada = { date: prev ? prev.date : cuando.toISOString(), sets: clone(ex.currentSets), ...(prev && !prev.auto ? {} : { auto: true }), conf };
  const hist = ex.history || [];
  let nuevo;
  if (prev) nuevo = hist.map((h) => (h === prev ? entrada : h));
  else {
    let i = hist.length;
    while (i > 0 && !hist[i - 1].seed && new Date(hist[i - 1].date) > cuando) i -= 1;
    nuevo = hist.slice(0, i).concat([entrada], hist.slice(i));
  }
  return { ...ex, history: nuevo, guardadoHoy: { fecha: k, firma } };
}

// Récord de la primera serie frente a todo lo anterior a esa fecha
function esRecord(ex, k) {
  const r = registroDe(ex, k);
  const s = r ? computeScore(serieUno(r.sets)) : 0;
  if (!s) return false;
  const antes = (ex.history || []).filter((h) => h && !esDe(h, k)).reduce((m, h) => Math.max(m, computeScore(serieUno(h.sets))), 0);
  return antes > 0 && s > antes;
}

// Guarda lo que llevas tocado hoy. Devuelve { state, dayId, nuevo (acaba de detectarse), records: [nombres] }
export function sincronizarHoy(state, ahora) {
  const nada = { state, dayId: null, nuevo: false, records: [] };
  const a = autoDe(state);
  const k = ymd(ahora);
  if (!a.activo) return nada;
  const dijoNo = !!(state.entrenosNo || {})[k];
  // Dijiste que hoy no ibas y luego has tocado al menos dos ejercicios: al final sí has ido
  if (dijoNo && Object.keys(state.exercises).filter((id) => tocadoHoy(state.exercises[id], k) && !registroDe(state.exercises[id], k)).length < 2) return nada;
  const dayId = detectarDia(state, k);
  if (!dayId) return nada;
  const records = [];
  let exercises = state.exercises;
  Object.keys(exercises).forEach((id) => {
    const ex = exercises[id];
    if (!tocadoHoy(ex, k) || saltadoHoy(ex, k)) return;
    const n = ponerRegistro(ex, k, ahora);
    if (n === ex) return;
    if (!esRecord(ex, k) && esRecord(n, k)) records.push(nombreDe(state, id));
    exercises = { ...exercises, [id]: n };
  });
  const hechos = state.entrenosHechos || {};
  const autos = state.entrenosAuto || {};
  const yaManual = !!hechos[k] && !autos[k];
  // Un día apuntado solo sigue «por revisar» mientras no toques algo de ese mismo entreno
  const tocoEse = (state.days.find((d) => d.id === dayId) || { ids: [] }).ids.some((id) => tocadoHoy(exercises[id], k));
  const nuevo = !hechos[k];
  let next = exercises === state.exercises ? state : { ...state, exercises };
  if (dijoNo) { const no = { ...state.entrenosNo }; delete no[k]; next = { ...next, entrenosNo: no }; }
  if (!yaManual && (hechos[k] !== dayId || !autos[k] || (autos[k] === 'solo' && tocoEse))) {
    next = { ...next, entrenosHechos: { ...hechos, [k]: dayId }, entrenosAuto: { ...autos, [k]: autos[k] === 'cerrado' ? 'cerrado' : 'tocado' } };
  }
  return { state: next, dayId, nuevo, records };
}

// Apunta un entreno completo: los ejercicios del día que falten se guardan con sus pesos actuales
export function cerrarDia(state, k, dayId, ahora, marca) {
  const day = (state.days || []).find((d) => d.id === dayId);
  if (!day) return state;
  const cuando = ymd(ahora) === k ? ahora : new Date(fromYmd(k).getTime() + 20 * 3600000);
  let exercises = state.exercises;
  idsDelDia(day, exercises).forEach((id) => {
    const ex = exercises[id];
    if (registroDe(ex, k) || saltadoHoy(ex, k) || !tieneDatos(ex)) return;
    exercises = { ...exercises, [id]: ponerRegistro(ex, k, cuando) };
  });
  const no = { ...(state.entrenosNo || {}) };
  delete no[k];
  return { ...state, exercises, entrenosNo: no, entrenosHechos: { ...(state.entrenosHechos || {}), [k]: dayId }, entrenosAuto: { ...(state.entrenosAuto || {}), [k]: marca || 'cerrado' } };
}

// "Hice otro entreno": ese día pasa a ser otro (de cualquier gimnasio) y lo que se apuntó del anterior se quita
export function cambiarEntreno(state, k, dayId, ahora) {
  const day = (id) => (state.days || []).find((d) => d.id === id);
  const nuevo = day(dayId), viejo = day((state.entrenosHechos || {})[k]);
  if (!nuevo) return state;
  const exercises = { ...state.exercises };
  ((viejo && viejo.ids) || []).forEach((id) => { if (exercises[id] && !nuevo.ids.includes(id)) exercises[id] = sinLoAutomatico(exercises[id], k); });
  return cerrarDia({ ...state, exercises }, k, dayId, ahora, 'cerrado');
}

/* Hoy entrenas en otro gimnasio.
   · Sin nada empezado, o con un entreno en marcha en otro (se deja: los pesos que has puesto se quedan, pero hoy ya no cuenta).
   · Con el entreno ya hecho no cambia nada: eso se corrige con «Hice otro entreno». */
export function cambiarGimnasio(state, k, gym) {
  const e = enOtroGimnasio(state, k, gym);
  if (e && e.hecho) return state;
  const exercises = { ...state.exercises };
  Object.keys(exercises).filter((id) => !esDelGimnasio(state, id, gym)).forEach((id) => {
    const ex = sinLoAutomatico(exercises[id], k);
    exercises[id] = ex;
    if (tocadoHoy(ex, k)) { exercises[id] = { ...ex }; delete exercises[id].marcasHoy; }
  });
  const st = { ...state, exercises };
  if (e && e.day) {
    st.entrenosHechos = { ...state.entrenosHechos }; delete st.entrenosHechos[k];
    st.entrenosAuto = { ...state.entrenosAuto }; delete st.entrenosAuto[k];
  }
  return elegirPara(st, k, { gym });
}
// Lo que ya llevas ese día en un gimnasio que no es este: { day, hecho, ejercicios } o null si no has empezado nada
export function enOtroGimnasio(state, k, gym) {
  const day = (state.days || []).find((d) => d.id === (state.entrenosHechos || {})[k]) || null;
  const ejercicios = Object.keys(state.exercises).filter((id) => !esDelGimnasio(state, id, gym) && marcasDeHoy(state.exercises[id], k).length).length;
  if (day && gimDe(state, day) !== gym) {
    return { day, hecho: (state.entrenosAuto || {})[k] !== 'tocado', ejercicios: day.ids.filter((id) => state.exercises[id] && tocadoHoy(state.exercises[id], k)).length };
  }
  return !day && ejercicios ? { day: null, hecho: false, ejercicios } : null;
}

/* ¿Escribir este peso o estas repeticiones es montar la rutina y no entrenar? Con dos o más gimnasios y el candado abierto, sí lo es
   si el ejercicio nunca lo has hecho o si es de un gimnasio en el que hoy no estás. Así preparar en casa la rutina del otro no se
   apunta como entreno. Si ya llevas a medias justo ese día (y añades uno sobre la marcha), sí es entrenar. */
export function estaMontando(state, id, k) {
  const ex = state.exercises[id];
  const gym = gimnasioDe(state, k);
  if (!ex || !gym || !state.meta.editMode) return false;
  const enMarcha = (state.days || []).find((d) => d.id === (state.entrenosHechos || {})[k]);
  if (enMarcha && enMarcha.ids.includes(id)) return false;
  return !(ex.history || []).some((h) => h && !h.seed) || !esDelGimnasio(state, id, gym);
}

export function haPasadoLaHora(ahora, hora) {
  const m = /^(\d{1,2}):(\d{2})$/.exec(String(hora || ''));
  return !!m && ahora.getHours() * 60 + ahora.getMinutes() >= Number(m[1]) * 60 + Number(m[2]);
}

// Revisa hoy y los días anteriores. Devuelve { state, apuntados: [{ fecha, dayId, solo }], records, nuevo }
export function revisarEntrenos(state, ahora) {
  const a = autoDe(state);
  if (!a.activo) return { state, apuntados: [], records: [], nuevo: false };
  const hoyK = ymd(ahora);
  const s0 = sincronizarHoy(state, ahora);
  let st = s0.state;
  const apuntados = [];
  for (let i = DIAS_ATRAS; i >= 0; i--) {
    const k = ymd(addDays(fromYmd(hoyK), -i));
    if (k === hoyK && !haPasadoLaHora(ahora, a.hora)) continue;
    if ((st.entrenosNo || {})[k]) continue;
    const hecho = (st.entrenosHechos || {})[k];
    const auto = (st.entrenosAuto || {})[k];
    if (hecho) {
      // Entrenaste ese día y lo detectó la app: se completan los ejercicios que no tocaste
      if (auto === 'tocado') st = cerrarDia(st, k, hecho, ahora, 'cerrado');
      continue;
    }
    if (!a.sinTocar || (a.pausaHasta && k <= a.pausaHasta)) continue;
    const day = diaDeLaFecha(st, k);
    if (!day || !idsDelDia(day, st.exercises).length) continue;
    // Nunca hacia atrás de cuando se activó esto o de cuando le pusiste ese día de la semana
    if (!a.desde || k < a.desde || (day.semanaDesde && k < day.semanaDesde)) continue;
    if (Object.keys(st.exercises).some((id) => registroDe(st.exercises[id], k))) continue; // ese día ya guardaste algo a mano
    st = cerrarDia(st, k, day.id, ahora, 'solo');
    apuntados.push({ fecha: k, dayId: day.id, solo: true });
  }
  // Si hoy se ha apuntado solo, entra también lo que hubieras tocado de otro entreno
  if (apuntados.some((x) => x.fecha === hoyK)) st = sincronizarHoy(st, ahora).state;
  return { state: st, apuntados, records: s0.records, nuevo: s0.nuevo };
}

// Un ejercicio sin lo que la app escribió ese día (los registros hechos a mano se quedan).
// Lo que estaba en azul ese día sin guardar a mano deja de contar: si luego tocas pesos, se detecta de nuevo.
function sinLoAutomatico(original, k) {
  let ex = original;
  const hist = (ex.history || []).filter((h) => !(esDe(h, k) && h.auto));
  if (tocadoHoy(ex, k) && !hist.some((h) => esDe(h, k))) { ex = { ...ex }; delete ex.marcasHoy; }
  if (hist.length === (ex.history || []).length) return ex;
  const n = { ...ex, history: hist };
  if (n.guardadoHoy && n.guardadoHoy.fecha === k) delete n.guardadoHoy;
  return n;
}

// "No fui": quita el entreno de esa fecha y los registros que escribió la app
export function quitarEntreno(state, k) {
  const exercises = {};
  Object.keys(state.exercises).forEach((id) => { exercises[id] = sinLoAutomatico(state.exercises[id], k); });
  const hechos = { ...(state.entrenosHechos || {}) }; delete hechos[k];
  const autos = { ...(state.entrenosAuto || {}) }; delete autos[k];
  return { ...state, exercises, entrenosHechos: hechos, entrenosAuto: autos, entrenosNo: { ...(state.entrenosNo || {}), [k]: true } };
}

// "Este no lo he hecho hoy": el ejercicio no se guarda hoy (o se quita lo que había escrito la app)
export function saltarEjercicio(state, id, k) {
  const ex = state.exercises[id];
  if (!ex) return state;
  if (saltadoHoy(ex, k)) { const n = { ...ex }; delete n.saltado; return { ...state, exercises: { ...state.exercises, [id]: n } }; }
  const n = { ...ex, saltado: k, history: (ex.history || []).filter((h) => !(esDe(h, k) && h.auto)) };
  if (n.guardadoHoy && n.guardadoHoy.fecha === k && !registroDe(n, k)) delete n.guardadoHoy;
  return { ...state, exercises: { ...state.exercises, [id]: n } };
}

// Entrenos que la app ha apuntado sola y todavía no has visto (para enseñarlos en Hoy)
export function porRevisar(state) {
  const autos = state.entrenosAuto || {};
  return Object.keys(autos).filter((k) => autos[k] === 'solo' && (state.entrenosHechos || {})[k]).sort().reverse()
    .map((k) => ({ fecha: k, day: (state.days || []).find((d) => d.id === state.entrenosHechos[k]) || null }));
}
export function marcarVistos(state) {
  const autos = { ...(state.entrenosAuto || {}) };
  Object.keys(autos).forEach((k) => { if (autos[k] === 'solo') autos[k] = 'visto'; });
  return { ...state, entrenosAuto: autos };
}

/* ---------- Días de la semana deducidos de tu historial ---------- */

// Mira en qué día de la semana sueles hacer cada entreno. Devuelve { dayId: 1..7 } solo con lo que está claro.
export function deducirSemana(state, ahora) {
  const desde = addDays(ahora || new Date(), -70);
  const votos = {};
  const sumar = (dayId, sem) => { votos[dayId] = votos[dayId] || {}; votos[dayId][sem] = (votos[dayId][sem] || 0) + 1; };
  const fechas = {};
  Object.keys(state.entrenosHechos || {}).forEach((k) => { if (fromYmd(k) >= desde) fechas[k] = state.entrenosHechos[k]; });
  const porFecha = {};
  Object.keys(state.exercises || {}).forEach((id) => (state.exercises[id].history || []).forEach((h) => {
    if (!h || h.seed || !h.date) return;
    const t = new Date(h.date);
    if (isNaN(t.getTime()) || t < desde) return;
    const k = ymd(t);
    (porFecha[k] = porFecha[k] || {})[id] = true;
  }));
  Object.keys(porFecha).forEach((k) => {
    if (fechas[k]) return;
    let mejor = null;
    (state.days || []).forEach((d) => { const n = d.ids.filter((id) => porFecha[k][id]).length; if (n >= Math.min(2, d.ids.length) && n > 0 && (!mejor || n > mejor.n)) mejor = { id: d.id, n }; });
    if (mejor) fechas[k] = mejor.id;
  });
  Object.keys(fechas).forEach((k) => sumar(fechas[k], semanaDeFecha(fromYmd(k))));
  const cand = [];
  (state.days || []).forEach((d) => {
    const v = votos[d.id] || {};
    const total = Object.keys(v).reduce((a, s) => a + v[s], 0);
    Object.keys(v).forEach((s) => { if (v[s] >= 2 && v[s] / total >= 0.5) cand.push({ id: d.id, gym: gimDe(state, d), sem: Number(s), n: v[s] }); });
  });
  cand.sort((a, b) => b.n - a.n);
  // Un entreno por día de la semana en cada gimnasio
  const out = {}, usados = {};
  cand.forEach((c) => { const hueco = c.gym + '|' + c.sem; if (out[c.id] || usados[hueco]) return; out[c.id] = c.sem; usados[hueco] = true; });
  return out;
}

/* ---------- Aviso de la noche ---------- */

// Avisos de las próximas semanas: uno por cada día con entreno asignado. Devuelve [{ id, at, title, body, extra }]
export function avisosDeEntreno(state, ahora, semanas) {
  const a = autoDe(state);
  const m = /^(\d{1,2}):(\d{2})$/.exec(a.hora);
  if (!a.activo || !a.aviso || !m) return [];
  const out = [];
  const n = (semanas || 4) * 7;
  for (let i = 0; i < n && out.length < 60; i++) {
    const f = addDays(fromYmd(ymd(ahora)), i);
    const k = ymd(f);
    f.setHours(Number(m[1]), Number(m[2]), 0, 0);
    if (f.getTime() <= ahora.getTime() + 30000) continue;
    if ((state.entrenosHechos || {})[k] || (state.entrenosNo || {})[k] || (a.pausaHasta && k <= a.pausaHasta)) continue;
    const day = diaDeLaFecha(state, k);
    if (!day) continue;
    const donde = nombreGim(state, gimDe(state, day));
    out.push({
      id: AVISO_ID_BASE + out.length, at: f.getTime(), title: '¿Has hecho ' + day.label + '?',
      body: (donde ? donde + '. ' : '') + (a.sinTocar ? 'Lo apunto como hecho con tus pesos. Si hoy no has ido, toca «Hoy no».' : 'Toca «Sí, hecho» y queda registrado.'),
      extra: { que: 'entreno', fecha: k, dayId: day.id },
    });
  }
  return out;
}
