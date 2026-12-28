/* El mismo ejercicio puede estar varias veces en un día (por ejemplo, con series normales y luego en rest-pause).
   Cada vez es un ejercicio aparte, con sus series, su peso y su historial. Aquí se numeran para distinguirlos. */
import { stripAcc } from './format.js';

const clave = (ex) => stripAcc(ex.name).toLowerCase().trim();

// { n, de }: qué vez es en su día y cuántas hay. Con uno solo, { n: 1, de: 1 }
export function vezDe(state, id) {
  const ex = state.exercises[id];
  if (!ex) return { n: 1, de: 1 };
  let r = { n: 1, de: 1 };
  (state.days || []).forEach((d) => {
    if (!d.ids.includes(id)) return;
    const iguales = d.ids.filter((x) => state.exercises[x] && clave(state.exercises[x]) === clave(ex));
    if (iguales.length > r.de) r = { n: iguales.indexOf(id) + 1, de: iguales.length };
  });
  return r;
}

// El nombre para listas y avisos: «Press banca (2.ª vez)» si en ese día ya está antes
export function nombreDe(state, id) {
  const ex = state.exercises[id];
  if (!ex) return '';
  const { n } = vezDe(state, id);
  return ex.name + (n > 1 ? ' (' + n + '.ª\u00A0vez)' : '');
}
