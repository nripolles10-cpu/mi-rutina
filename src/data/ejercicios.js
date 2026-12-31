import { IMG_EJERCICIOS } from './imagenes.js';
import { crearParecidos } from './parecidos.js';
import { crearBuscador, plano as limpio } from './buscador.js';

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
  // Tríceps en polea, hacia arriba (como un francés, pero en polea)
  ['francesPoleaCuerda', 'Press francés en polea con cuerda', 'triceps', ['Press francés en polea', 'Extensión de tríceps hacia arriba en polea']],
  ['francesPoleaBarra', 'Press francés en polea con barra', 'triceps', ['Extensión de tríceps hacia arriba en polea con barra']],
  ['katana', 'Extensión de tríceps katana', 'triceps', ['Katana', 'Extensión katana', 'Tríceps katana'], 'uni'],
  ['francesPoleaTumbado', 'Press francés tumbado en polea', 'triceps'],
  // Calistenia: barra, paralelas y anillas
  ['muscleUp', 'Muscle up', 'espalda', ['Muscle up en barra']],
  ['dominadasNeutras', 'Dominadas con agarre neutro', 'espalda', ['Dominadas neutras']],
  ['dominadasLastradas', 'Dominadas lastradas', 'espalda', ['Dominadas con lastre']],
  ['dominadasPecho', 'Dominadas explosivas al pecho', 'espalda', ['Dominadas explosivas', 'Dominadas al pecho']],
  ['dominadasArquero', 'Dominadas arquero', 'espalda'],
  ['dominadaUni', 'Dominada a un brazo', 'espalda', ['Dominadas a un brazo'], 'uni'],
  ['dominadasL', 'Dominadas en L', 'espalda'],
  ['dominadasEscap', 'Dominadas escapulares', 'espalda_alta', ['Retracciones escapulares']],
  ['fondosLastrados', 'Fondos lastrados', 'pecho', ['Fondos con lastre']],
  ['fondosRecta', 'Fondos en barra recta', 'pecho'],
  ['fondosAnillas', 'Fondos en anillas', 'pecho'],
  ['muscleUpAnillas', 'Muscle up en anillas', 'espalda'],
  ['frontLeverTuck', 'Front lever agrupado', 'espalda'],
  ['frontLever', 'Front lever', 'espalda'],
  ['backLever', 'Back lever', 'espalda'],
  ['skinCat', 'Skin the cat', 'espalda'],
  ['banderaHumana', 'Bandera humana', 'core', ['Human flag']],
  ['piesBarra', 'Pies a la barra', 'core', ['Toes to bar']],
  ['limpiaparabrisas', 'Limpiaparabrisas colgado', 'core', ['Limpiaparabrisas']],
  ['remoAnillas', 'Remo en anillas o TRX', 'espalda_alta', ['Remo en anillas', 'Remo en TRX']],
  ['tricepsCorporal', 'Extensión de tríceps en barra baja', 'triceps', ['Extensión de tríceps con peso corporal']],
  // Calistenia: suelo y equilibrios
  ['flexDiamante', 'Flexiones diamante', 'triceps', ['Flexiones cerradas']],
  ['flexDeclinadas', 'Flexiones declinadas', 'pecho_sup', ['Flexiones con pies elevados']],
  ['flexArquero', 'Flexiones arquero', 'pecho'],
  ['flexUni', 'Flexiones a una mano', 'pecho', ['Flexiones a un brazo'], 'uni'],
  ['flexPseudo', 'Flexiones pseudo planche', 'hombro'],
  ['flexPica', 'Flexiones en pica', 'hombro', ['Flexiones pica']],
  ['flexPino', 'Flexiones haciendo el pino', 'hombro', ['Flexiones en pino', 'Handstand push up']],
  ['flexPalmada', 'Flexiones con palmada', 'pecho', ['Flexiones explosivas']],
  ['pinoPared', 'Pino contra la pared', 'hombro', ['Pino en la pared']],
  ['pino', 'Pino libre', 'hombro', ['Pino', 'Handstand']],
  ['cuervo', 'Postura del cuervo', 'hombro', ['Cuervo']],
  ['lSit', 'L-sit', 'core', ['L sit en paralelas']],
  ['plancheInclinada', 'Planche inclinada', 'hombro', ['Planche lean']],
  ['plancheTuck', 'Planche agrupada', 'hombro', ['Tuck planche']],
  ['planche', 'Planche', 'hombro', ['Full planche']],
  // En casa: solo con el cuerpo
  ['flexRodillas', 'Flexiones con rodillas apoyadas', 'pecho', ['Flexiones de rodillas']],
  ['flexPared', 'Flexiones en la pared', 'pecho'],
  ['flexAbiertas', 'Flexiones abiertas', 'pecho', ['Flexiones con agarre ancho']],
  ['remoMesa', 'Remo bajo una mesa', 'espalda_alta', ['Remo en mesa']],
  ['sentadillaAire', 'Sentadilla sin peso', 'cuadriceps', ['Sentadilla al aire', 'Air squat']],
  ['sentadillaSalto', 'Sentadilla con salto', 'cuadriceps', ['Jump squat']],
  ['zancadaSalto', 'Zancada con salto', 'cuadriceps', ['Zancadas con salto']],
  ['cosaca', 'Sentadilla cosaca', 'aductores', ['Cossack squat'], 'uni'],
  ['shrimp', 'Sentadilla camarón', 'cuadriceps', ['Shrimp squat'], 'uni'],
  ['nordicoInverso', 'Nórdico inverso', 'cuadriceps', ['Reverse nordic']],
  ['zancadaCruzada', 'Zancada cruzada', 'gluteo', ['Curtsy lunge'], 'uni'],
  ['puenteUni', 'Puente de glúteo a una pierna', 'gluteo', [], 'uni'],
  ['patadaSuelo', 'Patada de glúteo en el suelo', 'gluteo', ['Patada de glúteo a cuatro apoyos'], 'uni'],
  ['hidrante', 'Elevación lateral a cuatro apoyos', 'abductores', ['Hidrante', 'Fire hydrant'], 'uni'],
  ['almeja', 'Almeja', 'abductores', ['Clamshell'], 'uni'],
  ['abduccionSuelo', 'Abducción tumbado de lado', 'abductores', ['Abducción en el suelo'], 'uni'],
  ['femoralDeslizante', 'Curl femoral deslizante', 'isquios', ['Curl femoral con toalla']],
  ['gemeloEscalon', 'Gemelo en escalón', 'gemelos', ['Gemelo sin peso']],
  ['tibial', 'Elevación de puntas (tibial)', 'gemelos', ['Tibial', 'Elevación de puntas', 'Tibial anterior']],
  ['superman', 'Superman', 'lumbar'],
  ['piernasTumbado', 'Elevaciones de piernas tumbado', 'core', ['Elevación de piernas tumbado']],
  ['sitUp', 'Sit-up', 'core', ['Abdominales completos']],
  ['vUp', 'V-ups', 'core', ['Abdominales en V', 'V up']],
  ['tijeras', 'Tijeras', 'core', ['Flutter kicks']],
  ['talones', 'Toques de talón', 'core', ['Heel touches']],
  ['crunchOblicuo', 'Crunch cruzado', 'core', ['Crunch oblicuo'], 'uni'],
  ['birdDog', 'Bird dog', 'core'],
  ['planchaCopenhague', 'Plancha copenhague', 'aductores', ['Copenhagen plank'], 'uni'],
  ['planchaToques', 'Plancha con toques de hombro', 'core', ['Toques de hombro']],
  ['oso', 'Paso del oso', 'core', ['Bear crawl']],
  ['burpee', 'Burpees', 'cuadriceps'],
  ['jumpingJack', 'Jumping jacks', 'gemelos', ['Saltos de tijera']],
  ['rodillasAltas', 'Rodillas altas', 'cuadriceps', ['High knees', 'Skipping']],
  // En casa: con goma
  ['gomaRemo', 'Remo sentado con goma', 'espalda', ['Remo con goma']],
  ['gomaJalon', 'Jalón con goma', 'espalda', ['Jalón al pecho con goma']],
  ['gomaPecho', 'Press de pecho con goma', 'pecho'],
  ['gomaHombro', 'Press de hombro con goma', 'hombro', ['Press militar con goma']],
  ['gomaCurl', 'Curl con goma', 'biceps', ['Curl de bíceps con goma']],
  ['gomaTriceps', 'Extensión de tríceps con goma', 'triceps', ['Tríceps con goma']],
  ['gomaLateral', 'Elevaciones laterales con goma', 'hombro_lat'],
  ['gomaAperturas', 'Aperturas hacia atrás con goma', 'hombro_post', ['Pájaros con goma']],
  ['gomaSentadilla', 'Sentadilla con goma', 'cuadriceps'],
  ['gomaPasos', 'Pasos laterales con goma', 'abductores', ['Caminata lateral con goma']],
  ['gomaPatada', 'Patada de glúteo con goma', 'gluteo', [], 'uni'],
  // Gimnasio: más brazo
  ['tricepsCruzado', 'Extensión de tríceps en poleas cruzadas', 'triceps', ['Tríceps en poleas cruzadas', 'Extensión cruzada de tríceps']],
  ['tricepsSupino', 'Extensión de tríceps con agarre inverso', 'triceps', ['Tríceps en polea con agarre inverso']],
  ['francesManc', 'Press francés con mancuernas', 'triceps'],
  ['francesSentado', 'Press francés sentado con barra Z', 'triceps', ['Press francés sentado']],
  ['martilloPolea', 'Curl martillo en polea con cuerda', 'biceps', ['Curl martillo en polea']],
  ['curlZottman', 'Curl Zottman', 'biceps'],
  ['curlArrastre', 'Curl arrastre', 'biceps', ['Drag curl']],
  ['rodilloMuneca', 'Rodillo de muñeca', 'antebrazo', ['Rodillo de antebrazo']],
  // Gimnasio: más pecho y hombro
  ['declinadoManc', 'Press declinado con mancuernas', 'pecho'],
  ['pressSuelo', 'Press en el suelo con mancuernas', 'pecho', ['Press en el suelo', 'Floor press']],
  ['pressPolea', 'Press de pecho en polea', 'pecho', ['Press de pecho en poleas']],
  ['aperturasPoleaBanco', 'Aperturas en polea en banco', 'pecho', ['Aperturas en polea tumbado']],
  ['rotExterna', 'Rotación externa en polea', 'hombro_post', ['Rotación externa', 'Rotación externa de hombro'], 'uni'],
  ['rotInterna', 'Rotación interna en polea', 'hombro', ['Rotación interna', 'Rotación interna de hombro'], 'uni'],
  ['yBanco', 'Elevaciones en Y', 'espalda_alta', ['Elevaciones en Y en banco inclinado']],
  ['pressTrasnuca', 'Press tras nuca', 'hombro', ['Press trasnuca', 'Press militar tras nuca']],
  ['pushPress', 'Push press', 'hombro', ['Press con impulso']],
  ['frontalDisco', 'Elevación frontal con disco', 'hombro'],
  ['landmineDos', 'Press landmine', 'hombro', ['Press landmine a dos manos']],
  ['encogPolea', 'Encogimientos en polea', 'trapecio', ['Encogimientos de hombros en polea']],
  // Gimnasio: más espalda
  ['remoSupino', 'Remo con barra supino', 'espalda', ['Remo supino', 'Remo Yates']],
  ['remoAncho', 'Remo en polea con agarre ancho', 'espalda_alta', ['Remo con agarre ancho']],
  ['pulloverMaq', 'Pullover en máquina', 'espalda'],
  ['jalonTrasnuca', 'Jalón tras nuca', 'espalda', ['Jalón trasnuca']],
  ['remoTBarra', 'Remo con barra T', 'espalda_alta', ['Remo T libre', 'Remo landmine']],
  ['remoSello', 'Remo sello', 'espalda_alta', ['Seal row']],
  ['remoRenegado', 'Remo renegado', 'espalda', ['Renegade row']],
  ['remoGorila', 'Remo gorila', 'espalda', ['Gorilla row']],
  // Gimnasio: más pierna y cadera
  ['zancadasBarra', 'Zancadas con barra', 'cuadriceps', ['Zancada con barra'], 'uni'],
  ['zercher', 'Sentadilla Zercher', 'cuadriceps', ['Zercher']],
  ['sentadillaLandmine', 'Sentadilla landmine', 'cuadriceps'],
  ['sentadillaOverhead', 'Sentadilla overhead', 'cuadriceps', ['Overhead squat']],
  ['hipThrustMulti', 'Hip thrust en Multipower', 'gluteo'],
  ['rumanoMulti', 'Peso muerto rumano en Multipower', 'isquios', ['Rumano en Multipower']],
  ['rumanoMaq', 'Peso muerto rumano en máquina', 'isquios', ['Rumano en máquina', 'Peso muerto en máquina']],
  // La máquina de pie con un brazo a cada lado (Multi Flight)
  ['elevLatMaqPie', 'Elevaciones laterales en máquina de pie', 'hombro_lat'],
  ['aperturasMaqPie', 'Aperturas en máquina de pie', 'pecho', ['Aperturas de pecho en máquina de pie']],
  ['aperturasMaqInf', 'Aperturas de pecho inferior en máquina de pie', 'pecho', ['Aperturas de pecho inferior']],
  ['hiperInversa', 'Hiperextensión inversa', 'gluteo', ['Reverse hyper']],
  ['rodillaPolea', 'Elevación de rodilla en polea', 'cuadriceps', ['Flexión de cadera en polea', 'Psoas en polea'], 'uni'],
  ['gemeloBurro', 'Gemelo burro en máquina', 'gemelos', ['Gemelo burro', 'Donkey calf raise']],
  // Gimnasio: abdomen con peso, barra olímpica y funcional
  ['crunchDeclinado', 'Crunch en banco declinado', 'core', ['Crunch declinado']],
  ['inclinacionLateral', 'Inclinación lateral con mancuerna', 'core', ['Inclinaciones laterales'], 'uni'],
  ['giroLandmine', 'Giro landmine', 'core', ['Rotación landmine']],
  ['cargada', 'Cargada', 'cuadriceps', ['Cargada con barra', 'Power clean']],
  ['arrancada', 'Arrancada', 'hombro', ['Arrancada con barra', 'Snatch']],
  ['dosTiempos', 'Dos tiempos', 'hombro', ['Clean and jerk']],
  ['getUp', 'Levantada turca', 'core', ['Turkish get up'], 'uni'],
  ['wallBall', 'Wall ball', 'cuadriceps', ['Lanzamiento de balón a la pared']],
  ['ballSlam', 'Lanzamiento de balón al suelo', 'core', ['Ball slam']],
  ['cuerdas', 'Cuerdas de batida', 'hombro', ['Battle ropes']],
  ['trineoTirar', 'Arrastre de trineo hacia atrás', 'cuadriceps', ['Arrastre de trineo']],
  // Los últimos que faltaban
  ['vacio', 'Vacío abdominal', 'core', ['Stomach vacuum', 'Hipopresivo']],
  ['planchaInversa', 'Plancha inversa', 'core', ['Reverse plank']],
  ['rodillasSentado', 'Encogimiento de rodillas sentado', 'core', ['Rodillas al pecho sentado']],
  ['puenteRana', 'Puente de glúteo en rana', 'gluteo', ['Frog pump']],
  ['patinador', 'Saltos de patinador', 'cuadriceps', ['Patinador', 'Skater jumps']],
  ['dominadasComando', 'Dominadas comando', 'espalda', ['Commando pull up']],
  ['remoMancDos', 'Remo con dos mancuernas', 'espalda_alta', ['Remo con mancuernas']],
  ['mentonPolea', 'Remo al mentón en polea', 'hombro_lat'],
  ['cuelloFlexion', 'Flexión de cuello con disco', 'trapecio', ['Flexión de cuello']],
  ['cuelloExtension', 'Extensión de cuello con disco', 'trapecio', ['Extensión de cuello']],
  ['muertoKettle', 'Peso muerto con kettlebell', 'lumbar'],
  ['pressSvend', 'Press Svend con disco', 'pecho', ['Press con disco', 'Press Svend']],
  // Hip thrust con torre de placas y más abdominales
  ['hipThrustPlacas', 'Hip thrust en máquina de placas', 'gluteo', ['Hip thrust de placas', 'Hip thrust con placas']],
  ['crunchPoleaPie', 'Crunch en polea de pie', 'core', ['Abdominales en polea de pie']],
  ['crunchPoleaOblicuo', 'Crunch oblicuo en polea', 'core', ['Crunch en polea con giro'], 'uni'],
  ['crunchDisco', 'Crunch con disco', 'core', ['Crunch con peso', 'Abdominales con disco']],
  ['crunchFitball', 'Crunch en fitball', 'core', ['Crunch en pelota', 'Abdominales en fitball']],
  ['crunchPiernas', 'Crunch con piernas en alto', 'core', ['Crunch con piernas elevadas']],
  ['piernasBanco', 'Elevación de piernas en banco inclinado', 'core', ['Elevaciones de piernas en banco']],
  ['rodillasOblicuo', 'Elevación de rodillas lateral colgado', 'core', ['Oblicuos colgado']],
  ['inclinacionPolea', 'Inclinación lateral en polea', 'core', ['Inclinaciones laterales en polea'], 'uni'],
  ['oblicuosRomana', 'Oblicuos en banco de hiperextensiones', 'core', ['Hiperextensión lateral', 'Oblicuos en banco romano'], 'uni'],
  ['planchaDisco', 'Plancha con peso', 'core', ['Plancha con disco', 'Plancha lastrada']],
  ['planchaSpiderman', 'Plancha con rodilla al codo', 'core', ['Plancha spiderman']],
];

