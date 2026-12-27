/* Crear, renombrar, quitar gimnasios y elegir en cuál entrenas. Funciones puras: reciben el estado y devuelven otro. */
import { copiaEjercicio } from './entreno.js';
import { uid, ymd } from './format.js';
import { MAX_GIMNASIOS, diasDe, gimDe, gimnasiosDe, nombrePorDefecto, normalizarElegido } from './gimnasios.js';

// Copia un día de la rutina en un gimnasio: los ejercicios son nuevos (mismas series, sin historial) y no se mezclan con los otros
function copiarDias(state, dias, gym) {
  const exercises = { ...state.exercises };
  const ocupados = new Set(diasDe(state, gym).map((d) => d.semana).filter(Boolean));
  const mapa = {};
  const de = (id) => {
    if (!mapa[id]) {
      mapa[id] = 'custom_' + uid();
      const c = copiaEjercicio(exercises[id], '');
      ['marcasHoy', 'guardadoHoy', 'saltado'].forEach((k) => { delete c[k]; });
      exercises[mapa[id]] = { ...c, gym };
    }
    return mapa[id];
  };
  const nuevos = dias.map((d) => {
    const ids = d.ids.filter((id) => state.exercises[id]);
    const semana = d.semana && !ocupados.has(d.semana) ? d.semana : null;
    if (semana) ocupados.add(semana);
    return {
      ...JSON.parse(JSON.stringify(d)), id: 'day_' + uid(), gym, semana, semanaDesde: semana ? ymd(new Date()) : null, ids: ids.map(de),
      ...(d.alternos ? { alternos: d.alternos.filter((p) => p && ids.includes(p.a) && ids.includes(p.b)).map((p) => ({ a: de(p.a), b: de(p.b), activo: de(ids.includes(p.activo) ? p.activo : p.a) })) } : {}),
    };
  });
  return { state: { ...state, exercises, days: state.days.concat(nuevos) }, dias: nuevos };
}

// copiar: true = empieza con una copia de la rutina de «de» (o la del primero); false = vacío
export function crearGimnasio(state, { nombreActual, nombre, copiar, de }) {
  const antes = gimnasiosDe(state);
  if (antes.length >= MAX_GIMNASIOS) return { ok: false, state };
  const limpio = (t, i) => String(t || '').trim() || nombrePorDefecto(i);
  const base = antes.length ? antes : [{ id: 'g_' + uid(), nombre: limpio(nombreActual, 0) }];
  const nuevo = { id: 'g_' + uid(), nombre: limpio(nombre, base.length) };
  let st = { ...state, gimnasios: base.concat([nuevo]) };
  if (!antes.length) st = { ...st, days: st.days.map((d) => ({ ...d, gym: base[0].id })) };
  if (copiar) st = copiarDias(st, diasDe(st, de || base[0].id), nuevo.id).state;
  return { ok: true, id: nuevo.id, state: st };
}

export function copiarDiaA(state, dayId, gym) {
  const d = state.days.find((x) => x.id === dayId);
  if (!d || !gimnasiosDe(state).some((g) => g.id === gym)) return { ok: false, state };
  const r = copiarDias(state, [d], gym);
  return { ok: true, id: r.dias[0].id, state: { ...r.state, meta: { ...r.state.meta, activeDay: r.dias[0].id } } };
}

export function renombrarGimnasio(state, id, nombre) {
  return { ...state, gimnasios: gimnasiosDe(state).map((g) => (g.id === id ? { ...g, nombre } : g)) };
}

// Quita un gimnasio con sus días. Los ejercicios y sus registros se quedan guardados: siguen contando en el calendario y la racha
export function quitarGimnasio(state, id) {
  const l = gimnasiosDe(state);
  if (!l.some((g) => g.id === id)) return state;
  const quedan = l.filter((g) => g.id !== id);
  let days = state.days.filter((d) => gimDe(state, d) !== id).map((d) => ({ ...d, gym: gimDe(state, d) }));
  const next = { ...state, gimnasios: quedan };
  if (quedan.length < 2) {
    delete next.gimnasios;
    days = days.map((d) => { const x = { ...d }; delete x.gym; return x; });
  }
  const activo = days.some((d) => d.id === state.meta.activeDay) ? state.meta.activeDay : days.length ? days[0].id : null;
  return { ...next, days, meta: { ...state.meta, activeDay: activo } };
}

// Lo que haces en una fecha: { gym } cambia de gimnasio, { dia } elige un entreno concreto y null vuelve a lo previsto
export function elegirPara(state, fecha, que) {
  const elegido = { ...(state.elegido || {}) };
  if (que) elegido[fecha] = que; else delete elegido[fecha];
  const limpio = normalizarElegido(elegido);
  const next = { ...state };
  if (limpio) next.elegido = limpio; else delete next.elegido;
  return next;
}
