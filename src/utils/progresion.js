/* =========================================================================
   PROGRESIÓN: cuándo subir, mantener o bajar el peso de cada ejercicio.
   Tiene en cuenta el tipo de ejercicio, lo que has escrito en sus comentarios y en las notas
   de sus series, y los saltos de peso que usas tú. Son funciones puras: nada cambia solo.
   ========================================================================= */
import { TIPOS_SIN_SERIE } from '../data/catalog.js';
import { clone, fmt, stripAcc } from './format.js';
import { computeScore } from './training.js';

export const RANGO_REPS = { min: 6, max: 10 };

// Peso y repeticiones "de referencia" de una serie (rest-pause: la primera tanda; dropset: el primer descenso)
export function pesoReps(s) {
  if (!s) return { peso: null, reps: null };
  if (s.tipo === 'rp') return { peso: typeof s.weight === 'number' ? s.weight : null, reps: s.tandas && typeof s.tandas[0] === 'number' ? s.tandas[0] : null };
  if (s.tipo === 'drop' && s.drops && s.drops[0]) return { peso: typeof s.drops[0].weight === 'number' ? s.drops[0].weight : null, reps: typeof s.drops[0].reps === 'number' ? s.drops[0].reps : null };
  return { peso: typeof s.weight === 'number' ? s.weight : null, reps: typeof s.reps === 'number' ? s.reps : null };
}

export function redondeaPeso(kg) {
  if (kg < 20) return Math.round(kg * 2) / 2; // de 0,5 en 0,5
  return Math.round(kg / 1.25) * 1.25; // discos de 1,25
}

/* ---------- Lo que has escrito en las notas ---------- */

const REPS = '(?:reps?|repes|repeticiones)';
const valido = (n) => n >= 1 && n <= 50;

// Lee un texto y devuelve lo que entiende: { min, max, fijo, noSubir, estricto, molestias, fallo }
export function leerNotas(texto) {
  const t = stripAcc(texto).toLowerCase();
  const out = { min: null, max: null, fijo: false, noSubir: false, estricto: false, molestias: false, fallo: false };
  if (!t.trim()) return out;
  let m;
  const poner = (a, b) => { if (valido(a) && valido(b) && a <= b) { out.min = a; out.max = b; return true; } return false; };
  // "rango fijo de 12 repes", "siempre 12 reps"
  m = t.match(new RegExp('(?:rango\\s+)?fij[oa]s?\\s+(?:de\\s+|a\\s+|en\\s+)?(\\d{1,2})')) || t.match(new RegExp('siempre\\s+(?:a\\s+)?(\\d{1,2})\\s*' + REPS));
  if (m && poner(Number(m[1]), Number(m[1]))) out.fijo = true;
  // "8-10 reps", "de 8 a 12", "rango 6/8", "8-10" (sin confundirlo con kilos, segundos, series…)
  if (out.max === null) {
    const re = new RegExp('(\\d{1,2})\\s*(?:-|–|/|\\ba\\b|\\by\\b)\\s*(\\d{1,2})(?![\\d.,])\\s*(' + REPS + ')?(?!\\s*(?:kg|kilos?|s\\b|seg|min|%|º|cm|series|dias|semanas))', 'g');
    while ((m = re.exec(t)) !== null) {
      const antes = t.slice(Math.max(0, m.index - 12), m.index);
      const claro = m[3] || /-|–/.test(m[0]) || /rango|entre|de\s*$/.test(antes);
      if (claro && Number(m[1]) < Number(m[2]) && Number(m[2]) >= 4 && poner(Number(m[1]), Number(m[2]))) break;
    }
  }
  // "hasta 12", "llegar a 15 reps", "máximo 10 reps"
  if (out.max === null) {
    m = t.match(new RegExp('(?:hasta|llegar a|llegue a|maximo|tope de|tope)\\s+(?:las\\s+)?(\\d{1,2})(?:\\s*' + REPS + ')?(?!\\s*(?:kg|kilos?|s\\b|seg|min|%))'));
    if (m && valido(Number(m[1])) && Number(m[1]) >= 4) { out.max = Number(m[1]); out.min = Math.max(1, out.max - 4); }
  }
  // "12 repes" a secas
  if (out.max === null) {
    m = t.match(new RegExp('(\\d{1,2})\\s*' + REPS));
    if (m && Number(m[1]) >= 4 && valido(Number(m[1]))) { out.max = Number(m[1]); out.min = Math.max(1, out.max - 2); }
  }
  out.noSubir = /no\s+sub(?:ir|as|o)\b|sin\s+subir|manten(?:er|go|)\s+(?:el\s+)?peso|mismo\s+peso/.test(t);
  out.estricto = /(?:tecnica|control|forma)\s+(?:antes|por encima|primero)/.test(t) || /antes\s+que\s+(?:el\s+)?peso/.test(t);
  out.molestias = /molestia|dolor|duele|pinchazo|lesion|sobrecarga(?!\s+progresiva)/.test(t) && !/sin\s+(?:molestia|dolor)|no\s+(?:me\s+)?duele/.test(t);
  out.fallo = /al\s+fallo/.test(t);
  if (/\bpesado\b/.test(t) && out.max === null) { out.min = 6; out.max = 10; out.pesado = true; }
  return out;
}

