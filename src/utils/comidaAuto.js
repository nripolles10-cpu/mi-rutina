/* =========================================================================
   MENÚ APUNTADO SOLO
   Al acabar el día, lo que tenías en el menú de la semana pasa al diario si no lo apuntaste tú.
   · Si en una comida ya hay algo apuntado, esa comida no se toca.
   · Se quita con un toque ("No lo comí"), y ese día no se vuelve a apuntar.
   · Lo apuntado lleva auto: true y no cuenta para calcular tu gasto real (utils/health.js), porque no lo has confirmado.
   En los datos: preferencias.comidaAuto = { activo, desde, dias: { fecha: 'solo' | 'visto' | 'no' } }
   ========================================================================= */
import { MOMENTOS } from '../data/catalog.js';
import { DIAS_ATRAS, autoDe } from './auto.js';
import { recTotals } from './comida.js';
import { addDays, fromYmd, uid, ymd } from './format.js';

export function comidaAutoDe(state) { return { activo: true, desde: null, dias: {}, ...((state.preferencias && state.preferencias.comidaAuto) || {}) }; }

const conDias = (state, dias) => ({ ...state, preferencias: { ...state.preferencias, comidaAuto: { ...comidaAutoDe(state), dias } } });

// Entrada del diario para una receta del menú
export function entradaDePlan(momento, receta, raciones) {
  return { id: uid(), momento, nombre: receta.nombre, recetaId: receta.id, raciones, por: recTotals(receta, 1), ...recTotals(receta, raciones) };
}

// Apunta los días ya terminados. Devuelve el mismo estado si no hay nada que hacer.
export function revisarComidas(state, ahora) {
  const a = comidaAutoDe(state);
  if (!a.activo || !a.desde) return state;
  const pausa = autoDe(state).pausaHasta;
  const hoyK = ymd(ahora);
  const limite = ymd(addDays(fromYmd(hoyK), -60));
  const dias = {};
  Object.keys(a.dias).forEach((k) => { if (k >= limite) dias[k] = a.dias[k]; });
  let diario = state.comida.diario || {};
  let cambios = false;
  for (let i = DIAS_ATRAS; i >= 1; i--) {
    const k = ymd(addDays(fromYmd(hoyK), -i));
    if (k < a.desde || dias[k] || (pausa && k <= pausa)) continue;
    const plan = (state.comida.plan || {})[(fromYmd(k).getDay() + 6) % 7] || {};
    const lista = diario[k] || [];
    const nuevas = [];
    MOMENTOS.forEach(([m]) => {
      if (lista.some((e) => e.momento === m)) return;
      (plan[m] || []).forEach((it) => {
        const r = state.comida.recetas.find((x) => x.id === it.recetaId);
        if (r) nuevas.push({ ...entradaDePlan(m, r, it.raciones), auto: true });
      });
    });
    if (!nuevas.length) continue;
    diario = { ...diario, [k]: lista.concat(nuevas) };
    dias[k] = 'solo';
    cambios = true;
  }
  return cambios ? conDias({ ...state, comida: { ...state.comida, diario } }, dias) : state;
}

// Lo último que se ha apuntado solo y no has revisado: [{ fecha, comidas, kcal }]. Solo ayer, para no llenar la pantalla.
export function comidasPorRevisar(state, ahora) {
  const k = ymd(addDays(ahora, -1));
  if (comidaAutoDe(state).dias[k] !== 'solo') return [];
  const mias = (state.comida.diario[k] || []).filter((e) => e.auto);
  return mias.length ? [{ fecha: k, comidas: mias.length, kcal: Math.round(mias.reduce((n, e) => n + (Number(e.kcal) || 0), 0)) }] : [];
}

// "No lo comí": quita solo lo que apuntó la app ese día
export function quitarComidas(state, k) {
  const diario = { ...state.comida.diario };
  const quedan = (diario[k] || []).filter((e) => !e.auto);
  if (quedan.length) diario[k] = quedan; else delete diario[k];
  return conDias({ ...state, comida: { ...state.comida, diario } }, { ...comidaAutoDe(state).dias, [k]: 'no' });
}

// "Todo bien": lo que has visto pasa a contar como apuntado por ti
export function confirmarComidas(state, ahora) {
  const vistos = comidasPorRevisar(state, ahora).map((x) => x.fecha);
  if (!vistos.length) return state;
  const diario = { ...state.comida.diario }, dias = { ...comidaAutoDe(state).dias };
  vistos.forEach((k) => {
    diario[k] = diario[k].map((e) => { if (!e.auto) return e; const n = { ...e }; delete n.auto; return n; });
    dias[k] = 'visto';
  });
  return conDias({ ...state, comida: { ...state.comida, diario } }, dias);
}
