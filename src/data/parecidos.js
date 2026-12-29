import { stripAcc } from '../utils/format.js';

/* =========================================================================
   RECONOCER UN EJERCICIO AUNQUE NO SE LLAME IGUAL
   «Extensiones cuadriceps máq.» es «Extensión de cuádriceps en máquina». Se comparan las palabras que importan:
   sin tildes, sin «de», «en» o «con», en singular y con las abreviaturas de siempre.
   Solo sirve para la imagen. Para saber si dos ejercicios son el mismo (y juntar su historial) manda el nombre exacto.
   ========================================================================= */
const RELLENO = new Set('a al ambos ambas con cada de del desde el en la las lo los mi o para por sobre su un una uno y'.split(' '));

// Expresiones de varias palabras. Van antes de separar
const FRASES = [
  [/\b(?:con|a|de)? ?(?:un|1) (?:solo )?(?:brazo|lado)\b|\b(?:con|a|de)? ?(?:una|1) (?:sola )?(?:pierna|mano)\b|\bunilateral(?:es)?\b/g, ' uni '],
  [/\b(?:con|a|de)? ?(?:los|las)? ?(?:dos|2) (?:brazos|piernas|manos|lados)\b|\bbilateral(?:es)?\b/g, ' bi '],
  [/\bpe[ck]k? ?dec?k\b|\bpec fly\b/g, ' contractora pecho '],
  [/\bmulti ?power\b|\bsmith\b/g, ' multipower '],
  [/\bpull ?over\b/g, ' pullover '], [/\bface ?pulls?\b/g, ' facepull '], [/\bhip ?th?rus?ts?\b/g, ' hipthrust '],
  [/\bz ?bar\b|\bbarra (?:ez|w)\b/g, ' barra z '], [/\bbanco scott\b|\bscott\b/g, ' predicador '],
  [/\b(?:en|la) y\b/g, ' enlay '], [/\b(?:banda|goma|cinta)s? (?:elastica|de resistencia)s?\b/g, ' goma '], [/\bpesas? rusas?\b/g, ' kettlebell '],
];

const IGUALES = {
  maq: 'maquina', machine: 'maquina', multi: 'multipower', manc: 'mancuerna', manco: 'mancuerna', dumbbell: 'mancuerna', barbell: 'barra', cable: 'polea',
  cuad: 'cuadricep', quad: 'cuadricep', isquio: 'femoral', isquiotibial: 'femoral', pantorrilla: 'gemelo', dorsale: 'dorsal', pectoral: 'pecho',
  abdomen: 'abdominal', acostado: 'tumbado', parado: 'pie', unilateral: 'uni', pata: 'pierna', agarre: '', tipo: '', ejercicio: '', maquinas: 'maquina', soga: 'cuerda', banda: 'goma', elastica: 'goma', elastico: 'goma', liga: 'goma', trx: 'anilla',
  inversa: 'inverso', inclinada: 'inclinado', declinada: 'declinado', supina: 'supino', supinado: 'supino', prona: 'prono', sentada: 'sentado', tumbada: 'tumbado', alterna: 'alterno', adductor: 'aductor',
};
// Palabras que solo dicen el músculo: sobran si el ejercicio ya está puesto en ese músculo
const MUSCULOS = new Set('bicep tricep pecho espalda dorsal hombro pierna cuadricep gluteo gemelo femoral trapecio abdominal deltoide'.split(' '));
// Con una de estas a secas no se sabe qué ejercicio es («Curl raro»)
const GENERICAS = new Set('curl press remo jalon extension elevacion apertura cruce fondo patada sentadilla rotacion polea maquina barra mancuerna'.split(' '));
// Músculos vecinos: «Press inclinado» puede estar apuntado en pecho o en pecho superior
const VECINOS = [['pecho', 'pecho_sup'], ['hombro', 'hombro_lat', 'hombro_post'], ['espalda', 'espalda_alta', 'trapecio', 'lumbar'], ['lumbar', 'isquios', 'gluteo'], ['cuadriceps', 'gluteo', 'aductores'], ['gluteo', 'abductores']];

const singular = (p) => {
  if (p.length < 4 || /ss$/.test(p)) return p;
  if (/[lrnd]es$/.test(p)) return p.slice(0, -2);
  return p.replace(/s$/, '');
};

export function palabrasDe(texto) {
  let t = ' ' + stripAcc(String(texto || '')).toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').trim() + ' ';
  t = t.replace(/ copia $/, ' ');
  FRASES.forEach(([re, por]) => { t = t.replace(re, por); });
  const out = [];
  t.split(' ').forEach((p) => {
    if (!p || RELLENO.has(p) || /^\d+$/.test(p)) return;
    const s = singular(p);
    const f = IGUALES[s] !== undefined ? IGUALES[s] : IGUALES[p] !== undefined ? IGUALES[p] : s;
    if (f && !out.includes(f)) out.push(f);
  });
  return out;
}