export function textoNotasDe(ex) {
  return [ex && ex.comentario].concat(((ex && ex.currentSets) || []).filter((s) => s && !TIPOS_SIN_SERIE.includes(s.tipo)).map((s) => s.nota)).filter(Boolean).join('. ');
}

/* ---------- Rango de repeticiones y salto de peso de cada ejercicio ---------- */

const PESADOS = /sentadilla|squat|peso muerto|press (?:de )?banca|press militar|prensa|hack|hip thrust|dominada|remo con barra/;
// Se llaman parecido, pero van sin peso o con muy poco
const LIGEROS = /sin peso|con salto|sentadilla (?:con goma|cosaca|camaron)|dominadas escapulares/;
const ALTAS = ['core', 'gemelos', 'antebrazo'];

// { min, max, fijo, origen: 'tuyo' | 'notas' | 'tipo' }
export function rangoDe(ex) {
  const p = (ex && ex.prog) || {};
  if (typeof p.min === 'number' && typeof p.max === 'number' && p.min >= 1 && p.max >= p.min) return { min: p.min, max: p.max, fijo: p.min === p.max, origen: 'tuyo' };
  const n = leerNotas(textoNotasDe(ex));
  if (n.max !== null) return { min: n.min, max: n.max, fijo: n.fijo, origen: 'notas' };
  const nombre = stripAcc((ex && ex.name) || '').toLowerCase();
  if (!nombre || (PESADOS.test(nombre) && !LIGEROS.test(nombre))) return { ...RANGO_REPS, fijo: false, origen: 'tipo' };
  if (ALTAS.includes(ex.cat)) return { min: 10, max: 15, fijo: false, origen: 'tipo' };
  return { min: 8, max: 12, fijo: false, origen: 'tipo' };
}

const multiplo = (n, d) => Math.abs(n / d - Math.round(n / d)) < 1e-6;

// Cuántos kilos subir. Si usas una máquina de placas (73 kg, 66 kg…) se deduce el salto entre placas por tus propios pesos.
export function saltoDe(ex, peso) {
  const p = (ex && ex.prog) || {};
  if (typeof p.inc === 'number' && p.inc > 0) return p.inc;
  const normal = Math.max(peso < 20 ? 1 : 1.25, peso * 0.025);
  const vistos = {};
  const mira = (sets) => (sets || []).forEach((s) => { const w = pesoReps(s).peso; if (typeof w === 'number' && w > 0) vistos[w] = true; });
  mira(ex && ex.currentSets);
  ((ex && ex.history) || []).slice(-30).forEach((h) => mira(h && h.sets));
  const ws = Object.keys(vistos).map(Number).sort((a, b) => a - b);
  if (ws.length < 2 || ws.every((w) => multiplo(w, 1.25))) return normal;
  let dif = Infinity;
  for (let i = 1; i < ws.length; i++) { const d = Math.round((ws[i] - ws[i - 1]) * 100) / 100; if (d >= 2 && d < dif) dif = d; }
  if (!isFinite(dif)) return normal;
  while (dif >= 9) dif = dif / 2; // dos placas de golpe (14 kg = 7 + 7)
  return dif <= peso * 0.15 ? dif : normal;
}

function sumarPeso(ex, peso) {
  const p = (ex && ex.prog) || {};
  const salto = saltoDe(ex, peso);
  const suma = peso + salto;
  const propio = typeof p.inc === 'number' && p.inc > 0;
  const deMaquina = salto !== Math.max(peso < 20 ? 1 : 1.25, peso * 0.025);
  if (propio || deMaquina) return Math.round(suma * 100) / 100;
  const r = redondeaPeso(suma);
  return r > peso ? r : Math.round(suma * 100) / 100;
}

