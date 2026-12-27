/* =========================================================================
   MENÚ DE LA SEMANA: platos fijos, semanas guardadas y cambio automático
   El menú (comida.plan) es una semana de lunes (0) a domingo (6) que se repite sola.
   · Un plato fijo es un plato del menú con fijo: true. No cambia al rellenar, al cambiar la semana ni al poner una guardada.
   · comida.menu = { modo: 'repetir' | 'cambiar', cada: semanas, dia: 0-6, ultimo: fecha, nuevo: { fecha, anterior } | null }
   · comida.semanas = [{ id, nombre, fecha, plan, auto }]. auto: la guardó la app al cambiar el menú.
   Funciones puras.
   ========================================================================= */
import { DIAS_SEMANA, MOMENTOS } from '../data/catalog.js';
import { compraPorPasillos, rellenarSemana } from './compra.js';
import { addDays, fmtDateLong, fromYmd, uid, ymd } from './format.js';
import { effNutri } from './health.js';

const MOM = MOMENTOS.map((m) => m[0]);
const DIAS = [0, 1, 2, 3, 4, 5, 6];
const MAX_AUTO = 4;          // semanas que guarda la app por su cuenta
const DIAS_COMPRA = 6;       // a los 6 días de empezar a tachar, la compra vuelve a estar limpia

export const MENU_BASE = { modo: 'repetir', cada: 1, dia: 0, ultimo: null, nuevo: null };
export function menuDe(comida) { return { ...MENU_BASE, ...((comida && comida.menu) || {}) }; }

const esObjeto = (x) => !!x && typeof x === 'object' && !Array.isArray(x);
const esFecha = (x) => typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x);

const hayMarcas = (c) => Object.values(esObjeto(c.compra) ? c.compra : {}).some(Boolean) || (Array.isArray(c.compraExtra) && c.compraExtra.some((e) => e && e.hecho));

export function normalizarMenu(c) {
  const x = esObjeto(c) ? c : {};
  const m = esObjeto(x.menu) ? x.menu : {};
  return {
    menu: {
      modo: m.modo === 'cambiar' ? 'cambiar' : 'repetir',
      cada: [1, 2, 3, 4].includes(m.cada) ? m.cada : 1,
      dia: DIAS.includes(m.dia) ? m.dia : 0,
      ultimo: esFecha(m.ultimo) ? m.ultimo : null,
      nuevo: esObjeto(m.nuevo) && esFecha(m.nuevo.fecha) ? { fecha: m.nuevo.fecha, anterior: m.nuevo.anterior || null } : null,
    },
    semanas: (Array.isArray(x.semanas) ? x.semanas : []).filter((s) => esObjeto(s) && esObjeto(s.plan))
      .map((s) => ({ id: s.id || 'sem_' + uid(), nombre: typeof s.nombre === 'string' ? s.nombre : 'Semana', fecha: esFecha(s.fecha) ? s.fecha : null, plan: s.plan, auto: !!s.auto })),
    // Una lista empezada antes de que se guardara la fecha cuenta desde hoy
    compraDesde: esFecha(x.compraDesde) ? x.compraDesde : hayMarcas(x) ? ymd(new Date()) : null,
  };
}

export function celda(plan, dia, momento) { const l = ((plan || {})[dia] || {})[momento]; return Array.isArray(l) ? l : []; }

// Construye una semana casilla a casilla
function porCasillas(fn) {
  const plan = {};
  DIAS.forEach((d) => { plan[d] = {}; MOM.forEach((m) => { plan[d][m] = fn(d, m); }); });
  return plan;
}
export const hayMenu = (plan) => DIAS.some((d) => MOM.some((m) => celda(plan, d, m).length > 0));

/* ---------- Platos fijos ---------- */

// [{ momento, recetaId, raciones, dias }], en el orden de las comidas del día
export function platosFijos(plan) {
  const out = [];
  MOM.forEach((m) => DIAS.forEach((d) => celda(plan, d, m).filter((it) => it.fijo).forEach((it) => {
    const ya = out.find((x) => x.momento === m && x.recetaId === it.recetaId);
    if (ya) { if (!ya.dias.includes(d)) ya.dias.push(d); } else out.push({ momento: m, recetaId: it.recetaId, raciones: it.raciones, dias: [d] });
  })));
  return out;
}

// Deja la receta fija en esos días. Donde no estaba, ocupa el sitio de lo que no era fijo.
// En los días que se desmarcan el plato sigue en el menú, pero ya puede cambiar.
export function ponerFijo(plan, momento, recetaId, raciones, dias) {
  return porCasillas((d, m) => {
    const l = celda(plan, d, m);
    if (m !== momento) return l;
    if (!dias.includes(d)) return l.map((it) => { if (it.recetaId !== recetaId || !it.fijo) return it; const n = { ...it }; delete n.fijo; return n; });
    let visto = false;
    const con = l.map((it) => { if (it.recetaId !== recetaId || visto) return it; visto = true; return { ...it, raciones, fijo: true }; });
    return visto ? con : l.filter((it) => it.fijo).concat([{ id: uid(), recetaId, raciones, fijo: true }]);
  });
}

export function textoDias(dias) {
  const k = dias.slice().sort().join('');
  if (k === '0123456') return 'Todos los días';
  if (k === '01234') return 'De lunes a viernes';
  if (k === '56') return 'Sábado y domingo';
  if (dias.length === 1) return DIAS_SEMANA[dias[0]];
  const n = dias.slice().sort().map((d) => DIAS_SEMANA[d].toLowerCase());
  const t = n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1];
  return t.charAt(0).toUpperCase() + t.slice(1);
}

