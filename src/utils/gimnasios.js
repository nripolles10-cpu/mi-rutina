/* =========================================================================
   DOS GIMNASIOS (o más), cada uno con su rutina, sus pesos y su nombre
   · Con un solo gimnasio no se guarda nada de esto: los datos son los de siempre.
   · state.gimnasios = [{ id, nombre }]          (solo si hay dos o más)
   · days[].gym      = id del gimnasio de ese día de rutina. Todos los días siguen juntos en state.days.
   · exercises[].gym = gimnasio para el que se creó (para no mezclar los pesos al volver a añadirlo)
   · state.elegido   = { 'AAAA-MM-DD': { gym?, dia? } } → lo que has elegido tú para esa fecha
   Funciones puras que solo leen; las que cambian los datos están en gimnasiosCambios.js.
   ========================================================================= */
import { fromYmd } from './format.js';

export const MAX_GIMNASIOS = 4;
const ES_FECHA = /^\d{4}-\d{2}-\d{2}$/;

export function gimnasiosDe(state) { return state && Array.isArray(state.gimnasios) && state.gimnasios.length > 1 ? state.gimnasios : []; }
export function hayGimnasios(state) { return gimnasiosDe(state).length > 1; }
export function nombreGim(state, id) { const g = gimnasiosDe(state).find((x) => x.id === id); return g ? g.nombre : ''; }

// Gimnasio de un día de la rutina o de un ejercicio (sin marca o con una que ya no existe: el primero). null si solo hay uno
export function gimDe(state, x) {
  const l = gimnasiosDe(state);
  if (!l.length) return null;
  return x && l.some((g) => g.id === x.gym) ? x.gym : l[0].id;
}
// Los días de rutina de un gimnasio. Con un solo gimnasio (o sin decir cuál), todos
export function diasDe(state, gym) {
  const days = (state && state.days) || [];
  return gym && hayGimnasios(state) ? days.filter((d) => gimDe(state, d) === gym) : days;
}
// [{ id, nombre, dias }]: para pintar listas y archivos separados por gimnasio. Con uno solo, un grupo sin nombre
export function porGimnasio(state) {
  const l = gimnasiosDe(state);
  return l.length ? l.map((g) => ({ ...g, dias: diasDe(state, g.id) })) : [{ id: null, nombre: '', dias: diasDe(state) }];
}
// Nombre del gimnasio en el que haces un ejercicio ('' con un solo gimnasio o si no está en ningún día)
export function gimDeEjercicio(state, exId) {
  if (!hayGimnasios(state)) return '';
  const d = state.days.find((x) => x.ids.includes(exId));
  return d ? nombreGim(state, gimDe(state, d)) : '';
}

const semanaDe = (fecha) => ((fromYmd(fecha).getDay() + 6) % 7) + 1;
const elegidoEl = (state, fecha) => (state.elegido || {})[fecha] || null;
const diaPorId = (state, id) => (id && (state.days || []).find((d) => d.id === id)) || null;

// El último gimnasio en el que entrenaste (o que elegiste) hasta esa fecha
function ultimoUsado(state, fecha) {
  const hechos = state.entrenosHechos || {}, elegidos = state.elegido || {};
  let mejor = null, gym = null;
  Object.keys(hechos).concat(Object.keys(elegidos)).forEach((k) => {
    if (k > fecha || (mejor && k <= mejor)) return;
    const d = diaPorId(state, hechos[k]);
    const e = elegidos[k];
    const g = d ? gimDe(state, d) : e && gimnasiosDe(state).some((x) => x.id === e.gym) ? e.gym : null;
    if (g) { mejor = k; gym = g; }
  });
  return gym;
}

/* ¿En qué gimnasio entrenas esa fecha?
   1. donde ya has entrenado; 2. el que elegiste; 3. si ese día de la semana solo toca en uno, ese; 4. el último que usaste */
export function gimnasioDe(state, fecha) {
  const l = gimnasiosDe(state);
  if (!l.length) return null;
  const hecho = diaPorId(state, (state.entrenosHechos || {})[fecha]);
  if (hecho) return gimDe(state, hecho);
  const e = elegidoEl(state, fecha);
  if (e) {
    const d = diaPorId(state, e.dia);
    if (d) return gimDe(state, d);
    if (l.some((g) => g.id === e.gym)) return e.gym;
  }
  const sem = semanaDe(fecha);
  const conEntreno = l.filter((g) => diasDe(state, g.id).some((d) => d.semana === sem));
  if (conEntreno.length === 1) return conEntreno[0].id;
  return ultimoUsado(state, fecha) || l[0].id;
}

// El entreno de esa fecha: el que elegiste tú o el que toca ese día de la semana en ese gimnasio
export function diaPrevisto(state, fecha) {
  const e = elegidoEl(state, fecha);
  const d = e && diaPorId(state, e.dia);
  if (d) return d;
  const sem = semanaDe(fecha);
  return diasDe(state, gimnasioDe(state, fecha)).find((x) => x.semana === sem) || null;
}

// Hoy no tiene entreno puesto en el gimnasio que has elegido (o su rutina no lleva días de la semana): el siguiente al último que hiciste allí.
// Es solo una propuesta: mientras no la aceptes o toques algo, no cuenta como «lo que toca» ni se apunta sola.
export function diaPropuesto(state, fecha) {
  const gym = gimnasioDe(state, fecha);
  if (!gym || diaPrevisto(state, fecha)) return null;
  const dias = diasDe(state, gym);
  if (dias.some((d) => d.semana) && !elegidoEl(state, fecha)) return null; // allí tienes tus días y hoy descansas
  const conEjercicios = dias.filter((d) => d.ids.length);
  const l = conEjercicios.length ? conEjercicios : dias;
  const hechos = state.entrenosHechos || {};
  const ultimo = Object.keys(hechos).filter((k) => k < fecha && l.some((d) => d.id === hechos[k])).sort().pop();
  return l[(l.findIndex((d) => ultimo && d.id === hechos[ultimo]) + 1) % l.length] || null;
}

// ¿Está este ejercicio en la rutina de ese gimnasio?
export function esDelGimnasio(state, exId, gym) { return diasDe(state, gym).some((d) => d.ids.includes(exId)); }

/* ---------- Reparar lo guardado ---------- */
export function normalizarGimnasios(x) {
  if (!Array.isArray(x)) return null;
  const vistos = {};
  const out = x.filter((g) => g && typeof g === 'object' && typeof g.id === 'string' && g.id && !vistos[g.id] && (vistos[g.id] = true))
    .slice(0, MAX_GIMNASIOS).map((g, i) => ({ id: g.id, nombre: typeof g.nombre === 'string' && g.nombre.trim() ? g.nombre : nombrePorDefecto(i) }));
  return out.length > 1 ? out : null;
}
export const nombrePorDefecto = (i) => 'Gimnasio ' + 'ABCDEFGH'[i % 8];

export function normalizarElegido(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const out = {};
  Object.keys(x).filter((k) => ES_FECHA.test(k) && x[k] && typeof x[k] === 'object').sort().slice(-120).forEach((k) => {
    const e = {};
    if (typeof x[k].gym === 'string' && x[k].gym) e.gym = x[k].gym;
    if (typeof x[k].dia === 'string' && x[k].dia) e.dia = x[k].dia;
    if (e.gym || e.dia) out[k] = e;
  });
  return Object.keys(out).length ? out : null;
}