/* ---------- Recomendación ---------- */

// Primera serie que cuenta (sin calentamiento ni aproximación). Si todas son de calentamiento, la primera.
export function indicePrincipal(sets) {
  const i = (sets || []).findIndex((s) => s && !TIPOS_SIN_SERIE.includes(s.tipo));
  return i === -1 ? 0 : i;
}

const sinDatos = (texto) => ({ tipo: 'sin-datos', texto, peso: null, aviso: null, porSerie: [] });

// ¿Subiste el peso pero nadie ha apuntado aún las repeticiones con ese peso? (registros automáticos)
function repsSinConfirmar(regs, i0) {
  let k = regs.length - 1;
  const ref = pesoReps(regs[k].sets[i0]);
  while (k >= 0) {
    const h = regs[k];
    const x = pesoReps(h.sets && h.sets[i0]);
    if (x.peso !== ref.peso) return x.peso !== null && ref.peso > x.peso && x.reps === ref.reps;
    if (!h.auto || (h.conf || []).includes(i0)) return false;
    k -= 1;
  }
  return false;
}

// Devuelve { tipo: 'subir'|'subido'|'mantener'|'bajar'|'sin-datos', texto, peso, aviso, porSerie: [{ i, peso, reps }], rango }
export function sugerenciaProgresion(ex) {
  const regs = ((ex && ex.history) || []).filter((h) => h && !h.seed && h.sets && h.sets[0]);
  if (!regs.length) return sinDatos('Cuando tengas un entreno registrado te diré cuándo subir el peso.');
  const ultimo = regs[regs.length - 1];
  const i0 = indicePrincipal(ultimo.sets);
  const ult = pesoReps(ultimo.sets[i0]);
  if (ult.peso === null || ult.reps === null) return sinDatos('Apunta peso y repeticiones en la serie 1 para recibir sugerencias.');
  const rango = rangoDe(ex);
  const notas = leerNotas(textoNotasDe(ex));
  const base = { peso: null, porSerie: [], rango };
  const objetivoReps = rango.fijo ? rango.min + ' reps' : rango.min + '–' + Math.min(rango.max, rango.min + 2) + ' reps';
  const scores = regs.slice(-3).map((h) => computeScore(h.sets[i0]));
  const bajando = scores.length === 3 && scores[2] < scores[1] && scores[1] < scores[0];
  const aviso = bajando ? 'Llevas dos sesiones seguidas bajando: revisa el descanso, el sueño o plantéate una semana de descarga.' : null;

  if (repsSinConfirmar(regs, i0)) {
    return { ...base, tipo: 'subido', aviso, texto: 'Has subido a ' + fmt(ult.peso, 2) + ' kg. Apunta cuántas repeticiones te salen y te digo el siguiente paso.' };
  }

  const llega = (h) => {
    if (rango.fijo) {
      const cuentan = h.sets.filter((s) => s && !TIPOS_SIN_SERIE.includes(s.tipo) && s.tipo !== 'rp' && s.tipo !== 'drop');
      if (cuentan.length) return cuentan.every((s) => typeof s.reps === 'number' && s.reps >= rango.max);
    }
    const r = pesoReps(h.sets[i0]).reps;
    return r !== null && r >= rango.max;
  };

  if (llega(ultimo)) {
    const conseguido = 'Hiciste ' + ult.reps + ' reps con ' + fmt(ult.peso, 2) + ' kg';
    if (notas.molestias) return { ...base, tipo: 'mantener', aviso, texto: conseguido + ', pero has anotado molestias: mantén el peso hasta que se pasen.' };
    if (notas.noSubir) return { ...base, tipo: 'mantener', aviso, texto: conseguido + '. En tus notas pone que no subas: mantén el peso y cuida la técnica.' };
    const previo = regs[regs.length - 2];
    if (notas.estricto && !(previo && llega(previo) && pesoReps(previo.sets[i0]).peso === ult.peso)) {
      return { ...base, tipo: 'mantener', aviso, texto: conseguido + '. Como para ti va antes la técnica que el peso, repítelo una vez más y subimos.' };
    }
    const nuevo = sumarPeso(ex, ult.peso);
    const actual = pesoReps((ex.currentSets || [])[i0]).peso;
    if (actual !== null && actual >= nuevo) return { ...base, tipo: 'subido', aviso, texto: 'Ya tienes puestos ' + fmt(actual, 2) + ' kg. Busca ' + objetivoReps + '.' };
    // Las demás series que también han llegado al máximo del rango suben con la principal
    const porSerie = [];
    ultimo.sets.forEach((s, i) => {
      if (!s || TIPOS_SIN_SERIE.includes(s.tipo) || !(ex.currentSets || [])[i]) return;
      const x = pesoReps(s);
      if (i === i0) porSerie.push({ i, peso: nuevo, reps: rango.min });
      else if (x.peso !== null && x.reps !== null && x.reps >= rango.max) porSerie.push({ i, peso: sumarPeso(ex, x.peso), reps: rango.min });
    });
    return { ...base, tipo: 'subir', peso: nuevo, porSerie, aviso, texto: conseguido + ': sube a ' + fmt(nuevo, 2) + ' kg y busca ' + objetivoReps + '.' + (notas.fallo ? ' La última, al fallo técnico.' : '') };
  }
  if (ult.reps >= rango.min) {
    return { ...base, tipo: 'mantener', aviso, texto: 'Mantén ' + fmt(ult.peso, 2) + ' kg y busca ' + (ult.reps + 1) + ' reps. Cuando llegues a ' + rango.max + ', sube el peso.' };
  }
  const anterior = regs.length > 1 ? pesoReps(regs[regs.length - 2].sets[i0]) : null;
  // Solo se propone bajar si te quedas muy por debajo del rango: con pesos altos es normal hacer menos repeticiones
  const suelo = rango.origen === 'tipo' ? Math.min(rango.min, RANGO_REPS.min) : rango.min;
  const confirmada = !ultimo.auto || (ultimo.conf || []).includes(i0); // un registro automático sin tocar no es una sesión floja
  if (confirmada && ult.reps < suelo && anterior && anterior.reps !== null && anterior.reps < suelo) {
    const nuevo = redondeaPeso(ult.peso * 0.9);
    return { ...base, tipo: 'bajar', peso: nuevo, porSerie: [{ i: i0, peso: nuevo, reps: rango.min }], aviso, texto: 'Dos sesiones por debajo de ' + suelo + ' reps: baja a ' + fmt(nuevo, 2) + ' kg (−10 %) y vuelve a ' + objetivoReps + '.' };
  }
  if (ult.reps >= suelo || !confirmada) return { ...base, tipo: 'mantener', aviso, texto: 'Mantén ' + fmt(ult.peso, 2) + ' kg y busca ' + (ult.reps + 1) + ' reps. Cuando llegues a ' + rango.max + ', sube el peso.' };
  return { ...base, tipo: 'mantener', aviso, texto: 'Mantén ' + fmt(ult.peso, 2) + ' kg. Si la próxima vez no pasas de ' + ult.reps + ' reps, baja un 5–10 %.' };
}

