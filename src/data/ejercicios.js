import { stripAcc } from '../utils/format.js';
import { IMG_EJERCICIOS } from './imagenes.js';

/* =========================================================================
   CATÁLOGO DE EJERCICIOS
   Sirve para añadir o alternar un ejercicio sin escribirlo y para saber qué imagen le toca a cada uno.
   Cada fila: [id de la imagen, nombre, músculo, otros nombres, 'uni' si se hace con un brazo o una pierna cada vez]. La imagen es assets/ejercicios/<id>.webp;
   si todavía no existe, sale el icono de la pesa.
   ========================================================================= */
const FILAS = [
  // Los de la rutina de serie
  ['gemelo', 'Gemelo de pie', 'gemelos', ['Gemelo en máquina', 'Elevación de talones de pie']],
  ['aductores', 'Aductores', 'aductores', ['Aducción de cadera']],
  ['extCuadricepsUni', 'Extensión de cuádriceps unilateral', 'cuadriceps', [], 'uni'],
  ['beltSquat', 'Belt squat', 'cuadriceps', ['Sentadilla con cinturón']],
  ['prensaPlacas', 'Prensa de placas', 'cuadriceps', ['Prensa unilateral'], 'uni'],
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
  ['curlBayesian', 'Curl bayesian en polea', 'biceps', ['Curl bayesian'], 'uni'],
  ['curlPredicador', 'Curl predicador', 'biceps', ['Curl predicador en máquina']],
  ['pressFrances', 'Press francés en máquina', 'triceps'],
  ['extTricepsPolea', 'Extensión de tríceps en polea', 'triceps', ['Tríceps en polea']],
  ['remoT', 'Remo T en máquina', 'espalda_alta', ['Remo en T', 'Remo T']],
  ['jalonPecho', 'Jalón al pecho', 'espalda', ['Jalón unilateral'], 'uni'],
  ['remoGironda', 'Remo gironda', 'espalda', [], 'uni'],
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
  ['remoManc', 'Remo con mancuerna', 'espalda', [], 'uni'],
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
  ['elevLatPolea', 'Elevaciones laterales en polea', 'hombro_lat', [], 'uni'],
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
  ['bulgara', 'Sentadilla búlgara', 'cuadriceps', ['Búlgaras'], 'uni'],
  ['prensaInclinada', 'Prensa inclinada', 'cuadriceps', ['Prensa', 'Prensa de piernas']],
  ['zancadas', 'Zancadas', 'cuadriceps', ['Zancadas caminando'], 'uni'],
  ['goblet', 'Sentadilla goblet', 'cuadriceps'],
  ['sentadillaMulti', 'Sentadilla en Multipower', 'cuadriceps'],
  ['cajon', 'Subida al cajón', 'gluteo', ['Step up'], 'uni'],
  // Pierna: por detrás
  ['pesoMuerto', 'Peso muerto', 'lumbar', ['Peso muerto convencional']],
  ['rumano', 'Peso muerto rumano', 'isquios', ['Rumano']],
  ['sumo', 'Peso muerto sumo', 'gluteo'],
  ['femoralTumbado', 'Femoral tumbado', 'isquios', ['Curl femoral tumbado']],
  ['hipThrustMaq', 'Hip thrust en máquina', 'gluteo'],
  ['patadaGluteo', 'Patada de glúteo en polea', 'gluteo', ['Patada de glúteo'], 'uni'],
  ['abduccionPolea', 'Abducción en polea', 'abductores', [], 'uni'],
  ['gemeloSentado', 'Gemelo sentado', 'gemelos'],
  ['lumbarBanco', 'Extensión lumbar', 'lumbar', ['Hiperextensiones', 'Extensión lumbar en banco']],
  // Abdomen y cuerpo entero
  ['plancha', 'Plancha', 'core'],
  ['planchaLateral', 'Plancha lateral', 'core', [], 'uni'],
  ['piernasColgado', 'Elevaciones de piernas', 'core', ['Elevaciones de piernas colgado']],
  ['crunchPolea', 'Crunch en polea', 'core', ['Crunch en polea alta']],
  ['rueda', 'Rueda abdominal', 'core'],
  ['giroRuso', 'Giro ruso', 'core'],
  ['deadBug', 'Dead bug', 'core'],
  ['pallof', 'Press Pallof', 'core', [], 'uni'],
  ['granjero', 'Paseo del granjero', 'antebrazo', ['Farmer walk']],
  // Pecho y hombro a un brazo
  ['pressMaqUni', 'Press en máquina a un brazo', 'pecho', [], 'uni'],
  ['pressBancaUni', 'Press banca con mancuerna a un brazo', 'pecho', [], 'uni'],
  ['pressIncUni', 'Press inclinado a un brazo', 'pecho_sup', ['Press inclinado con mancuerna a un brazo'], 'uni'],
  ['cruceUni', 'Cruce en polea a un brazo', 'pecho', ['Cruce de polea a un brazo'], 'uni'],
  ['aperturasUni', 'Aperturas en máquina a un brazo', 'pecho', [], 'uni'],
  ['pressHombroUni', 'Press de hombro a un brazo', 'hombro', ['Press militar a un brazo'], 'uni'],
  ['landmineUni', 'Press landmine a un brazo', 'hombro', [], 'uni'],
  ['elevLatUni', 'Elevación lateral a un brazo', 'hombro_lat', ['Elevaciones laterales a un brazo'], 'uni'],
  ['pajaroPoleaUni', 'Pájaro en polea a un brazo', 'hombro_post', ['Pájaros en polea a un brazo'], 'uni'],
  // Espalda a un brazo
  ['remoMaqUni', 'Remo en máquina a un brazo', 'espalda', [], 'uni'],
  ['jalonMaqUni', 'Jalón en máquina a un brazo', 'espalda', [], 'uni'],
  ['jalonRodUni', 'Jalón de rodillas a un brazo', 'espalda', ['Jalón arrodillado a un brazo'], 'uni'],
  ['pulloverUni', 'Pullover en polea a un brazo', 'espalda', [], 'uni'],
  ['meadows', 'Remo Meadows', 'espalda_alta', ['Remo landmine a un brazo'], 'uni'],
  ['remoPieUni', 'Remo de pie en polea a un brazo', 'espalda', [], 'uni'],
  ['remoIncUni', 'Remo en banco inclinado a un brazo', 'espalda_alta', [], 'uni'],
  ['aperturasAtrasUni', 'Aperturas hacia atrás a un brazo', 'hombro_post', ['Contractora inversa a un brazo'], 'uni'],
  ['encogUni', 'Encogimiento a un brazo', 'trapecio', ['Encogimientos a un brazo'], 'uni'],
  // Brazo a una mano
  ['curlConcentrado', 'Curl concentrado', 'biceps', [], 'uni'],
  ['predicadorUni', 'Curl predicador con mancuerna a un brazo', 'biceps', ['Curl predicador a un brazo'], 'uni'],
  ['predicadorMaqUni', 'Curl predicador en máquina a un brazo', 'biceps', [], 'uni'],
  ['curlPoleaUni', 'Curl en polea a un brazo', 'biceps', [], 'uni'],
  ['martilloCruzadoUni', 'Curl martillo cruzado', 'biceps', [], 'uni'],
  ['tricepsPoleaUni', 'Tríceps en polea a un brazo', 'triceps', ['Extensión de tríceps en polea a un brazo'], 'uni'],
  ['tricepsNucaUni', 'Tríceps tras nuca a un brazo', 'triceps', ['Extensión de tríceps tras nuca a un brazo'], 'uni'],
  ['patadaTriceps', 'Patada de tríceps', 'triceps', ['Patada de tríceps con mancuerna'], 'uni'],
  ['patadaTricepsPolea', 'Patada de tríceps en polea', 'triceps', [], 'uni'],
  // Pierna por delante, a una pierna
  ['prensaIncUni', 'Prensa inclinada a una pierna', 'cuadriceps', [], 'uni'],
  ['hackUni', 'Sentadilla hack a una pierna', 'cuadriceps', [], 'uni'],
  ['splitSquat', 'Zancada estática', 'cuadriceps', ['Split squat'], 'uni'],
  ['zancadaAtras', 'Zancada hacia atrás', 'cuadriceps', ['Zancadas hacia atrás'], 'uni'],
  ['zancadaLateral', 'Zancada lateral', 'aductores', [], 'uni'],
  ['zancadaMulti', 'Zancada en Multipower', 'cuadriceps', ['Zancadas en Multipower'], 'uni'],
  ['bulgaraMulti', 'Búlgara en Multipower', 'gluteo', ['Sentadilla búlgara en Multipower'], 'uni'],
  ['pistol', 'Sentadilla a una pierna', 'cuadriceps', ['Pistol squat'], 'uni'],
  ['stepDown', 'Bajada de cajón', 'cuadriceps', ['Step down'], 'uni'],
  // Pierna por detrás, a una pierna
  ['femoralSentUni', 'Femoral sentado a una pierna', 'isquios', ['Curl femoral sentado a una pierna'], 'uni'],
  ['femoralTumbUni', 'Femoral tumbado a una pierna', 'isquios', ['Curl femoral tumbado a una pierna'], 'uni'],
  ['femoralPieUni', 'Femoral de pie', 'isquios', ['Curl femoral de pie'], 'uni'],
  ['rumanoUni', 'Peso muerto rumano a una pierna', 'isquios', [], 'uni'],
  ['hipThrustUni', 'Hip thrust a una pierna', 'gluteo', [], 'uni'],
  ['patadaGluteoMaq', 'Patada de glúteo en máquina', 'gluteo', [], 'uni'],
  ['gemeloUni', 'Gemelo de pie a una pierna', 'gemelos', ['Gemelo a una pierna'], 'uni'],
  ['gemeloPrensaUni', 'Gemelo en prensa a una pierna', 'gemelos', [], 'uni'],
  ['aductorPolea', 'Aducción en polea', 'aductores', [], 'uni'],
  // Más pecho
  ['bancaMulti', 'Press banca en Multipower', 'pecho'],
  ['declinadoBarra', 'Press declinado con barra', 'pecho'],
  ['declinadoMaq', 'Press declinado en máquina', 'pecho'],
  ['aperturasInc', 'Aperturas inclinadas con mancuernas', 'pecho_sup'],
  ['crucesMedia', 'Cruces en polea media', 'pecho'],
  ['fondosMaq', 'Fondos en máquina', 'pecho'],
  ['fondosAsist', 'Fondos asistidos', 'pecho'],
  ['flexInclinadas', 'Flexiones inclinadas', 'pecho'],
  ['pulloverManc', 'Pullover con mancuerna', 'pecho'],
  // Más espalda
  ['dominadasAsist', 'Dominadas asistidas', 'espalda'],
  ['dominadasSup', 'Dominadas supinas', 'espalda', ['Chin up']],
  ['jalonSup', 'Jalón supino', 'espalda', ['Jalón con agarre supino']],
  ['jalonMaq', 'Jalón en máquina', 'espalda'],
  ['remoPendlay', 'Remo Pendlay', 'espalda_alta'],
  ['remoIncManc', 'Remo en banco inclinado', 'espalda_alta', ['Remo con mancuernas en banco inclinado']],
  ['remoMulti', 'Remo en Multipower', 'espalda_alta'],
  ['remoInvertido', 'Remo invertido', 'espalda_alta'],
  ['rackPull', 'Rack pull', 'lumbar'],
  // Más hombro y trapecio
  ['hombroMulti', 'Press de hombro en Multipower', 'hombro', ['Press militar en Multipower']],
  ['hombroBarraSent', 'Press de hombro sentado con barra', 'hombro', ['Press militar sentado']],
  ['frontalPolea', 'Elevación frontal en polea', 'hombro'],
  ['elevLatSent', 'Elevaciones laterales sentado', 'hombro_lat'],
  ['menton', 'Remo al mentón', 'hombro_lat'],
  ['cruceInverso', 'Cruce inverso en poleas', 'hombro_post', ['Pájaros en polea']],
  ['pajarosBanco', 'Pájaros en banco inclinado', 'hombro_post'],
  ['encogBarra', 'Encogimientos con barra', 'trapecio', ['Encogimientos de hombros con barra']],
  ['encogMulti', 'Encogimientos en Multipower', 'trapecio'],
  // Más brazo
  ['curlZ', 'Curl con barra Z', 'biceps'],
  ['predicadorZ', 'Curl predicador con barra Z', 'biceps'],
  ['curlMaq', 'Curl en máquina', 'biceps', ['Curl de bíceps en máquina']],
  ['curlArana', 'Curl araña', 'biceps'],
  ['curlPoleaAlta', 'Curl en polea alta', 'biceps'],
  ['bayesianDos', 'Curl bayesian a dos brazos', 'biceps'],
  ['pressCerrado', 'Press cerrado', 'triceps', ['Press banca cerrado']],
  ['fondosBanco', 'Fondos entre bancos', 'triceps'],
  ['tricepsNucaPolea', 'Tríceps tras nuca en polea', 'triceps', ['Extensión de tríceps tras nuca en polea']],
  // Más pierna por delante
  ['prensaHoriz', 'Prensa horizontal', 'cuadriceps', ['Prensa de placas a dos piernas']],
  ['pendulo', 'Sentadilla en péndulo', 'cuadriceps', ['Pendulum squat']],
  ['vsquat', 'V-squat', 'cuadriceps', ['Sentadilla en máquina V']],
  ['sissy', 'Sentadilla sissy', 'cuadriceps'],
  ['sentadillaCajon', 'Sentadilla al cajón', 'cuadriceps', ['Box squat']],
  ['hexagonal', 'Peso muerto con barra hexagonal', 'cuadriceps', ['Peso muerto hexagonal']],
  ['sentadillaSumo', 'Sentadilla sumo con mancuerna', 'aductores', ['Sentadilla sumo']],
  ['pared', 'Sentadilla en pared', 'cuadriceps', ['Sentadilla isométrica']],
  ['sentadillaManc', 'Sentadilla con mancuernas', 'cuadriceps'],
  // Más glúteo, femoral y gemelo
  ['rumanoManc', 'Peso muerto rumano con mancuernas', 'isquios'],
  ['buenosDias', 'Buenos días', 'isquios'],
  ['nordico', 'Curl nórdico', 'isquios'],
  ['gluteHam', 'Glute ham raise', 'isquios'],
  ['pullThrough', 'Pull through en polea', 'gluteo'],
  ['puente', 'Puente de glúteo', 'gluteo'],
  ['gemeloPrensa', 'Gemelo en prensa', 'gemelos'],
  ['gemeloMulti', 'Gemelo en Multipower', 'gemelos'],
  ['lumbarMaq', 'Extensión lumbar en máquina', 'lumbar'],
  // Más abdomen
  ['crunch', 'Crunch', 'core', ['Abdominales']],
  ['crunchInverso', 'Crunch inverso', 'core'],
  ['rodillasParal', 'Elevación de rodillas', 'core', ['Elevaciones de rodillas']],
  ['bicicleta', 'Bicicleta abdominal', 'core'],
  ['lenador', 'Leñador en polea', 'core', [], 'uni'],
  ['rotacionMaq', 'Rotación de torso en máquina', 'core', [], 'uni'],
  ['escaladores', 'Escaladores', 'core', ['Mountain climbers']],
  ['hollow', 'Hollow hold', 'core'],
  ['dragonFlag', 'Dragon flag', 'core', ['Dragon flags', 'Bandera del dragón']],
  ['maleta', 'Paseo de la maleta', 'core', ['Suitcase carry'], 'uni'],
  // Antebrazo y cuerpo entero
  ['munecaInversa', 'Curl de muñeca inverso', 'antebrazo'],
  ['munecaEspalda', 'Curl de muñeca por detrás', 'antebrazo'],
  ['curlInverso', 'Curl inverso', 'antebrazo', ['Curl inverso con barra']],
  ['pinza', 'Pinza con discos', 'antebrazo'],
  ['colgarse', 'Colgarse de la barra', 'antebrazo', ['Dead hang']],
  ['swing', 'Swing con kettlebell', 'gluteo', ['Kettlebell swing']],
  ['trineo', 'Empuje de trineo', 'cuadriceps', ['Trineo']],
  ['thruster', 'Thruster', 'cuadriceps'],
  ['saltoCajon', 'Salto al cajón', 'cuadriceps', ['Box jump']],
];