// Cuántas letras hay que cambiar para pasar de una palabra a otra (hasta 2; más no interesa)
function distancia(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  let antes = null;
  for (let i = 1; i <= a.length; i += 1) {
    const nueva = [i];
    for (let j = 1; j <= b.length; j += 1) {
      let v = Math.min(fila[j] + 1, nueva[j - 1] + 1, fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (antes && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, antes[j - 2] + 1); // dos letras cambiadas de sitio
      nueva.push(v);
    }
    antes = fila; fila = nueva;
  }
  return fila[b.length];
}

const clave = (l) => l.slice().sort().join(' ');

export function crearParecidos(ejercicios) {
  const filas = ejercicios.flatMap((e) => e.claves.map((k) => ({ e, p: palabrasDe(k) }))).filter((f) => f.p.length);
  const veces = {};
  filas.forEach((f) => f.p.forEach((p) => { veces[p] = (veces[p] || 0) + 1; }));
  const vocabulario = Object.keys(veces);
  const peso = (p) => (veces[p] ? 1 / Math.sqrt(veces[p]) : 0.35);
  const porClave = {};
  filas.forEach((f) => { const k = clave(f.p); if (!porClave[k]) porClave[k] = f.e; });
  const cats = new Set(ejercicios.map((e) => e.cat));
  const mismoMusculo = (a, b) => !a || !cats.has(a) || a === b || VECINOS.some((v) => v.includes(a) && v.includes(b));

  // Una errata («gemlo», «extencion») cuenta como la palabra buena si solo puede ser una
  const corregir = (p) => {
    if (veces[p] || p.length < 5) return p;
    const max = p.length >= 8 ? 2 : 1;
    let mejor = null, d0 = max + 1, empate = false;
    vocabulario.forEach((v) => {
      if (v.length < 4) return;
      const d = distancia(p, v);
      if (d < d0) { mejor = v; d0 = d; empate = false; } else if (d === d0) empate = true;
    });
    return mejor && !empate ? mejor : p;
  };

  const sinMusculo = (l) => l.filter((p) => !MUSCULOS.has(p));
  const casar = (l, cat) => {
    if (!l.length) return null;
    if (porClave[clave(l)]) return porClave[clave(l)];
    // Una marca o un detalle que no conocemos no estorba, si el músculo cuadra
    const conocidas = l.filter((p) => veces[p]);
    const claras = conocidas.length > 1 || conocidas.some((p) => !GENERICAS.has(p) && !MUSCULOS.has(p));
    if (conocidas.length < l.length) {
      if (!claras) return null;
      const e = porClave[clave(conocidas)];
      if (e && mismoMusculo(cat, e.cat)) return e;
    }
    // El músculo repetido en el nombre tampoco («Curl martillo bíceps»), si solo puede ser uno
    const c = clave(sinMusculo(conocidas));
    if (!c || !cat) return null;
    const ids = new Set(filas.filter((f) => clave(sinMusculo(f.p)) === c && f.e.cat === cat).map((f) => f.e));
    return ids.size === 1 ? Array.from(ids)[0] : null;
  };

  // { e, lado }: el ejercicio del catálogo al que se refiere un nombre, o null si no está claro
  const memoria = new Map();
  function parecido(nombre, cat) {
    const k = nombre + '|' + (cat || '');
    if (memoria.has(k)) return memoria.get(k);
    const l = palabrasDe(nombre).map(corregir).filter((p, i, a) => a.indexOf(p) === i);
    let e = casar(l, cat), lado = null;
    if (!e && (l.includes('uni') || l.includes('bi'))) {
      e = casar(l.filter((p) => p !== 'uni' && p !== 'bi'), cat);
      lado = e ? (l.includes('uni') ? 'unilateral' : 'bilateral') : null;
    }
    // «Press banca con banda»: si con goma no hay ninguno, el de siempre
    if (!e && l.includes('goma')) { const x = casar(l.filter((p) => p !== 'goma'), cat); e = x && mismoMusculo(cat, x.cat) ? x : null; }
    const r = e ? { e, lado } : null;
    if (memoria.size > 400) memoria.clear();
    memoria.set(k, r);
    return r;
  }

  // Los que más se parecen, primero los que comparten las palabras menos corrientes
  function sugeridos(nombre, cat, n) {
    const l = palabrasDe(nombre).map(corregir);
    const total = l.reduce((a, p) => a + peso(p), 0) || 1;
    const nota = new Map();
    filas.forEach((f) => {
      const comunes = f.p.filter((p) => l.includes(p)).reduce((a, p) => a + peso(p), 0);
      const suyo = f.p.reduce((a, p) => a + peso(p), 0);
      const v = (2 * comunes) / (total + suyo) + (cat && f.e.cat === cat ? 0.22 : mismoMusculo(cat, f.e.cat) ? 0.1 : 0);
      if (!nota.has(f.e) || nota.get(f.e) < v) nota.set(f.e, v);
    });
    return Array.from(nota.entries()).filter((x) => x[1] >= 0.2).sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0]);
  }
  return { parecido, sugeridos };
}
