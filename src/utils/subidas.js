/* =========================================================================
   PESOS QUE SUBEN SOLOS (opcional: preferencias.auto.subir, apagado de serie)
   Cuando un ejercicio del próximo entreno ya ha llegado a su máximo de repeticiones, la app le pone el peso nuevo.
   Solo sube, nunca baja, y no toca lo que ya hayas empezado hoy. Lo que ha cambiado se ve en Hoy y se deshace de uno en uno.
   meta.subidas = { fecha, dayId, lista: [{ id, de, a, antes }], no: { [id]: fecha del último registro } }
   ========================================================================= */
import { autoDe, idsDelDia, registroDe, saltadoHoy, tocadoHoy } from './auto.js';
import { clone, ymd } from './format.js';
import { proximoEntreno } from './panel.js';
import { aplicarSugerencia, indicePrincipal, pesoReps, sugerenciaProgresion } from './progresion.js';

const ultimoRegistro = (ex) => { const h = (ex.history || []).filter((x) => x && !x.seed); return h.length ? h[h.length - 1].date : ''; };
const datos = (state) => { const s = (state.meta || {}).subidas; return s && Array.isArray(s.lista) ? { no: {}, ...s } : null; };

// Las que están puestas y todavía no has visto o entrenado
export function subidasPuestas(state) {
  const s = datos(state);
  return s ? s.lista.filter((x) => state.exercises[x.id]) : [];
}

export function aplicarSubidas(state, ahora) {
  if (!autoDe(state).subir) return state;
  const hoyK = ymd(ahora);
  let s = datos(state) || { lista: [], no: {} };
  let cumplida = false;
  // Ese entreno ya está hecho: la lista ha cumplido
  if (s.lista.length && Object.keys(state.entrenosHechos || {}).some((k) => k >= s.fecha && state.entrenosHechos[k] === s.dayId && (state.entrenosAuto || {})[k] !== 'tocado')) { s = { ...s, lista: [] }; cumplida = true; }
  const prox = proximoEntreno(state, ahora);
  let exercises = state.exercises;
  let lista = s.lista;
  if (prox && prox.fecha) {
    idsDelDia(prox.day, exercises).forEach((id) => {
      const ex = exercises[id];
      if (registroDe(ex, hoyK) || tocadoHoy(ex, hoyK) || saltadoHoy(ex, hoyK) || s.no[id] === ultimoRegistro(ex)) return;
      const sug = sugerenciaProgresion(ex);
      if (sug.tipo !== 'subir' || sug.peso === null) return;
      const de = pesoReps(ex.currentSets[indicePrincipal(ex.currentSets)]).peso;
      exercises = { ...exercises, [id]: { ...ex, currentSets: aplicarSugerencia(ex, sug) } };
      lista = lista.filter((x) => x.id !== id).concat([{ id, de, a: sug.peso, antes: clone(ex.currentSets) }]);
    });
  }
  if (exercises === state.exercises && !cumplida) return state;
  const subidas = { ...s, lista, ...(exercises !== state.exercises ? { fecha: hoyK, dayId: prox.day.id } : {}) };
  return { ...state, exercises, meta: { ...state.meta, subidas } };
}

// «Volver»: deja el ejercicio como estaba y no lo vuelve a subir hasta que lo entrenes otra vez
export function deshacerSubida(state, id) {
  const s = datos(state);
  const x = s && s.lista.find((y) => y.id === id);
  if (!x || !state.exercises[id]) return state;
  return {
    ...state,
    exercises: { ...state.exercises, [id]: { ...state.exercises[id], currentSets: clone(x.antes) } },
    meta: { ...state.meta, subidas: { ...s, lista: s.lista.filter((y) => y.id !== id), no: { ...s.no, [id]: ultimoRegistro(state.exercises[id]) } } },
  };
}
export function subidasVistas(state) {
  const s = datos(state);
  return s ? { ...state, meta: { ...state.meta, subidas: { ...s, lista: [] } } } : state;
}