/* ---------- Semanas guardadas ---------- */

const firma = (plan) => DIAS.map((d) => MOM.map((m) => celda(plan, d, m).map((it) => it.recetaId + 'x' + it.raciones).join('+')).join('|')).join('/');

// Devuelve { semanas, id }. Una semana igual a otra guardada no se repite.
export function guardarSemana(comida, fecha, auto) {
  const semanas = comida.semanas || [];
  const f = firma(comida.plan);
  const igual = semanas.find((s) => firma(s.plan) === f);
  if (igual) return { id: igual.id, repetida: true, semanas: auto ? semanas : semanas.map((s) => (s === igual ? { ...s, auto: false } : s)) };
  const nueva = { id: 'sem_' + uid(), nombre: 'Semana del ' + fmtDateLong(fromYmd(fecha).toISOString()).replace(/^[^\d]*/, ''), fecha, plan: comida.plan, auto: !!auto };
  const todas = [nueva].concat(semanas);
  const viejas = todas.filter((s) => s.auto).slice(MAX_AUTO).map((s) => s.id);
  return { id: nueva.id, repetida: false, semanas: todas.filter((s) => !viejas.includes(s.id)) };
}

// Pone una semana guardada respetando los platos fijos de ahora
export function aplicarSemana(plan, guardada) {
  return porCasillas((d, m) => {
    const actual = celda(plan, d, m), fijos = actual.filter((it) => it.fijo);
    const suyos = celda(guardada, d, m).filter((it) => !fijos.some((f) => f.recetaId === it.recetaId)).map((it) => ({ id: uid(), recetaId: it.recetaId, raciones: it.raciones }));
    return fijos.length && fijos.length === actual.length ? fijos : fijos.concat(suyos);
  });
}

/* ---------- Cambiar los platos que no son fijos ---------- */

// Cambia cada casilla que tenía algo no fijo por un plato distinto. Las vacías siguen vacías.
export function otraSemana(state, objetivo, azar) {
  const plan = state.comida.plan || {};
  const cambia = (d, m) => celda(plan, d, m).some((it) => !it.fijo);
  const base = porCasillas((d, m) => celda(plan, d, m).filter((it) => it.fijo));
  const evitar = [];
  DIAS.forEach((d) => MOM.forEach((m) => celda(plan, d, m).forEach((it) => { if (!it.fijo) evitar.push(it.recetaId); })));
  // Se rellenan solo las que cambian: las demás van ocupadas para que no gasten recetas
  const hueco = porCasillas((d, m) => (cambia(d, m) ? [] : [{ id: 'x', recetaId: '', raciones: 1 }]));
  const r = rellenarSemana({ ...state, comida: { ...state.comida, plan: hueco } }, objetivo, azar, evitar).plan;
  return porCasillas((d, m) => (cambia(d, m) ? base[d][m].concat(r[d][m].length ? r[d][m] : celda(plan, d, m).filter((it) => !it.fijo)) : base[d][m]));
}

/* ---------- Cuándo toca cambiar ---------- */

// Último día «dia» (0 = lunes) que ya ha llegado, contando hoy
export function inicioDeCiclo(dia, hoyK) {
  const h = fromYmd(hoyK);
  return ymd(addDays(h, -((((h.getDay() + 6) % 7) - dia + 7) % 7)));
}
export function proximoCambio(menu, hoyK) {
  if (menu.modo !== 'cambiar') return null;
  return ymd(addDays(fromYmd(menu.ultimo || inicioDeCiclo(menu.dia, hoyK)), 7 * menu.cada));
}

// La lista vuelve a estar limpia: se van las marcas, lo añadido a mano que ya está comprado
// y los platos sueltos que tenían todo comprado. Lo que falta por comprar se queda.
export function limpiarCompra(state) {
  const c = state.comida;
  const hechos = {};
  compraPorPasillos(state).grupos.forEach((g) => g.items.forEach((x) => { if (x.hecho) x.recetas.forEach((r) => { hechos[r] = hechos[r] || 0; }); else x.recetas.forEach((r) => { hechos[r] = 1; }); }));
  const comprado = (id) => { const r = c.recetas.find((x) => x.id === id); return !!r && hechos[r.nombre] === 0; };
  return { ...state, comida: { ...c, compra: {}, compraDesde: null, compraExtra: (c.compraExtra || []).filter((e) => !e.hecho), cocinar: (c.cocinar || []).filter((x) => !comprado(x.recetaId)) } };
}

// Se mira al abrir la app. Devuelve el mismo estado si no hay nada que hacer.
export function revisarMenu(state, ahora, azar) {
  const hoyK = ymd(ahora);
  let s = state;
  const m = menuDe(s.comida);
  const toca = proximoCambio(m, hoyK);
  if (toca && hoyK >= toca && hayMenu(s.comida.plan)) {
    const obj = effNutri(s).plan;
    const plan = otraSemana(s, obj.falta ? null : obj, azar);
    const g = guardarSemana(s.comida, hoyK, true);
    s = limpiarCompra(s);
    return { ...s, comida: { ...s.comida, plan, semanas: g.semanas, menu: { ...m, ultimo: inicioDeCiclo(m.dia, hoyK), nuevo: { fecha: hoyK, anterior: g.id } } } };
  }
  const desde = s.comida.compraDesde;
  if (desde && hayMarcas(s.comida) && ymd(addDays(fromYmd(desde), DIAS_COMPRA)) <= hoyK) return limpiarCompra(s);
  return s;
}
