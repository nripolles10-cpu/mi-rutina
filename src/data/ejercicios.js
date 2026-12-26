import { stripAcc } from '../utils/format.js';
import { IMG_EJERCICIOS } from './imagenes.js';

/* =========================================================================
   CATÁLOGO DE EJERCICIOS
   Sirve para añadir o alternar un ejercicio sin escribirlo y para saber qué imagen le toca a cada uno.
   Cada fila: [id de la imagen, nombre, músculo, otros nombres]. La imagen es assets/ejercicios/<id>.webp;
   si todavía no existe, sale el icono de la pesa.
   ========================================================================= */
const FILAS = [
  // Los de la rutina de serie
  ['gemelo', 'Gemelo de pie', 'gemelos', ['Gemelo en máquina', 'Elevación de talones de pie']],
  ['aductores', 'Aductores', 'aductores', ['Aducción de cadera']],
  ['extCuadricepsUni', 'Extensión de cuádriceps unilateral', 'cuadriceps'],
  ['beltSquat', 'Belt squat', 'cuadriceps', ['Sentadilla con cinturón']],
  ['prensaPlacas', 'Prensa de placas', 'cuadriceps', ['Prensa unilateral']],
  ['extCuadricepsBi', 'Extensión de cuádriceps bilateral', 'cuadriceps', ['Extensión de cuádriceps']],
  ['femoralSentadoA', 'Femoral sentado', 'isquios', ['Curl femoral sentado']],
  ['pesoMuertoBelt', 'Peso muerto belt', 'lumbar', ['Peso muerto con cinturón']],
  ['hipThrust', 'Hip thrust', 'gluteo', ['Hip thrust con barra', 'Empuje de cadera']],
  ['abduccion', 'Abducción de cadera', 'abductores', ['Abductores']],
  ['absMaquinaB', 'Abdominales en máquina', 'core', ['Crunch en máquina']],
  ['aperturasMaq', 'Aperturas en máquina', 'pecho', ['Contractora de pecho', 'Pec deck']],
  ['pressIncMaq', 'Press inclinado en máquina', 'pecho_sup'],
  ['pressIncMulti', 'Press inclinado en Multipower', 'pecho_sup'],
  ['pressMaq', 'Press en máquina', 'pecho', ['Press de pecho en máquina']],
  ['elevLat', 'Elevaciones laterales', 'hombro_lat', ['Elevaciones laterales con mancuernas']],
  ['aperturasAtras', 'Aperturas hacia atrás', 'hombro_post', ['Contractora inversa', 'Pájaros en máquina']],
  ['curlBayesian', 'Curl bayesian en polea', 'biceps', ['Curl bayesian']],
  ['curlPredicador', 'Curl predicador', 'biceps', ['Curl predicador en máquina']],
  ['pressFrances', 'Press francés en máquina', 'triceps'],
  ['extTricepsPolea', 'Extensión de tríceps en polea', 'triceps', ['Tríceps en polea']],
  ['remoT', 'Remo T en máquina', 'espalda_alta', ['Remo en T', 'Remo T']],
  ['jalonPecho', 'Jalón al pecho', 'espalda', ['Jalón unilateral']],
  ['remoGironda', 'Remo gironda', 'espalda'],
  ['encogimientos', 'Encogimientos en remo', 'trapecio', ['Encogimientos en máquina']],
  ['antebrazoPolea', 'Antebrazo en polea', 'antebrazo', ['Curl de muñeca en polea']],
  // Pecho
  ['pressBanca', 'Press banca', 'pecho', ['Press de banca', 'Press banca con barra', 'Press plano con barra']],
  ['pressBancaManc', 'Press banca con mancuernas', 'pecho', ['Press plano con mancuernas', 'Press de pecho con mancuernas']],
  ['pressIncManc', 'Press inclinado con mancuernas', 'pecho_sup'],
  ['pressIncBarra', 'Press inclinado con barra', 'pecho_sup'],
  ['crucesAlta', 'Cruces en polea alta', 'pecho', ['Cruce de poleas']],
  ['crucesBaja', 'Cruces en polea baja', 'pecho_sup'],
  ['aperturasManc', 'Aperturas con mancuernas', 'pecho'],
  ['fondosPecho', 'Fondos en paralelas', 'pecho', ['Fondos']],
  ['flexiones', 'Flexiones', 'pecho'],
  // Espalda
  ['dominadas', 'Dominadas', 'espalda'],
  ['jalonAncho', 'Jalón con agarre ancho', 'espalda', ['Jalón al pecho con agarre ancho']],
  ['jalonNeutro', 'Jalón con agarre neutro', 'espalda', ['Jalón al pecho con agarre neutro']],
  ['remoBarra', 'Remo con barra', 'espalda_alta'],
  ['remoManc', 'Remo con mancuerna', 'espalda'],
  ['remoPoleaBaja', 'Remo en polea baja', 'espalda', ['Remo sentado en polea']],
  ['remoMaquina', 'Remo en máquina', 'espalda_alta'],
  ['pullover', 'Pullover en polea', 'espalda'],
  ['facePull', 'Face pull', 'hombro_post'],
  // Hombro y trapecio
  ['pressMilitar', 'Press militar', 'hombro', ['Press militar con barra']],
  ['pressHombroManc', 'Press de hombro con mancuernas', 'hombro', ['Press militar con mancuernas']],
  ['pressHombroMaq', 'Press de hombro en máquina', 'hombro', ['Press militar en máquina']],
  ['pressArnold', 'Press Arnold', 'hombro'],
  ['elevFrontal', 'Elevación frontal', 'hombro', ['Elevaciones frontales']],
  ['elevLatPolea', 'Elevaciones laterales en polea', 'hombro_lat'],
  ['elevLatMaq', 'Elevaciones laterales en máquina', 'hombro_lat'],
  ['pajaros', 'Pájaros con mancuernas', 'hombro_post', ['Pájaros']],
  ['encogManc', 'Encogimientos con mancuernas', 'trapecio', ['Encogimientos de hombros con mancuernas']],
  // Brazo
  ['curlBarra', 'Curl con barra', 'biceps', ['Curl de bíceps con barra']],
  ['curlManc', 'Curl alterno con mancuernas', 'biceps', ['Curl con mancuernas', 'Curl de bíceps con mancuernas']],
  ['curlMartillo', 'Curl martillo', 'biceps'],
  ['curlInclinado', 'Curl inclinado', 'biceps', ['Curl inclinado con mancuernas']],
  ['curlPolea', 'Curl en polea baja', 'biceps', ['Curl en polea', 'Curl de bíceps en polea']],
  ['francesBarra', 'Press francés con barra', 'triceps', ['Press francés']],
  ['tricepsCuerda', 'Tríceps con cuerda', 'triceps', ['Extensión de tríceps con cuerda']],
  ['tricepsNuca', 'Extensión de tríceps tras nuca', 'triceps', ['Tríceps tras nuca']],
  ['munecaManc', 'Curl de muñeca con mancuernas', 'antebrazo'],
  // Pierna: cuádriceps
  ['sentadilla', 'Sentadilla con barra', 'cuadriceps', ['Sentadilla', 'Sentadilla libre']],
  ['sentadillaFrontal', 'Sentadilla frontal', 'cuadriceps'],
  ['hack', 'Sentadilla hack', 'cuadriceps', ['Hack squat', 'Hack']],
  ['bulgara', 'Sentadilla búlgara', 'cuadriceps', ['Búlgaras']],
  ['prensaInclinada', 'Prensa inclinada', 'cuadriceps', ['Prensa', 'Prensa de piernas']],
  ['zancadas', 'Zancadas', 'cuadriceps', ['Zancadas caminando']],
  ['goblet', 'Sentadilla goblet', 'cuadriceps'],
  ['sentadillaMulti', 'Sentadilla en Multipower', 'cuadriceps'],
  ['cajon', 'Subida al cajón', 'gluteo', ['Step up']],
  // Pierna: por detrás
  ['pesoMuerto', 'Peso muerto', 'lumbar', ['Peso muerto convencional']],
  ['rumano', 'Peso muerto rumano', 'isquios', ['Rumano']],
  ['sumo', 'Peso muerto sumo', 'gluteo'],
  ['femoralTumbado', 'Femoral tumbado', 'isquios', ['Curl femoral tumbado']],
  ['hipThrustMaq', 'Hip thrust en máquina', 'gluteo'],
  ['patadaGluteo', 'Patada de glúteo en polea', 'gluteo', ['Patada de glúteo']],
  ['abduccionPolea', 'Abducción en polea', 'abductores'],
  ['gemeloSentado', 'Gemelo sentado', 'gemelos'],
  ['lumbarBanco', 'Extensión lumbar', 'lumbar', ['Hiperextensiones', 'Extensión lumbar en banco']],
  // Abdomen y cuerpo entero
  ['plancha', 'Plancha', 'core'],
  ['planchaLateral', 'Plancha lateral', 'core'],
  ['piernasColgado', 'Elevaciones de piernas', 'core', ['Elevaciones de piernas colgado']],
  ['crunchPolea', 'Crunch en polea', 'core', ['Crunch en polea alta']],
  ['rueda', 'Rueda abdominal', 'core'],
  ['giroRuso', 'Giro ruso', 'core'],
  ['deadBug', 'Dead bug', 'core'],
  ['pallof', 'Press Pallof', 'core'],
  ['granjero', 'Paseo del granjero', 'antebrazo', ['Farmer walk']],
];

