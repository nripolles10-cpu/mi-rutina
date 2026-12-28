import { stripAcc } from '../utils/format.js';
import { IMG_EJERCICIOS } from './imagenes.js';
import { crearParecidos } from './parecidos.js';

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

// Otros nombres con los que se conocen en el gimnasio. Solo ayudan a reconocer la imagen
const OTROS_NOMBRES = {
  extCuadricepsBi: ['Extensión de pierna', 'Extensión de cuádriceps en máquina', 'Cuádriceps en máquina', 'Leg extension', 'Silla de cuádriceps', 'Máquina de extensión'],
  prensaInclinada: ['Prensa 45', 'Leg press', 'Prensa de cuádriceps', 'Prensa inclinada de pierna'], prensaHoriz: ['Prensa sentado', 'Prensa en máquina'],
  hack: ['Hack en máquina', 'Sentadilla hack en máquina', 'Sentadilla en hack', 'Jaca', 'Sentadilla jaca', 'Hacka', 'Máquina hack'], beltSquat: ['Belt squat en máquina', 'Belt', 'Sentadilla belt', 'Sentadilla con cinturón en máquina'],
  sentadilla: ['Squat', 'Sentadilla trasera', 'Back squat'], sentadillaFrontal: ['Front squat'], sentadillaMulti: ['Sentadilla guiada'], goblet: ['Goblet squat', 'Sentadilla goblet con mancuerna'],
  bulgara: ['Búlgara', 'Búlgara con mancuernas', 'Sentadilla búlgara con mancuernas', 'Bulgarian split squat'], zancadas: ['Lunge', 'Estocadas', 'Desplantes', 'Zancadas con mancuernas', 'Walking lunge'],
  cajon: ['Subida al banco', 'Subidas al cajón con mancuernas'], pendulo: ['Péndulo'], vsquat: ['V squat'],
  femoralTumbado: ['Femoral tumbado en máquina', 'Curl femoral en máquina', 'Curl femoral tumbado en máquina', 'Femoral', 'Curl femoral', 'Femoral en máquina', 'Leg curl', 'Curl de pierna tumbado', 'Lying leg curl'], femoralSentadoA: ['Femoral sentado en máquina', 'Curl femoral sentado en máquina', 'Seated leg curl', 'Curl de pierna sentado'],
  rumano: ['RDL', 'Peso muerto rumano con barra', 'Peso muerto piernas rígidas'], rumanoManc: ['Peso muerto con mancuernas', 'Rumano con mancuernas'], pesoMuerto: ['Deadlift', 'Peso muerto con barra'],
  buenosDias: ['Good morning'], nordico: ['Nordic curl', 'Femoral nórdico'], gluteHam: ['GHR'], lumbarBanco: ['Lumbares', 'Lumbar', 'Hiperextensión de espalda', 'Back extension'],
  hipThrustMaq: ['Glúteo en máquina'], puente: ['Puente de glúteo con barra', 'Glute bridge'], patadaGluteo: ['Glúteo en polea', 'Kickback de glúteo', 'Patada trasera en polea'], patadaGluteoMaq: ['Kickback en máquina'],
  abduccion: ['Abductor', 'Abductores en máquina', 'Máquina de abductores', 'Abducción', 'Abducción en máquina'], aductores: ['Aductor', 'Aductores en máquina', 'Máquina de aductores', 'Aducción', 'Aducción en máquina'],
  gemelo: ['Gemelo', 'Elevación de talones', 'Elevación de gemelos', 'Gemelo de pie en máquina', 'Calf raise'], gemeloSentado: ['Sóleo', 'Sóleo sentado', 'Gemelo sentado en máquina', 'Elevación de talones sentado'],
  pressMaq: ['Press hammer', 'Chest press', 'Press banca en máquina', 'Press plano en máquina', 'Press convergente', 'Press de pecho convergente', 'Máquina de pecho'], pressIncMaq: ['Press superior en máquina', 'Press inclinado convergente', 'Pecho superior en máquina'],
  pressBanca: ['Banca', 'Banca plana', 'Press plano', 'Bench press'], pressBancaManc: ['Press con mancuernas', 'Banca con mancuernas', 'Press plano mancuernas'], pressIncBarra: ['Press banca inclinado', 'Banca inclinada', 'Press banca inclinado con barra'],
  pressIncManc: ['Press inclinado', 'Press superior con mancuernas', 'Press banca inclinado con mancuernas'], declinadoBarra: ['Press declinado', 'Banca declinada'], bancaMulti: ['Banca en Multipower', 'Press de pecho en Multipower', 'Press plano en Multipower'],
  aperturasMaq: ['Aperturas', 'Contractora', 'Mariposa', 'Butterfly', 'Aperturas de pecho en máquina', 'Contractora en máquina'], aperturasManc: ['Aperturas planas con mancuernas', 'Aperturas en banco'],
  crucesAlta: ['Cruces desde arriba', 'Cruce de poleas desde arriba', 'Cruces', 'Cruces en polea', 'Cruce en polea', 'Crossover', 'Aperturas en polea', 'Polea alta de pecho'], crucesMedia: ['Aperturas en polea media'], crucesBaja: ['Cruces desde abajo', 'Cruce de poleas desde abajo', 'Aperturas en polea baja', 'Cruces ascendentes'],
  fondosPecho: ['Dips', 'Fondos de pecho', 'Fondos lastrados', 'Paralelas'], flexiones: ['Push up', 'Lagartijas', 'Flexiones de pecho'],
  dominadas: ['Pull up', 'Dominadas pronas', 'Dominadas lastradas'], dominadasAsist: ['Dominadas en máquina', 'Dominadas con goma', 'Dominadas asistidas en máquina'],
  jalonAncho: ['Jalón', 'Jalón ancho', 'Polea al pecho', 'Lat pulldown', 'Jalón al pecho ancho', 'Jalón en polea', 'Jalón en polea alta', 'Jalón dorsal'], jalonNeutro: ['Jalón neutro', 'Jalón al pecho neutro', 'Jalón estrecho', 'Jalón al pecho estrecho', 'Jalón con triángulo'],
  jalonSup: ['Jalón supinado', 'Jalón al pecho supino'], pullover: ['Pullover', 'Pullover en polea alta', 'Pullover con cuerda', 'Jalón con brazos rectos', 'Pulldown brazos rectos'], pulloverManc: ['Pullover en banco'],
  remoT: ['Remo T con apoyo', 'Remo T con pecho apoyado', 'Remo en punta', 'Remo con barra T', 'Remo con pecho apoyado', 'Remo con apoyo en pecho'], remoGironda: ['Gironda'], remoPoleaBaja: ['Remo bajo', 'Remo sentado', 'Remo en polea', 'Remo gironda a dos brazos'], remoMaquina: ['Remo hammer', 'Remo convergente', 'Remo alto en máquina', 'Remo sentado en máquina'],
  remoManc: ['Remo con mancuerna a un brazo', 'Remo serrucho', 'Remo a un brazo'], remoBarra: ['Remo inclinado con barra', 'Barbell row'],
  pressMilitar: ['Press militar de pie', 'Press de hombro con barra', 'Overhead press'], pressHombroManc: ['Press de hombro', 'Shoulder press', 'Press de hombro sentado con mancuernas'], hombroMulti: ['Press trasnuca en Multipower'],
  elevLat: ['Laterales', 'Vuelos laterales', 'Lateral raise', 'Laterales con mancuernas', 'Hombro lateral'], elevLatPolea: ['Laterales en polea', 'Hombro lateral en polea'], elevLatMaq: ['Laterales en máquina', 'Hombro lateral en máquina'], elevFrontal: ['Frontales', 'Elevaciones frontales con mancuernas'],
  aperturasAtras: ['Pec deck inverso', 'Hombro posterior en máquina', 'Deltoides posterior en máquina', 'Posterior en máquina', 'Contractora inversa de pecho', 'Aperturas inversas', 'Aperturas inversas en máquina', 'Hombro posterior', 'Deltoides posterior', 'Reverse fly'], cruceInverso: ['Hombro posterior en polea', 'Deltoides posterior en polea', 'Posterior en polea', 'Aperturas inversas en polea'], pajaros: ['Hombro posterior con mancuernas', 'Deltoides posterior con mancuernas'],
  encogManc: ['Encogimientos', 'Encogimientos de hombros', 'Shrugs', 'Encogimientos de trapecio', 'Trapecio con mancuernas'], menton: ['Remo al cuello', 'Upright row'],
  curlBarra: ['Curl', 'Curl de bíceps', 'Bíceps con barra'], curlManc: ['Curl alterno', 'Bíceps con mancuernas', 'Curl alterno de bíceps'], curlZ: ['Barra Z', 'Curl Z', 'Curl de bíceps con barra Z', 'Bíceps con barra Z'], curlPolea: ['Bíceps en polea', 'Curl de bíceps en polea baja', 'Curl en polea con cuerda'], curlMaq: ['Bíceps en máquina'],
  curlMartillo: ['Martillo', 'Curl martillo con mancuernas'], curlPredicador: ['Predicador', 'Predicador en máquina'], predicadorZ: ['Predicador con barra Z', 'Curl predicador con barra'], predicadorUni: ['Curl predicador con mancuerna'], curlArana: ['Spider curl'], curlBayesian: ['Bayesian', 'Bayesian en polea', 'Curl bayesiano', 'Bayesiano'], curlConcentrado: ['Concentrado'],
  extTricepsPolea: ['Extensión de tríceps en polea alta', 'Extensión de tríceps con barra', 'Extensión de tríceps', 'Pushdown', 'Tríceps en polea alta', 'Tríceps con barra', 'Tríceps en polea con barra', 'Jalón de tríceps'], tricepsCuerda: ['Tríceps en polea con cuerda', 'Extensión de tríceps en polea con cuerda', 'Tríceps cuerda en polea alta'],
  tricepsNucaPolea: ['Katana', 'Extensión katana', 'Tríceps katana', 'Extensión de tríceps por encima de la cabeza en polea', 'Tríceps overhead en polea', 'Tríceps overhead'], tricepsNuca: ['Copa de tríceps', 'Extensión de tríceps por encima de la cabeza', 'Copa a dos manos'],
  francesBarra: ['Press francés con barra Z', 'Rompecráneos', 'Skull crusher'], fondosBanco: ['Fondos de tríceps', 'Fondos en banco'], pressCerrado: ['Press banca estrecho', 'Press estrecho', 'Press banca con agarre cerrado'], patadaTriceps: ['Kickback de tríceps'],
  antebrazoPolea: ['Antebrazo'], facePull: ['Face pull en polea', 'Face pull con cuerda'], lumbarMaq: ['Lumbares en máquina', 'Espalda baja en máquina'], encogimientos: ['Trapecio en máquina', 'Encogimientos de trapecio en máquina'], gemeloPrensa: ['Gemelos en la prensa'], munecaManc: ['Muñeca', 'Curl de muñeca', 'Curl de antebrazo', 'Antebrazo con mancuernas'], munecaInversa: ['Extensión de muñeca'], granjero: ['Farmer', 'Granjero', 'Farmers walk'], colgarse: ['Colgado', 'Colgarse'],
  absMaquinaB: ['Abdominal en máquina', 'Crunch abdominal en máquina', 'Abdomen en máquina', 'Encogimientos abdominales en máquina'], crunchPolea: ['Abdominales en polea alta', 'Abdominales en polea', 'Crunch abdominal en polea', 'Crunch de rodillas en polea', 'Crunch con cuerda'], crunch: ['Crunch abdominal', 'Encogimientos abdominales', 'Sit up'],
  piernasColgado: ['Elevación de piernas en barra', 'Piernas colgado', 'Elevaciones de piernas en paralelas', 'Hanging leg raise'], rodillasParal: ['Elevación de rodillas en paralelas', 'Elevación de rodillas colgado'], plancha: ['Plank', 'Plancha abdominal', 'Plancha frontal'], planchaLateral: ['Side plank'],
  rueda: ['Rueda', 'Ab wheel', 'Rodillo abdominal'], giroRuso: ['Russian twist', 'Twist ruso'], lenador: ['Leñador', 'Woodchopper', 'Oblicuos en polea'], rotacionMaq: ['Oblicuos en máquina', 'Rotación de torso'], pallof: ['Pallof'], bicicleta: ['Bicicleta'],
};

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

