/* =========================================================================
   RESUMEN PARA CLAUDE
   Texto corto con lo importante de la app. Si conectas tu Google Drive en Ajustes → Conectar con Claude, la app lo deja
   en un archivo tuyo y Claude lo lee de ahí. Solo sale: no lee nada de vuelta ni cambia tus datos.
   No lleva fotos ni enlaces. Función pura: recibe el estado y la hora.
   ========================================================================= */
import { DIAS_SEMANA, MOMENTOS } from '../data/catalog.js';
import { diaDeLaFecha, idsDelDia } from './auto.js';
import * as Cardio from './cardio.js';
import { compraPorPasillos, nombreCorto } from './compra.js';
import { rachaSemanas, semanaDescarga, sesionesDe, historialEjercicio } from './entreno.js';
import { addDays, fmt, fromYmd, num, ymd } from './format.js';
import { gimDe, hayGimnasios, nombreGim } from './gimnasios.js';
import { effNutri, entryTotals } from './health.js';
import { celda } from './menu.js';
import { nombreDe } from './nombres.js';
import { maximosDe, resumenSup, semanaDeEntrenos } from './panel.js';
import { pesoActualDe, tendenciaPeso } from './peso.js';
import { pesoReps } from './progresion.js';
import { serieUno } from './training.js';

export const NOMBRE_RESUMEN = 'Mi Rutina para Claude.txt';
export const FIN_RESUMEN = '=== FIN DEL RESUMEN ===';
const DIAS_PLAN = 7;
const DIAS_ATRAS = 14;
const MAX_LISTA = 12;

const diaLargo = (k) => DIAS_SEMANA[(fromYmd(k).getDay() + 6) % 7].toLowerCase() + ' ' + k;
const linea = (s) => String(s === null || s === undefined ? '' : s).replace(/\s+/g, ' ').trim();

// "80 kg x 9" con lo que haya apuntado
function marca(s) {
  const { peso, reps } = pesoReps(s);
  const r = typeof reps === 'number' ? reps + ' reps' : '';
  return typeof peso === 'number' ? fmt(peso, 2) + ' kg' + (r ? ' x ' + r : '') : r;
}
function ejercicioCon(nombre, sets) {
  const m = marca(serieUno(sets));
  return linea(nombre) + (m ? ' (' + m + ')' : '');
}
function nombreDia(state, d) {
  const g = hayGimnasios(state) ? nombreGim(state, gimDe(state, d)) : '';
  return linea(d.label) + (g ? ' en ' + linea(g) : '');
}

const ESTADO_DIA = { hecho: 'hecho', marcha: 'empezado, a medias', no: 'no fue', toca: 'toca', libre: 'descanso' };

