import { ejercicioDe } from '../data/ejercicios.js';
import { normalizeExercise } from '../state/migrate.js';
import { normalizeSet } from './training.js';
import { uid } from './format.js';

/* Añadir o cambiar un ejercicio desde el catálogo. Funciones puras: { state, id, recuperado }.
   Si ya lo tuviste y lo quitaste, vuelve el tuyo con su historial, sus notas y sus pesos en vez de uno vacío. */

function guardadoSinDia(state, e) {
  if (!e.id) return null;
  const enUso = new Set(state.days.flatMap((d) => d.ids));
  return Object.keys(state.exercises)
    .filter((id) => { const c = !enUso.has(id) && ejercicioDe(state.exercises[id].name); return c && c.id === e.id; })
    .sort((a, b) => state.exercises[b].history.length - state.exercises[a].history.length)[0] || null;
}

function preparar(state, e) {
  const viejo = guardadoSinDia(state, e);
  if (viejo) return { id: viejo, exercises: state.exercises, recuperado: state.exercises[viejo].history.length > 0 };
  const id = 'custom_' + uid();
  const ex = normalizeExercise({ name: e.nombre, cat: e.cat, comentario: '', ...(e.uni ? { lado: 'unilateral' } : {}), currentSets: [normalizeSet({}, 0), normalizeSet({}, 1)], history: [] });
  return { id, exercises: { ...state.exercises, [id]: ex }, recuperado: false };
}

export function anadirEjercicio(state, dayId, e) {
  const p = preparar(state, e);
  return { id: p.id, recuperado: p.recuperado, state: { ...state, exercises: p.exercises, days: state.days.map((d) => (d.id === dayId ? { ...d, ids: d.ids.concat([p.id]) } : d)) } };
}

// El nuevo ocupa el sitio del anterior (también si alternaba con otro). El anterior sale del día pero no se borra.
export function cambiarEjercicio(state, dayId, exId, e) {
  const p = preparar(state, e);
  const pon = (id) => (id === exId ? p.id : id);
  return {
    id: p.id, recuperado: p.recuperado,
    state: { ...state, exercises: p.exercises, days: state.days.map((d) => (d.id !== dayId ? d : {
      ...d, ids: d.ids.map(pon),
      ...(d.alternos ? { alternos: d.alternos.map((x) => ({ ...x, a: pon(x.a), b: pon(x.b), activo: pon(x.activo) })) } : {}),
    })) },
  };
}