const PARECIDOS = crearParecidos(EJERCICIOS.map((e) => ({ e, cat: e.cat, claves: e.claves.concat(OTROS_NOMBRES[e.id] || []) })));
// Los del catálogo que más se parecen a un nombre, para proponerlos al elegir la foto
export const parecidosA = (nombre, cat, n) => PARECIDOS.sugeridos(nombre, cat, n || 6).map((x) => x.e);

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
  return IMG_EJERCICIOS[idSegunLado(id, lado)] || IMG_EJERCICIOS[id] || null;
}
export function idSegunLado(id, lado) {
  return (lado === 'unilateral' ? A_UNO[id] : lado === 'bilateral' ? A_DOS[id] : null) || id;
}

// Imagen de un ejercicio: la que elegiste tú en «Fotos de la app» y, si no, la que le toca por su nombre
export function imagenEjercicio(id, ex) {
  if (ex && ex.imagen && IMG_EJERCICIOS[ex.imagen]) return IMG_EJERCICIOS[ex.imagen];
  const auto = imagenAutomatica(id, ex);
  return auto ? segunLado(auto.id, ex.lado || auto.lado) : null;
}

// { id, lado } de la imagen que le toca por su nombre, aunque no esté escrito igual, o null si no está claro
export function imagenAutomatica(id, ex) {
  const nombre = ex && ex.name;
  const e = ejercicioDe(nombre);
  if (e) return { id: e.id, lado: null };
  // Le cambiaste algo al nombre, pero sigue siendo el de serie
  const base = EJERCICIOS.find((x) => x.id === id);
  if (base) {
    const palabras = limpio(nombre).split(' ');
    const suyas = base.claves[0].split(' ').filter((p) => p.length > 3);
    if (suyas.length && suyas.every((p) => palabras.includes(p))) return { id, lado: null };
  }
  const p = nombre ? PARECIDOS.parecido(nombre, ex.cat) : null;
  return p ? { id: p.e.e.id, lado: p.lado } : null;
}

// Todos, o los que contienen lo que escribes (sin tildes y en cualquier orden)
export function buscarEjercicios(texto) {
  const p = limpio(texto).split(' ').filter(Boolean);
  return p.length ? EJERCICIOS.filter((e) => e.claves.some((k) => p.every((x) => k.includes(x)))) : EJERCICIOS;
}