function entrenos(state, ahora) {
  const hoyK = ymd(ahora);
  const out = ['## Entreno'];
  const semana = semanaDeEntrenos(state, ahora);
  const hoy = semana.find((d) => d.esHoy);
  out.push('Hoy: ' + (hoy.day && hoy.estado !== 'libre' ? nombreDia(state, hoy.day) + ' (' + ESTADO_DIA[hoy.estado] + ')' : ESTADO_DIA[hoy.estado]));
  if (hoy.day && (hoy.estado === 'toca' || hoy.estado === 'marcha')) {
    idsDelDia(hoy.day, state.exercises).forEach((id) => out.push('- ' + ejercicioCon(nombreDe(state, id), state.exercises[id].currentSets)));
  }
  out.push('Esta semana: ' + semana.map((d) => DIAS_SEMANA[d.i].toLowerCase() + ' ' + (d.day && d.estado !== 'libre' ? linea(d.day.label) + ' ' : '') + ESTADO_DIA[d.estado]).join('; '));
  const plan = [];
  for (let i = 1; i <= DIAS_PLAN; i++) {
    const k = ymd(addDays(ahora, i));
    const d = (state.entrenosNo || {})[k] ? null : diaDeLaFecha(state, k);
    if (d) plan.push(diaLargo(k) + ', ' + nombreDia(state, d));
  }
  out.push('Próximos entrenos: ' + (plan.length ? plan.join('; ') : 'ninguno con día puesto'));
  const sesiones = sesionesDe(state);
  const racha = rachaSemanas(sesiones, state.preferencias.objetivoDiasSemana, ahora);
  out.push('Objetivo: ' + racha.objetivo + ' días por semana. Lleva ' + racha.estaSemana + ' esta semana y una racha de ' + racha.actual + ' semanas cumpliéndolo (la mejor, ' + racha.mejor + ').');
  const descarga = semanaDescarga(state.preferencias.descarga, ahora);
  if (descarga.activa) out.push(descarga.es ? 'Esta es su semana de descarga.' : 'Próxima semana de descarga: la del ' + descarga.proxima + '.');

  const desde = ymd(addDays(ahora, -DIAS_ATRAS));
  const ultimas = sesiones.filter((s) => s.fecha >= desde && s.fecha <= hoyK).reverse();
  out.push('', '### Entrenos de los últimos ' + DIAS_ATRAS + ' días');
  if (!ultimas.length) out.push('Ninguno apuntado.');
  ultimas.forEach((s) => {
    const d = (state.days || []).find((x) => x.id === (state.entrenosHechos || {})[s.fecha]);
    out.push('- ' + diaLargo(s.fecha) + (d ? ', ' + nombreDia(state, d) : '') + ': ' + s.ejercicios.map((e) => ejercicioCon(e.nombre, e.sets)).join(', '));
  });

  const records = [];
  Object.keys(state.exercises || {}).forEach((id) => historialEjercicio(state.exercises[id]).registros.forEach((r) => {
    const k = ymd(new Date(r.date));
    if (r.record && k >= desde && k <= hoyK) records.push({ k, t: ejercicioCon(nombreDe(state, id), r.sets) });
  }));
  if (records.length) out.push('Récords en esos días: ' + records.sort((a, b) => (a.k < b.k ? 1 : -1)).slice(0, MAX_LISTA).map((r) => r.t + ' el ' + r.k).join(', '));
  const maximos = maximosDe(state);
  [['sube', 'Suben'], ['parado', 'Estancados'], ['baja', 'Bajan']].forEach(([e, t]) => {
    const l = maximos.filter((x) => x.estado === e);
    if (l.length) out.push(t + ' en las últimas 6 semanas: ' + l.slice(0, MAX_LISTA).map((x) => linea(nombreDe(state, x.id))).join(', ') + (l.length > MAX_LISTA ? ' y ' + (l.length - MAX_LISTA) + ' más' : ''));
  });

  const cardio = (state.cardio || []).filter((c) => c && Cardio.previstosDe(c) > 0);
  if (cardio.length) {
    const sem = Cardio.fechasSemana(ahora);
    out.push('', '### Cardio de esta semana');
    cardio.forEach((c) => out.push('- ' + linea(c.name) + ': ' + Cardio.hechosDe(c).filter((f) => sem.includes(f)).length + ' de ' + Cardio.previstosDe(c)));
  }
  return out;
}

function peso(state, ahora) {
  const h = ((state.peso && state.peso.historial) || []).filter((r) => r && r.date && typeof r.kg === 'number').slice().sort((a, b) => new Date(a.date) - new Date(b.date));
  const actual = pesoActualDe(state);
  const objetivo = state.peso && state.peso.objetivoKg;
  const out = ['## Peso'];
  if (typeof actual !== 'number') return out.concat(['Sin apuntar.']);
  out.push('Ahora: ' + fmt(actual, 2) + ' kg.' + (objetivo ? ' Objetivo: ' + fmt(objetivo, 2) + ' kg.' : ''));
  if (h.length) {
    const ult = ymd(new Date(h[h.length - 1].date));
    const dias = Math.max(0, Math.round((fromYmd(ymd(ahora)) - fromYmd(ult)) / 86400000));
    out.push('Última vez que se pesó: ' + ult + ' (' + (dias === 0 ? 'hoy' : dias === 1 ? 'ayer' : 'hace ' + dias + ' días') + ').');
    out.push('Últimas pesadas: ' + h.slice(-8).map((r) => ymd(new Date(r.date)) + ' ' + fmt(r.kg, 2)).join(', '));
    const t = tendenciaPeso(h, objetivo);
    if (t) out.push('Tendencia de las últimas 4 semanas: ' + (t.quieto ? 'estable' : (t.semana > 0 ? '+' : '') + fmt(t.semana, 2) + ' kg por semana') + '.' + (t.llegada ? ' A ese ritmo llega al objetivo sobre el ' + ymd(new Date(t.llegada.fecha)) + '.' : ''));
  }
  return out;
}

const macros = (t) => Math.round(t.kcal) + ' kcal, ' + Math.round(t.p) + ' g de proteína, ' + Math.round(t.c) + ' g de hidratos y ' + Math.round(t.g) + ' g de grasa';