const limpio = (t) => stripAcc(String(t || '')).toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').trim();

export const EJERCICIOS = FILAS.map(([id, nombre, cat, alias, lado]) => ({ id, nombre, cat, uni: lado === 'uni', claves: [nombre].concat(alias || []).map(limpio) }));

const POR_CLAVE = {};
EJERCICIOS.forEach((e) => e.claves.forEach((k) => { if (!POR_CLAVE[k]) POR_CLAVE[k] = e; }));

// Ejercicio del catálogo que corresponde a un nombre escrito a mano. Solo si coincide de verdad:
// es mejor el icono que la imagen de otro ejercicio.
export function ejercicioDe(nombre) {
  const n = limpio(nombre).replace(/ copia$/, '');
  return POR_CLAVE[n] || null;
}

// El mismo ejercicio con los dos lados a la vez y con uno: [los dos, uno]. Con varios para el mismo, manda el primero
const PAREJAS = [
  ['extCuadricepsBi', 'extCuadricepsUni'], ['prensaInclinada', 'prensaIncUni'], ['prensaHoriz', 'prensaPlacas'], ['hack', 'hackUni'],
  ['femoralSentadoA', 'femoralSentUni'], ['femoralTumbado', 'femoralTumbUni'], ['gemelo', 'gemeloUni'], ['gemeloPrensa', 'gemeloPrensaUni'],
  ['hipThrust', 'hipThrustUni'], ['rumano', 'rumanoUni'], ['rumanoManc', 'rumanoUni'],
  ['pressMaq', 'pressMaqUni'], ['pressBancaManc', 'pressBancaUni'], ['pressIncManc', 'pressIncUni'], ['aperturasMaq', 'aperturasUni'],
  ['crucesAlta', 'cruceUni'], ['crucesMedia', 'cruceUni'], ['crucesBaja', 'cruceUni'],
  ['pressHombroManc', 'pressHombroUni'], ['elevLat', 'elevLatUni'], ['aperturasAtras', 'aperturasAtrasUni'], ['cruceInverso', 'pajaroPoleaUni'],
  ['jalonAncho', 'jalonPecho'], ['jalonNeutro', 'jalonPecho'], ['jalonMaq', 'jalonMaqUni'], ['remoPoleaBaja', 'remoGironda'], ['remoMaquina', 'remoMaqUni'],
  ['remoIncManc', 'remoIncUni'], ['pullover', 'pulloverUni'], ['encogManc', 'encogUni'],
  ['bayesianDos', 'curlBayesian'], ['curlPredicador', 'predicadorMaqUni'], ['curlMaq', 'predicadorMaqUni'], ['predicadorZ', 'predicadorUni'],
  ['curlPolea', 'curlPoleaUni'], ['curlMartillo', 'martilloCruzadoUni'],
  ['extTricepsPolea', 'tricepsPoleaUni'], ['tricepsCuerda', 'tricepsPoleaUni'], ['tricepsNuca', 'tricepsNucaUni'],
];
const A_UNO = {}, A_DOS = {};
PAREJAS.forEach(([dos, uno]) => { A_UNO[dos] = uno; if (!A_DOS[uno]) A_DOS[uno] = dos; });
// La imagen según cómo lo tengas puesto («Bilateral» o «Unilateral»). Si no has dicho nada, la del ejercicio
function segunLado(id, lado) {
  const otro = lado === 'unilateral' ? A_UNO[id] : lado === 'bilateral' ? A_DOS[id] : null;
  return (otro && IMG_EJERCICIOS[otro]) || IMG_EJERCICIOS[id] || null;
}

// Imagen de un ejercicio: por su nombre y, si le cambiaste algo al nombre, por su id de serie cuando aún se parece
export function imagenEjercicio(id, ex) {
  const nombre = ex && ex.name;
  const e = ejercicioDe(nombre);
  if (e) return segunLado(e.id, ex.lado);
  const base = EJERCICIOS.find((x) => x.id === id);
  if (!base) return null;
  const palabras = limpio(nombre).split(' ');
  const suyas = base.claves[0].split(' ').filter((p) => p.length > 3);
  return suyas.length && suyas.every((p) => palabras.includes(p)) ? segunLado(id, ex.lado) : null;
}

// Todos, o los que contienen lo que escribes (sin tildes y en cualquier orden)
export function buscarEjercicios(texto) {
  const p = limpio(texto).split(' ').filter(Boolean);
  return p.length ? EJERCICIOS.filter((e) => e.claves.some((k) => p.every((x) => k.includes(x)))) : EJERCICIOS;
}