// Otros nombres con los que se conocen en el gimnasio. Solo ayudan a reconocer la imagen
const OTROS_NOMBRES = {
  extCuadricepsBi: ['Extensión de pierna', 'Extensión de cuádriceps en máquina', 'Cuádriceps en máquina', 'Leg extension', 'Silla de cuádriceps', 'Máquina de extensión'],
  prensaInclinada: ['Prensa 45', 'Leg press', 'Prensa de cuádriceps', 'Prensa inclinada de pierna'], prensaHoriz: ['Prensa sentado', 'Prensa en máquina'],
  hack: ['Hack en máquina', 'Sentadilla hack en máquina', 'Sentadilla en hack', 'Jaca', 'Sentadilla jaca', 'Hacka', 'Máquina hack'], beltSquat: ['Belt squat en máquina', 'Belt', 'Sentadilla belt', 'Sentadilla con cinturón en máquina'],
  sentadilla: ['Squat', 'Sentadilla trasera', 'Back squat'], sentadillaFrontal: ['Front squat'], sentadillaMulti: ['Sentadilla guiada'], goblet: ['Goblet squat', 'Sentadilla goblet con mancuerna', 'Sentadilla goblet con kettlebell'],
  bulgara: ['Búlgara', 'Búlgara con mancuernas', 'Sentadilla búlgara con mancuernas', 'Bulgarian split squat'], zancadas: ['Lunge', 'Estocadas', 'Desplantes', 'Zancadas con mancuernas', 'Walking lunge'],
  cajon: ['Subida al banco', 'Subidas al cajón con mancuernas', 'Subir escalón'], pendulo: ['Péndulo'], vsquat: ['V squat'],
  femoralTumbado: ['Femoral tumbado en máquina', 'Curl femoral en máquina', 'Curl femoral tumbado en máquina', 'Femoral', 'Curl femoral', 'Femoral en máquina', 'Leg curl', 'Curl de pierna tumbado', 'Lying leg curl'], femoralSentadoA: ['Femoral sentado en máquina', 'Curl femoral sentado en máquina', 'Seated leg curl', 'Curl de pierna sentado'],
  rumano: ['RDL', 'Peso muerto rumano con barra', 'Peso muerto piernas rígidas'], rumanoManc: ['Peso muerto con mancuernas', 'Rumano con mancuernas'], pesoMuerto: ['Deadlift', 'Peso muerto con barra'],
  buenosDias: ['Good morning'], nordico: ['Nordic curl', 'Femoral nórdico'], gluteHam: ['GHR'], lumbarBanco: ['Lumbares', 'Lumbar', 'Hiperextensión de espalda', 'Back extension'],
  hipThrustMaq: ['Glúteo en máquina', 'Hip thrust en máquina de discos', 'Hip thrust en máquina con discos'], puente: ['Puente de glúteo con barra', 'Glute bridge', 'Elevación de pelvis', 'Elevación de caderas'], patadaGluteo: ['Glúteo en polea', 'Kickback de glúteo', 'Patada trasera en polea'], patadaGluteoMaq: ['Kickback en máquina', 'Multicadera'],
  abduccion: ['Abductor', 'Abductores en máquina', 'Máquina de abductores', 'Abducción', 'Abducción en máquina'], aductores: ['Aductor', 'Aductores en máquina', 'Máquina de aductores', 'Aducción', 'Aducción en máquina'],
  gemelo: ['Gemelo', 'Elevación de talones', 'Elevación de gemelos', 'Gemelo de pie en máquina', 'Calf raise'], gemeloSentado: ['Sóleo', 'Sóleo sentado', 'Gemelo sentado en máquina', 'Elevación de talones sentado'],
  pressMaq: ['Press hammer', 'Chest press', 'Press banca en máquina', 'Press plano en máquina', 'Press convergente', 'Press de pecho convergente', 'Máquina de pecho'], pressIncMaq: ['Press superior en máquina', 'Press inclinado convergente', 'Pecho superior en máquina'],
  pressBanca: ['Banca', 'Banca plana', 'Press plano', 'Bench press'], pressBancaManc: ['Press con mancuernas', 'Banca con mancuernas', 'Press plano mancuernas'], pressIncBarra: ['Press banca inclinado', 'Banca inclinada', 'Press banca inclinado con barra'],
  pressIncManc: ['Press inclinado', 'Press superior con mancuernas', 'Press banca inclinado con mancuernas', 'Incline press'], declinadoBarra: ['Press declinado', 'Banca declinada'], bancaMulti: ['Banca en Multipower', 'Press de pecho en Multipower', 'Press plano en Multipower'],
  aperturasMaq: ['Aperturas', 'Contractora', 'Mariposa', 'Butterfly', 'Aperturas de pecho en máquina', 'Contractora en máquina'], aperturasManc: ['Aperturas planas con mancuernas', 'Aperturas en banco'],
  crucesAlta: ['Cruces desde arriba', 'Cruce de poleas desde arriba', 'Cruces', 'Cruces en polea', 'Cruce en polea', 'Crossover', 'Aperturas en polea', 'Polea alta de pecho'], crucesMedia: ['Aperturas en polea media', 'Cable crossover', 'Cable fly'], crucesBaja: ['Cruces desde abajo', 'Cruce de poleas desde abajo', 'Aperturas en polea baja', 'Cruces ascendentes'],
  fondosPecho: ['Dips', 'Fondos de pecho', 'Paralelas', 'Fondos en barras paralelas'], flexiones: ['Push up', 'Lagartijas', 'Flexiones de pecho', 'Flexiones de brazos', 'Flexiones lastradas'], flexInclinadas: ['Flexiones con manos elevadas', 'Flexiones en banco', 'Incline push up'],
  remoInvertido: ['Dominadas australianas', 'Remo australiano', 'Dominada australiana', 'Australian pull up', 'Remo con peso corporal'], hollow: ['Hollow body', 'Hollow rock'], saltoCajon: ['Salto a cajón'], pistol: ['Pistol', 'Sentadilla pistola'], sissy: ['Sissy squat'], pared: ['Wall sit', 'Silla en la pared'], cruceUni: ['Cruce a un brazo'],
  francesPoleaCuerda: ['Extensión de tríceps en polea baja', 'Extensión de tríceps por encima de la cabeza en polea baja', 'Francés en polea', 'Francés con cuerda', 'Tríceps hacia arriba en polea', 'Overhead cable extension'], francesPoleaBarra: ['Francés en polea con barra'], katana: ['Extensión katana unilateral', 'Extensión de tríceps hacia arriba en polea a un brazo', 'Press francés en polea a un brazo', 'Tríceps por encima de la cabeza en polea a un brazo'], francesPoleaTumbado: ['Francés tumbado en polea', 'Press francés en banco con polea'],
  dominadasNeutras: ['Dominadas agarre martillo'], dominadasLastradas: ['Weighted pull up'], dominadasPecho: ['Chest to bar'], dominadasArquero: ['Archer pull up'], dominadaUni: ['One arm pull up'], dominadasL: ['L sit pull up'], dominadasEscap: ['Scapular pull up', 'Escapulares en barra'], fondosLastrados: ['Weighted dips', 'Dips lastrados'], fondosRecta: ['Straight bar dips', 'Fondos en barra fija'], fondosAnillas: ['Ring dips'], muscleUpAnillas: ['Ring muscle up'], frontLeverTuck: ['Tuck front lever'], banderaHumana: ['Bandera'], piesBarra: ['Puntas a la barra'], limpiaparabrisas: ['Windshield wipers'], remoAnillas: ['Ring row', 'Remo suspensión'], tricepsCorporal: ['Tiger bend', 'Tríceps con peso corporal'],
  flexDiamante: ['Diamond push up', 'Flexiones de tríceps', 'Flexiones con manos juntas'], flexDeclinadas: ['Decline push up', 'Flexiones pies en banco'], flexArquero: ['Archer push up'], flexUni: ['One arm push up'], flexPseudo: ['Pseudo planche push up'], flexPica: ['Pike push up'], flexPalmada: ['Clap push up', 'Flexiones pliométricas'], cuervo: ['Frog stand', 'Crow'], pinoPared: ['Wall handstand', 'Vertical en la pared'], pino: ['Vertical', 'Parada de manos'], flexRodillas: ['Knee push up'], flexPared: ['Wall push up'], flexAbiertas: ['Wide push up'], sentadillaAire: ['Sentadilla con peso corporal', 'Sentadillas en casa'], sentadillaSalto: ['Sentadilla pliométrica'], zancadaSalto: ['Jumping lunge'], shrimp: ['Sentadilla gamba'], puenteUni: ['Single leg glute bridge'], patadaSuelo: ['Donkey kick', 'Patada de burro'], femoralDeslizante: ['Femoral con toalla', 'Sliding leg curl'], tibial: ['Tibialis raise', 'Tibiales'], piernasTumbado: ['Leg raise', 'Elevación de piernas en suelo'], sitUp: ['Situp'], talones: ['Tocar talones', 'Oblicuos en suelo'], oso: ['Caminata del oso'], burpee: ['Burpi'],
  gomaAperturas: ['Band pull apart'], gomaPasos: ['Monster walk'], tricepsCruzado: ['Cross body tríceps', 'Tríceps cruzado'], martilloPolea: ['Curl con cuerda', 'Martillo en polea', 'Martillo con cuerda'], rotExterna: ['Manguito rotador', 'External rotation'], rotInterna: ['Internal rotation'], landmineDos: ['Landmine press'], remoTBarra: ['T bar row', 'Remo punta libre'], cargada: ['Clean'], getUp: ['Get up turco'], ballSlam: ['Slam ball', 'Balón medicinal'], cuerdas: ['Battle rope'], trineoTirar: ['Sled pull'], inclinacionLateral: ['Side bend', 'Oblicuos con mancuerna'], sentadillaLandmine: ['Landmine squat'],
  dominadas: ['Pull up', 'Dominadas pronas', 'Dominadas abiertas', 'Dominadas con agarre ancho', 'Dominadas negativas', 'Dominadas en barra'], dominadasAsist: ['Dominadas en máquina', 'Dominadas con goma', 'Dominadas asistidas en máquina'],
  jalonAncho: ['Jalón', 'Jalón ancho', 'Polea al pecho', 'Lat pulldown', 'Jalón al pecho ancho', 'Jalón en polea', 'Jalón en polea alta', 'Jalón dorsal'], jalonNeutro: ['Jalón neutro', 'Jalón al pecho neutro', 'Jalón estrecho', 'Jalón al pecho estrecho', 'Jalón con triángulo'],
  jalonSup: ['Jalón supinado', 'Jalón al pecho supino'], pullover: ['Pullover', 'Pullover en polea alta', 'Pullover con cuerda', 'Jalón con brazos rectos', 'Pulldown brazos rectos'], pulloverManc: ['Pullover en banco'],
  remoT: ['Remo T con apoyo', 'Remo T con pecho apoyado', 'Remo en punta', 'Remo con pecho apoyado', 'Remo con apoyo en pecho'], remoGironda: ['Gironda'], remoPoleaBaja: ['Remo bajo', 'Remo sentado', 'Remo en polea', 'Remo gironda a dos brazos', 'Remo horizontal', 'Seated row'], remoMaquina: ['Remo hammer', 'Remo convergente', 'Remo alto en máquina', 'Remo sentado en máquina'],
  remoManc: ['Remo con mancuerna a un brazo', 'Remo serrucho', 'Remo a un brazo'], remoBarra: ['Remo inclinado con barra', 'Barbell row'],
  pressMilitar: ['Press militar de pie', 'Press de hombro con barra', 'Overhead press'], pressHombroManc: ['Press de hombro', 'Shoulder press', 'Press de hombro sentado con mancuernas'], hombroMulti: ['Press trasnuca en Multipower'],
  elevLat: ['Laterales', 'Vuelos laterales', 'Lateral raise', 'Laterales con mancuernas', 'Hombro lateral'], elevLatPolea: ['Laterales en polea', 'Hombro lateral en polea'], elevLatMaq: ['Laterales en máquina', 'Hombro lateral en máquina'], elevFrontal: ['Frontales', 'Elevaciones frontales con mancuernas'],
  aperturasAtras: ['Pec deck inverso', 'Hombro posterior en máquina', 'Deltoides posterior en máquina', 'Posterior en máquina', 'Contractora inversa de pecho', 'Aperturas inversas', 'Aperturas inversas en máquina', 'Hombro posterior', 'Deltoides posterior', 'Reverse fly'], cruceInverso: ['Hombro posterior en polea', 'Deltoides posterior en polea', 'Posterior en polea', 'Aperturas inversas en polea'], pajaros: ['Hombro posterior con mancuernas', 'Deltoides posterior con mancuernas'],
  encogManc: ['Encogimientos', 'Encogimientos de hombros', 'Shrugs', 'Encogimientos de trapecio', 'Trapecio con mancuernas'], menton: ['Remo al cuello', 'Upright row', 'Remo vertical'],
  curlBarra: ['Curl', 'Curl de bíceps', 'Bíceps con barra', 'Curl 21'], curlManc: ['Curl alterno', 'Bíceps con mancuernas', 'Curl alterno de bíceps'], curlZ: ['Barra Z', 'Curl Z', 'Curl de bíceps con barra Z', 'Bíceps con barra Z'], curlPolea: ['Bíceps en polea', 'Curl de bíceps en polea baja', 'Curl en polea con cuerda'], curlMaq: ['Bíceps en máquina'],
  curlMartillo: ['Martillo', 'Curl martillo con mancuernas'], curlPredicador: ['Predicador', 'Predicador en máquina'], predicadorZ: ['Predicador con barra Z', 'Curl predicador con barra'], predicadorUni: ['Curl predicador con mancuerna'], curlArana: ['Spider curl'], curlBayesian: ['Bayesian', 'Bayesian en polea', 'Curl bayesiano', 'Bayesiano'], curlConcentrado: ['Concentrado'],
  extTricepsPolea: ['Extensión de tríceps en polea alta', 'Extensión de tríceps con barra', 'Extensión de tríceps', 'Pushdown', 'Tríceps en polea alta', 'Tríceps con barra', 'Tríceps en polea con barra', 'Jalón de tríceps'], tricepsCuerda: ['Tríceps en polea con cuerda', 'Extensión de tríceps en polea con cuerda', 'Tríceps cuerda en polea alta'],
  tricepsNucaPolea: ['Extensión de tríceps por encima de la cabeza en polea', 'Tríceps overhead en polea', 'Tríceps overhead'], tricepsNuca: ['Copa de tríceps', 'Extensión de tríceps por encima de la cabeza', 'Copa a dos manos'],
  francesBarra: ['Press francés con barra Z', 'Rompecráneos', 'Skull crusher'], fondosBanco: ['Fondos de tríceps', 'Fondos en banco', 'Fondos en silla', 'Tríceps en silla', 'Bench dips'], pressCerrado: ['Press banca estrecho', 'Press estrecho', 'Press banca con agarre cerrado'], patadaTriceps: ['Kickback de tríceps'],
  antebrazoPolea: ['Antebrazo'], facePull: ['Face pull en polea', 'Face pull con cuerda'], lumbarMaq: ['Lumbares en máquina', 'Espalda baja en máquina'], encogimientos: ['Trapecio en máquina', 'Encogimientos de trapecio en máquina'], gemeloPrensa: ['Gemelos en la prensa'], munecaManc: ['Muñeca', 'Curl de muñeca', 'Curl de antebrazo', 'Antebrazo con mancuernas', 'Wrist curl'], munecaInversa: ['Extensión de muñeca'], granjero: ['Farmer', 'Granjero', 'Farmers walk'], colgarse: ['Colgado', 'Colgarse'],
  absMaquinaB: ['Abdominal en máquina', 'Crunch abdominal en máquina', 'Abdomen en máquina', 'Encogimientos abdominales en máquina'], crunchPolea: ['Abdominales en polea alta', 'Abdominales en polea', 'Crunch abdominal en polea', 'Crunch de rodillas en polea', 'Crunch con cuerda'], crunch: ['Crunch abdominal', 'Encogimientos abdominales'],
  piernasColgado: ['Elevación de piernas en barra', 'Piernas colgado', 'Elevaciones de piernas en paralelas', 'Hanging leg raise'], rodillasParal: ['Elevación de rodillas en paralelas', 'Elevación de rodillas colgado', 'Knee raise'], plancha: ['Plank', 'Plancha abdominal', 'Plancha frontal'], planchaLateral: ['Side plank'],
  rueda: ['Rueda', 'Ab wheel', 'Rodillo abdominal'], giroRuso: ['Russian twist', 'Twist ruso'], lenador: ['Leñador', 'Woodchopper', 'Oblicuos en polea'], rotacionMaq: ['Oblicuos en máquina', 'Rotación de torso'], pallof: ['Pallof'], bicicleta: ['Bicicleta', 'Bicycle crunch'], deadBug: ['Bicho muerto'],
  hipThrust: ['Elevación de cadera'],
  swing: ['Swing ruso'], wallBall: ['Balón medicinal en la pared'],
  flexPino: ['HSPU'],
  rumanoMaq: ['Máquina de peso muerto', 'Peso muerto con palanca', 'Peso muerto de discos en máquina', 'RDL en máquina', 'Deadlift machine'],
  elevLatMaqPie: ['Multi flight', 'Laterales de pie en máquina', 'Hombro lateral de pie en máquina', 'Standing lateral raise machine'],
  aperturasMaqPie: ['Multi flight', 'Pecho medio en máquina de pie', 'Cruces en máquina de pie', 'Standing fly machine'],
  aperturasMaqInf: ['Multi flight', 'Pecho inferior en máquina', 'Pecho inferior', 'Pectoral inferior en máquina de pie', 'Aperturas declinadas en máquina'],
  crunchInverso: ['Abdominal inferior', 'Abdominales inferiores', 'Reverse crunch'],
  femoralPieUni: ['Standing leg curl'],
  hipThrustPlacas: ['Máquina de hip thrust de placas', 'Glúteo en máquina de placas', 'Hip thrust máquina con selector'], crunchPoleaPie: ['Standing cable crunch', 'Crunch de pie en polea'], crunchPoleaOblicuo: ['Oblique cable crunch', 'Oblicuos en polea alta'],
  crunchDisco: ['Weighted crunch', 'Abdominales con peso'], crunchFitball: ['Crunch en balón suizo', 'Stability ball crunch', 'Crunch en pelota de pilates'], crunchPiernas: ['Crunch con pies en alto', 'Crunch con piernas a 90 grados'], piernasBanco: ['Incline leg raise', 'Elevación de piernas en banco declinado'],
  rodillasOblicuo: ['Hanging oblique raise', 'Rodillas a los lados colgado', 'Oblicuos en barra'], inclinacionPolea: ['Cable side bend', 'Oblicuos en polea baja'], oblicuosRomana: ['Oblicuos en silla romana', 'Side bend en banco'], planchaDisco: ['Weighted plank'], planchaSpiderman: ['Spiderman plank', 'Plancha con rodillas al codo'],
};

