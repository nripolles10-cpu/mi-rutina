import { ejercicioDe } from '../data/ejercicios.js';
import { normalizeExercise } from '../state/migrate.js';
import { normalizeSet } from './training.js';
import { uid } from './format.js';
import { gimDe, hayGimnasios } from './gimnasios.js';

/* Añadir o cambiar un ejercicio desde el catálogo. Funciones puras: { state, id, recuperado }.
   Si ya lo tuviste y lo quitaste, vuelve el tuyo con su historial, sus notas y sus pesos en vez de uno vacío.
   Con dos gimnasios solo vuelve si era de ese mismo gimnasio: los pesos de uno no se mezclan con los del otro. */

function guardadoSinDia(state, e, gym) {
  if (!e.id) return null;
  const enUso = new Set(state.days.flatMap((d) => d.ids));
  return Object.keys(state.exercises)
    .filter((id) => { const c = !enUso.has(id) && gimDe(state, state.exercises[id]) === gym && ejercicioDe(state.exercises[id].name); return c && c.id === e.id; })
    .sort((a, b) => state.exercises[b].history.length - state.exercises[a].history.length)[0] || null;
}

function preparar(state, dayId, e) {
  const gym = gimDe(state, state.days.find((d) => d.id === dayId));
  const viejo = guardadoSinDia(state, e, gym);
  if (viejo) return { id: viejo, exercises: state.exercises, recuperado: state.exercises[viejo].history.length > 0 };
  const id = 'custom_' + uid();
  const ex = normalizeExercise({ name: e.nombre, cat: e.cat, comentario: '', ...(e.uni ? { lado: 'unilateral' } : {}), ...(hayGimnasios(state) ? { gym } : {}), currentSets: [normalizeSet({}, 0), normalizeSet({}, 1)], history: [] });
  return { id, exercises: { ...state.exercises, [id]: ex }, recuperado: false };
}

export function anadirEjercicio(state, dayId, e) {
  const p = preparar(state, dayId, e);
  return { id: p.id, recuperado: p.recuperado, state: { ...state, exercises: p.exercises, days: state.days.map((d) => (d.id === dayId ? { ...d, ids: d.ids.concat([p.id]) } : d)) } };
}

// El nuevo ocupa el sitio del anterior (también si alternaba con otro). El anterior sale del día pero no se borra.
export function cambiarEjercicio(state, dayId, exId, e) {
  const p = preparar(state, dayId, e);
  const pon = (id) => (id === exId ? p.id : id);
  return {
    id: p.id, recuperado: p.recuperado,
    state: { ...state, exercises: p.exercises, days: state.days.map((d) => (d.id !== dayId ? d : {
      ...d, ids: d.ids.map(pon),
      ...(d.alternos ? { alternos: d.alternos.map((x) => ({ ...x, a: pon(x.a), b: pon(x.b), activo: pon(x.activo) })) } : {}),
    })) },
  };
}
