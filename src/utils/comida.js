import { OBJETIVOS } from '../data/catalog.js';
import { NUTRI_DB, ingMacros, mkRecetas } from '../data/recetas.js';
import { addDays, fmt, fromYmd, num, numOrNull, stripAcc, uid, ymd } from '../utils/format.js';
import { kcalOfMacros } from '../utils/health.js';

export function defaultComida() { return { recetas: mkRecetas(), favoritos: [], diario: {}, plan: {}, compra: {}, agua: { objetivo: 3, dias: {}, unidad: 'litros' }, compraExtra: [], cocinar: [], compraPlan: true, pasillos: {}, menu: { modo: 'repetir', cada: 1, dia: 0, ultimo: null, nuevo: null }, semanas: [], compraDesde: null }; }

// El agua se cuenta en litros (1 botella = 1 L). Los datos guardados antes en vasos (de 250 ml) se convierten solos.
export function normalizeAgua(a) {
  if (!a) return { objetivo: 3, dias: {}, unidad: 'litros' };
  if (a.unidad === 'litros') return { objetivo: a.objetivo || 3, dias: a.dias || {}, unidad: 'litros' };
  const dias = {};
  Object.keys(a.dias || {}).forEach((k) => { dias[k] = Math.round((a.dias[k] || 0) * 0.25 * 100) / 100; });
  return { objetivo: Math.round((a.objetivo || 12) * 0.25 * 2) / 2 || 3, dias: dias, unidad: 'litros' };
}

export function normalizeRecetas(list, seed) {
  const arr = Array.isArray(list) ? list : seed;
  return arr.filter((r) => r && typeof r === 'object').map((r) => ({
    id: r.id || 'r_' + uid(), nombre: r.nombre || 'Receta',
    tipo: ['desayuno', 'comida', 'cena', 'snack'].indexOf(r.tipo) !== -1 ? r.tipo : 'comida',
    objetivos: Array.isArray(r.objetivos) ? r.objetivos.filter((o) => OBJETIVOS[o]) : [], p: num(r.p), c: num(r.c), g: num(r.g),
    ingredientes: Array.isArray(r.ingredientes) ? r.ingredientes.filter((x) => x && typeof x === 'object').map((x) => ({ n: String(x.n || ''), q: numOrNull(x.q), u: String(x.u || '') })) : [],
    pasos: Array.isArray(r.pasos) ? r.pasos.map(String) : [], propia: !!r.propia, editada: !!r.editada,
  }));
}

// Macros de una lista de ingredientes con NUTRI_DB. desconocidos = ingredientes que no están en la tabla.
export function macrosFromIngredientes(ingredientes) {
  let p = 0, c = 0, g = 0;
  const desconocidos = [];
  (ingredientes || []).forEach((x) => {
    if (!x || !String(x.n || '').trim()) return;
    if (!NUTRI_DB[x.n]) { desconocidos.push(x.n); return; }
    const m = ingMacros(x.n, x.q, x.u);
    p += m[0]; c += m[1]; g += m[2];
  });
  return { p: Math.round(p), c: Math.round(c), g: Math.round(g), desconocidos };
}

export function recKcal(r) { return kcalOfMacros(r.p, r.c, r.g); }

export function recTotals(r, raciones) { return { kcal: recKcal(r) * raciones, p: r.p * raciones, c: r.c * raciones, g: r.g * raciones }; }

export function scaleQty(q, f) { return q === null || q === undefined || q === '' ? null : Math.round(Number(q) * f * 100) / 100; }

export function qtyText(q, u) { return (q === null ? '' : fmt(q, 2) + ' ') + (u || ''); }

export function toggleFavorita(commit, id) {
  commit((prev) => {
    const fav = prev.comida.favoritos || [];
    return { ...prev, comida: { ...prev.comida, favoritos: fav.indexOf(id) !== -1 ? fav.filter((x) => x !== id) : fav.concat([id]) } };
  });
}

export { listaCompra } from './compra.js';

/* ---------- Lo de siempre ----------
   Lo que más repites en ese momento del día (en 45 días, al menos 2 días distintos), para apuntarlo de un toque. */
export function habituales(comida, momento, fecha, max = 3) {
  const diario = (comida && comida.diario) || {};
  const desde = ymd(addDays(fromYmd(fecha), -45));
  const vistos = {};
  Object.keys(diario).filter((k) => k < fecha && k >= desde).sort().forEach((k) => {
    const hoy = {};
    (diario[k] || []).forEach((e) => {
      if (!e || e.momento !== momento || !e.nombre) return;
      const id = e.recetaId || 'm:' + stripAcc(e.nombre).toLowerCase().trim();
      const v = vistos[id] || (vistos[id] = { id, veces: 0 });
      if (!hoy[id]) { v.veces += 1; hoy[id] = true; }
      v.entrada = e; v.ultimo = k;
    });
  });
  return Object.values(vistos).filter((v) => v.veces >= 2 && (!v.entrada.recetaId || (comida.recetas || []).some((r) => r.id === v.entrada.recetaId)))
    .sort((a, b) => b.veces - a.veces || (a.ultimo < b.ultimo ? 1 : -1)).slice(0, max)
    .map(({ id, veces, entrada }) => {
      const copia = { ...entrada };
      delete copia.id; delete copia.auto; delete copia.fotoId; delete copia.momento;
      return { id, veces, entrada: copia };
    });
}
