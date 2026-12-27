/* Imágenes que vienen con la app (las que genera Nacho con Gemini).
   Basta con dejar el archivo en su carpeta con el id como nombre: assets/recetas/<id>.webp,
   assets/ejercicios/<id>.webp o assets/portadas/<nombre>.webp. Una foto tuya siempre manda sobre estas. */
import { stripAcc } from '../utils/format.js';

const porId = (archivos) => {
  const out = {};
  Object.keys(archivos).forEach((ruta) => { out[ruta.split('/').pop().replace(/\.[a-z]+$/, '')] = archivos[ruta]; });
  return out;
};
export const IMG_RECETAS = porId(import.meta.glob('../assets/recetas/*.{webp,jpg}', { eager: true, query: '?url', import: 'default' }));
export const IMG_EJERCICIOS = porId(import.meta.glob('../assets/ejercicios/*.{webp,jpg}', { eager: true, query: '?url', import: 'default' }));
export const IMG_OBJETOS = porId(import.meta.glob('../assets/objetos/*.{webp,jpg}', { eager: true, query: '?url', import: 'default' }));
export const IMG_PORTADAS = porId(import.meta.glob('../assets/portadas/*.{webp,jpg}', { eager: true, query: '?url', import: 'default' }));

// Suplementos y material: la imagen sale del nombre que les hayas puesto
// La primera regla que encaja y tiene imagen decide
const SUPLEMENTOS = [[/creatina/, 'creatina'], [/caseina/, 'caseina'], [/protein|whey|caseina/, 'whey'], [/vitamina d/, 'vitaminad'], [/multivit|vitamina/, 'multivitaminico'], [/pre ?-?entreno|citrulina|beta/, 'preentreno'], [/colageno/, 'colageno'], [/electrolit|sales/, 'electrolitos'], [/omega/, 'omega3'], [/magnesio|zma/, 'magnesio'], [/cafe/, 'cafe']];
const MATERIAL = [[/munequeras?(?! de polea)/, 'munequeras'], [/de polea|tobillera/, 'polea'], [/strap/, 'straps'], [/cinturon/, 'cinturon'], [/cincha/, 'cincha'], [/rodillera/, 'rodilleras'], [/magnesia/, 'magnesia'], [/banda|goma/, 'bandas'], [/mosqueton|banda|goma/, 'mosqueton'], [/shaker|batidor/, 'shaker'], [/agua|botella/, 'agua']];
const plano = (t) => stripAcc(String(t || '')).toLowerCase();
export function imagenSuplemento(nombre) {
  const r = SUPLEMENTOS.find((x) => IMG_OBJETOS[x[1]] && x[0].test(plano(nombre)));
  return r ? IMG_OBJETOS[r[1]] : null;
}
export function imagenesMaterial(texto) {
  return MATERIAL.filter((x) => x[0].test(plano(texto))).map((x) => IMG_OBJETOS[x[1]]).filter(Boolean);
}

// Cada pasillo de la compra; los que no tienen imagen llevan su icono
const PASILLO = { frutos: 'bascula', proteina: 'whey' };
export const imagenPasillo = (id) => IMG_OBJETOS[id] || IMG_OBJETOS[PASILLO[id]] || null;
// desayuno, comida, cena y snack
export const imagenMomento = (m) => IMG_OBJETOS['m_' + m] || null;

const LOGRO = { ses1: 'l_entreno', ses10: 'l_entreno', ses25: 'l_entreno', ses50: 'l_entreno', ses100: 'l_corona', racha2: 'l_racha', racha4: 'l_racha', racha8: 'l_racha', racha12: 'l_racha',
  pr1: 'l_trofeo', pr10: 'l_trofeo', pr25: 'l_trofeo', vol10k: 'l_kilos', vol100k: 'l_kilos', vol1m: 'l_kilos', peso: 'l_objetivo', registro7: 'l_descanso', pasos7: 'l_pasos', medida1: 'l_medida', foto1: 'camara' };
// Primero la suya (l_<id>); si no, la de su familia
export const imagenLogro = (id) => IMG_OBJETOS['l_' + id] || IMG_OBJETOS[LOGRO[id]] || null;

// La primera imagen que exista de una lista de ids
export const objeto = (...ids) => { const id = ids.find((x) => IMG_OBJETOS[x]); return id ? IMG_OBJETOS[id] : null; };

// Portada del día: la zona del gimnasio del músculo con más ejercicios
const ZONA = { cuadriceps: 'pierna', aductores: 'pierna', gemelos: 'pierna', gluteo: 'gluteo', isquios: 'gluteo', abductores: 'gluteo', lumbar: 'gluteo', pecho: 'pecho', pecho_sup: 'pecho', hombro: 'pecho', hombro_lat: 'pecho', triceps: 'pecho',
  espalda: 'espalda', espalda_alta: 'espalda', trapecio: 'espalda', hombro_post: 'espalda', biceps: 'espalda', core: 'core', antebrazo: 'core' };
const BRAZO = ['biceps', 'triceps', 'antebrazo'], HOMBRO = ['hombro', 'hombro_lat', 'hombro_post', 'trapecio'];
export function portadaDe(cats) {
  // Días dedicados a brazo u hombro: su portada, cuando la haya
  const mitad = (g) => cats && cats.filter((c) => g.includes(c)).length > cats.length / 2;
  if (mitad(BRAZO) && IMG_PORTADAS.brazo) return IMG_PORTADAS.brazo;
  if (mitad(HOMBRO) && IMG_PORTADAS.hombro) return IMG_PORTADAS.hombro;
  const n = {};
  (cats || []).forEach((c) => { const z = ZONA[c]; if (z) n[z] = (n[z] || 0) + 1; });
  const mejor = Object.keys(n).sort((a, b) => n[b] - n[a])[0];
  return IMG_PORTADAS[cats ? mejor : 'descanso'] || null;
}

// Foto de cabecera de cada cardio
const CARDIO = [[/cinta|correr|carrera|inclin/, 'cinta'], [/eliptica/, 'eliptica'], [/bici|spinning|ciclo/, 'bici'], [/escalador|escaleras|stair/, 'escaladora'], [/piscina|nadar|natacion/, 'piscina'], [/remo/, 'remo'], [/comba|cuerda|saltar/, 'comba']];
export function portadaCardio(nombre) {
  const n = plano(nombre);
  if (/parque|calle|fuera|aire libre|camin|andar|paseo|senderismo|pasos/.test(n) && !/cinta/.test(n)) return IMG_PORTADAS.parque || null;
  const r = CARDIO.find((x) => x[0].test(n));
  return r ? IMG_PORTADAS[r[1]] || null : null;
}