// Pone en las series los pesos recomendados. Devuelve las series nuevas (no toca el ejercicio original).
export function aplicarSugerencia(ex, s) {
  const sets = clone(ex.currentSets || []);
  (s.porSerie || []).forEach((x) => {
    const c = sets[x.i];
    if (!c) return;
    if (c.tipo === 'drop' && c.drops && c.drops[0]) { c.drops[0].weight = x.peso; c.weight = x.peso; return; }
    c.weight = x.peso;
    if (c.tipo !== 'rp') c.reps = x.reps; // objetivo de hoy: se cambia por las que salgan
  });
  return sets;
}

export const TEXTO_ORIGEN = { tuyo: 'lo has puesto tú', notas: 'sacado de tus notas', tipo: 'según el tipo de ejercicio' };

// De cuánto en cuánto mueven el peso los botones + y −: de placa en placa si tu máquina es de placas o si has
// fijado un salto; si no, de 2,5 en 2,5 (o de 1 en 1 con pesos pequeños)
export function pasoDe(ex) {
  const kg = pesoReps(ex.currentSets[indicePrincipal(ex.currentSets)]).peso || 0;
  if (ex.prog && ex.prog.inc) return ex.prog.inc;
  const salto = saltoDe(ex, kg);
  if (salto !== Math.max(kg < 20 ? 1 : 1.25, kg * 0.025)) return salto;
  return kg < 20 ? 1 : 2.5;
}
