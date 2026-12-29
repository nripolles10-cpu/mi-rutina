import { stripAcc } from '../utils/format.js';
import { palabrasDe } from './parecidos.js';

/* =========================================================================
   BUSCAR UN EJERCICIO COMO LO LLAMES TÚ
   Vale su nombre, cualquiera de sus otros nombres (también en inglés), el músculo y dónde se hace:
   «pull up», «katana», «tríceps goma», «pecho en casa». Sin tildes, en singular o plural y en cualquier orden.
   ========================================================================= */
export const plano = (t) => stripAcc(String(t || '')).toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').trim();

// Cómo se llama también cada músculo
const MUSCULO = {
  pecho_sup: 'pecho pectoral superior alto', pecho: 'pecho pectoral', hombro: 'hombro deltoides', hombro_lat: 'hombro deltoides lateral', hombro_post: 'hombro deltoides posterior trasero',
  espalda_alta: 'espalda alta', espalda: 'espalda dorsal dorsales', biceps: 'biceps brazo', triceps: 'triceps brazo', cuadriceps: 'cuadriceps pierna', aductores: 'aductores pierna',
  isquios: 'isquios isquiotibiales femoral pierna', gluteo: 'gluteos culo', gemelos: 'gemelos pantorrilla pierna', core: 'core abdominales abdomen abs barriga', antebrazo: 'antebrazo agarre',
  trapecio: 'trapecio', lumbar: 'lumbares espalda baja', abductores: 'abductores cadera gluteo medio',
};
const VACIAS = new Set('a al con de del desde el en la las los para por un una uno y o'.split(' '));

// Una palabra puede venir en plural: «dominadas», «flexiones», «pull ups»
const formas = (p) => [p].concat(/[^s]s$/.test(p) && (p.length > 3 || p === 'ups') ? [p.slice(0, -1)] : [], /[lrnd]es$/.test(p) && p.length > 4 ? [p.slice(0, -2)] : []);

// filas: [{ e, claves, mas }]. mas: palabras sueltas que también valen (dónde se hace, a un lado…)
export function crearBuscador(filas) {
  const fichas = filas.map(({ e, claves, mas }) => ({
    e, extra: ' ' + (MUSCULO[e.cat] || '') + ' ' + (mas || ''),
    claves: claves.map((c) => { const k = plano(c); return { k: ' ' + k + ' ', junto: k.replace(/ /g, ''), p: palabrasDe(c) }; }),
  }));
  const filtra = (vale) => fichas.filter((f) => f.claves.some((c) => vale(c, f.extra))).map((f) => f.e);

  // Los que encajan con lo que escribes, en el orden de la lista. Sin nada escrito, null
  return function buscar(texto) {
    const t = plano(texto);
    if (!t) return null;
    const todas = t.split(' ');
    const utiles = todas.filter((p) => !VACIAS.has(p));
    // Una letra suelta («remo T», «L sit») cuenta entera, menos la última, que igual aún estás escribiendo
    const palabras = (utiles.length ? utiles : todas).map((p, i, l) => (p.length === 1 && i < l.length - 1 ? [p + ' '] : formas(p)));
    const junto = formas(t.replace(/ /g, '')).filter((x) => x.length > 3);
    const empieza = (donde, ps) => ps.some((p) => donde.includes(' ' + p));
    const directos = filtra((c, extra) => palabras.every((ps) => empieza(c.k, ps) || empieza(extra, ps)) || junto.some((x) => c.junto.startsWith(x)));
    // «smith», «banda elástica», «a una mano»: otras formas de decir lo mismo
    const mismas = palabrasDe(texto);
    const iguales = !mismas.length || (directos.length && !mismas.includes('uni')) ? [] : filtra((c, extra) => mismas.every((w) => c.p.some((x) => x.startsWith(w)) || empieza(extra, [w])));
    if (iguales.length) return iguales;
    if (directos.length) return directos;
    // Un trozo de en medio
    return filtra((c) => palabras.every((ps) => ps.some((p) => c.k.includes(p))));
  };
}