// Los que se pueden hacer en casa (con tu cuerpo, una goma, una silla o una pared) y los de barra, paralelas, anillas o suelo de un parque
const EN_CASA = new Set(('flexiones flexInclinadas flexDiamante flexDeclinadas flexArquero flexUni flexPseudo flexPica flexPino flexPalmada flexRodillas flexPared flexAbiertas fondosBanco remoMesa '
  + 'sentadillaAire sentadillaSalto zancadaSalto cosaca shrimp pistol nordicoInverso nordico sissy pared splitSquat zancadas zancadaAtras zancadaLateral zancadaCruzada bulgara stepDown cajon '
  + 'puente puenteUni hipThrustUni patadaSuelo hidrante almeja abduccionSuelo femoralDeslizante gemeloEscalon gemeloUni tibial superman '
  + 'plancha planchaLateral planchaCopenhague planchaToques crunch crunchInverso crunchOblicuo bicicleta hollow deadBug birdDog escaladores vacio planchaInversa rodillasSentado puenteRana patinador piernasTumbado sitUp vUp tijeras talones dragonFlag lSit crunchPiernas planchaSpiderman '
  + 'oso burpee jumpingJack rodillasAltas pinoPared pino cuervo plancheInclinada plancheTuck planche '
  + 'gomaRemo gomaJalon gomaPecho gomaHombro gomaCurl gomaTriceps gomaLateral gomaAperturas gomaSentadilla gomaPasos gomaPatada').split(' '));