const limpio = (t) => stripAcc(String(t || '')).toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').trim();

export const EJERCICIOS = FILAS.map(([id, nombre, cat, alias]) => ({ id, nombre, cat, claves: [nombre].concat(alias || []).map(limpio) }));

const POR_CLAVE = {};
EJERCICIOS.forEach((e) => e.claves.forEach((k) => { if (!POR_CLAVE[k]) POR_CLAVE[k] = e; }));

// Ejercicio del catálogo que corresponde a un nombre escrito a mano. Solo si coincide de verdad:
// es mejor el icono que la imagen de otro ejercicio.
export function ejercicioDe(nombre) {
  const n = limpio(nombre).replace(/ copia$/, '');
  return POR_CLAVE[n] || null;
}

// Imagen de un ejercicio: por su nombre y, si le cambiaste algo al nombre, por su id de serie cuando aún se parece
export function imagenEjercicio(id, ex) {
  const nombre = ex && ex.name;
  const e = ejercicioDe(nombre);
  if (e) return IMG_EJERCICIOS[e.id] || null;
  const base = EJERCICIOS.find((x) => x.id === id);
  if (!base) return null;
  const palabras = limpio(nombre).split(' ');
  const suyas = base.claves[0].split(' ').filter((p) => p.length > 3);
  return suyas.length && suyas.every((p) => palabras.includes(p)) ? IMG_EJERCICIOS[id] || null : null;
}

// Lista para elegir: los de un músculo o, si escribes algo, los que lo contienen
export function buscarEjercicios(texto, cat) {
  const p = limpio(texto).split(' ').filter(Boolean);
  if (!p.length) return EJERCICIOS.filter((e) => e.cat === cat);
  return EJERCICIOS.filter((e) => e.claves.some((k) => p.every((x) => k.includes(x))));
}