function comida(state, ahora) {
  const c = state.comida;
  const hoyK = ymd(ahora);
  const receta = {};
  (c.recetas || []).forEach((r) => { receta[r.id] = linea(r.nombre); });
  const out = ['## Comida'];
  const { plan } = effNutri(state);
  if (plan && !plan.falta && plan.kcal) out.push('Objetivo del día: ' + macros({ kcal: plan.kcal, p: num(plan.protG), c: num(plan.carbG), g: num(plan.fatG) }) + '.');
  const hoy = (c.diario || {})[hoyK] || [];
  out.push('Apuntado hoy: ' + (hoy.length ? hoy.map((e) => linea(e.nombre)).join(', ') + '. Suma ' + macros(entryTotals(hoy)) + '.' : 'nada todavía.'));
  const ayerK = ymd(addDays(ahora, -1));
  const ayer = (c.diario || {})[ayerK] || [];
  if (ayer.length) out.push('Ayer sumó ' + macros(entryTotals(ayer)) + '.');
  const agua = c.agua || {};
  if (agua.objetivo) out.push('Agua hoy: ' + fmt(num((agua.dias || {})[hoyK]), 2) + ' de ' + fmt(agua.objetivo, 2) + ' litros.');

  const dias = [];
  for (let i = 0; i < DIAS_PLAN; i++) {
    const k = ymd(addDays(ahora, i));
    const d = (fromYmd(k).getDay() + 6) % 7;
    const comidas = MOMENTOS.map(([m, nombre]) => {
      const l = celda(c.plan, d, m).map((it) => receta[it.recetaId]).filter(Boolean);
      return l.length ? nombre.toLowerCase() + ': ' + l.join(' + ') : null;
    }).filter(Boolean);
    if (comidas.length) dias.push('- ' + diaLargo(k) + '. ' + comidas.join('; '));
  }
  if (dias.length) out.push('', '### Menú de los próximos días', ...dias);

  const faltan = compraPorPasillos(state).grupos.map((g) => [g.label, g.items.filter((x) => !x.hecho)]).filter((g) => g[1].length);
  if (faltan.length) {
    out.push('', '### Lista de la compra');
    faltan.forEach(([pasillo, items]) => out.push('- ' + pasillo + ': ' + items.map((x) => linea(nombreCorto(x.nombre)) + (x.cantidad ? ' (' + linea(x.cantidad) + ')' : '')).join(', ')));
  }
  return out;
}

function diaADia(state, ahora) {
  const hoyK = ymd(ahora);
  const out = ['## Suplementos y descanso'];
  const s = resumenSup(state, hoyK);
  const tomados = ((state.extras || {}).supTomados || {})[hoyK] || [];
  if (!s.total) out.push('Hoy no toca ningún suplemento.');
  else out.push('Suplementos de hoy: ' + s.tocan.map((x) => linea(x.nombre) + (tomados.includes(x.id) ? ' (tomado)' : ' (pendiente)')).join(', '));
  const reg = state.registro || {};
  const dias = [];
  for (let i = 0; i < 7; i++) {
    const k = ymd(addDays(ahora, -i));
    const r = reg[k];
    if (!r) continue;
    const t = [typeof r.pasos === 'number' ? r.pasos + ' pasos' : null, r.sueno ? 'sueño ' + r.sueno + ' de 5' : null, r.energia ? 'energía ' + r.energia + ' de 5' : null].filter(Boolean);
    if (t.length) dias.push(k + ': ' + t.join(', '));
  }
  if (dias.length) out.push('Últimos días: ' + dias.join('; '));
  return out;
}

// Si una parte falla por un dato raro, las demás salen igual
function parte(titulo, fn) {
  try { return fn(); } catch (e) { return ['## ' + titulo, 'No se pudo preparar esta parte.']; }
}

// El resumen sin la hora: sirve para saber si hay algo nuevo que guardar
export function cuerpoResumen(state, ahora) {
  return [
    parte('Entreno', () => entrenos(state, ahora)), parte('Peso', () => peso(state, ahora)),
    parte('Comida', () => comida(state, ahora)), parte('Suplementos y descanso', () => diaADia(state, ahora)),
  ].map((l) => l.join('\n')).join('\n\n');
}

export function resumenParaClaude(state, ahora) {
  const p = (n) => String(n).padStart(2, '0');
  return ['# Mi Rutina: resumen para Claude',
    'Puesto al día: ' + diaLargo(ymd(ahora)) + ' a las ' + p(ahora.getHours()) + ':' + p(ahora.getMinutes()) + ' (hora del móvil). «Hoy» es ese día.',
    'Lo escribe la app al abrirla y al salir. Si es de otro día, los planes de abajo siguen valiendo, pero lo hecho después no está.',
    '', cuerpoResumen(state, ahora), '', FIN_RESUMEN, ''].join('\n');
}