const CALISTENIA = new Set(('muscleUp muscleUpAnillas dominadas dominadasSup dominadasNeutras dominadasLastradas dominadasPecho dominadasArquero dominadaUni dominadasL dominadasEscap dominadasComando dominadasAsist remoInvertido remoAnillas '
  + 'fondosPecho fondosLastrados fondosRecta fondosAnillas fondosBanco tricepsCorporal frontLeverTuck frontLever backLever skinCat banderaHumana piesBarra limpiaparabrisas piernasColgado rodillasParal rodillasOblicuo colgarse dragonFlag lSit hollow '
  + 'flexiones flexInclinadas flexDiamante flexDeclinadas flexArquero flexUni flexPseudo flexPica flexPino flexPalmada flexAbiertas pinoPared pino cuervo plancheInclinada plancheTuck planche '
  + 'pistol shrimp cosaca nordico nordicoInverso sissy saltoCajon sentadillaAire sentadillaSalto zancadaSalto plancha planchaLateral planchaSpiderman burpee').split(' '));

export const EJERCICIOS = FILAS.map(([id, nombre, cat, alias, lado]) => ({ id, nombre, cat, uni: lado === 'uni', casa: EN_CASA.has(id), calistenia: CALISTENIA.has(id), claves: [nombre].concat(alias || []).map(limpio) }));

const POR_CLAVE = {};
EJERCICIOS.forEach((e) => e.claves.forEach((k) => { if (!POR_CLAVE[k]) POR_CLAVE[k] = e; }));

// Ejercicio del catálogo que corresponde a un nombre escrito a mano. Solo si coincide de verdad:
// es mejor el icono que la imagen de otro ejercicio.
export function ejercicioDe(nombre) {
  const n = limpio(nombre).replace(/ copia$/, '');
  return POR_CLAVE[n] || null;
}

const CON_OTROS = EJERCICIOS.map((e) => ({ e, cat: e.cat, claves: e.claves.concat(OTROS_NOMBRES[e.id] || []), mas: (e.uni ? 'uni unilateral ' : '') + (e.casa ? 'casa ' : '') + (e.calistenia ? 'calistenia parque' : '') }));
const PARECIDOS = crearParecidos(CON_OTROS);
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
  ['francesPoleaCuerda', 'katana'], ['francesPoleaBarra', 'katana'], ['tricepsNucaPolea', 'katana'], ['landmineDos', 'landmineUni'],
  ['dominadas', 'dominadaUni'], ['flexiones', 'flexUni'], ['puente', 'puenteUni'], ['sentadillaAire', 'pistol'],
];
const A_UNO = {}, A_DOS = {};
PAREJAS.forEach(([dos, uno]) => { A_UNO[dos] = uno; if (!A_DOS[uno]) A_DOS[uno] = dos; });
const imagenDe = (id) => IMG_EJERCICIOS[id] || IMG_EJERCICIOS[A_DOS[id]] || null;
// La imagen según cómo lo tengas puesto («Bilateral» o «Unilateral»). Si no has dicho nada, la del ejercicio
function segunLado(id, lado) {
  return imagenDe(idSegunLado(id, lado));
}
export function idSegunLado(id, lado) {
  const otro = lado === 'unilateral' ? A_UNO[id] : lado === 'bilateral' ? A_DOS[id] : null;
  return otro && IMG_EJERCICIOS[otro] ? otro : id;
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

const BUSCAR = crearBuscador(CON_OTROS);
// Todos, o los que encajan con lo que escribes por su nombre, por otro de sus nombres o por su músculo
export const buscarEjercicios = (texto) => BUSCAR(texto) || EJERCICIOS;
// Lo mismo, pero si no hay ninguno propone los que más se parecen: { lista, parecidos }
export function buscarOParecidos(texto) {
  const lista = buscarEjercicios(texto);
  if (lista.length) return { lista, parecidos: false };
  const p = parecidosA(texto, '', 12);
  return { lista: p, parecidos: p.length > 0 };
}
