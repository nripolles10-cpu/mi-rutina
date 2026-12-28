/* Estado de la demo: todo INVENTADO y con fechas alrededor de hoy, para que siempre haya un entreno que toca. */
import { ponerFijo } from '../../src/utils/menu.js';
import { migrateState } from '../../src/state/migrate.js';
import { APP_VERSION } from '../../src/data/catalog.js';
import { mkRecetas } from '../../src/data/recetas.js';
import { addDays, ymd } from '../../src/utils/format.js';

const s = (tipo, weight, reps, nota) => ({ tipo, weight, reps, nota: nota || null });
const EJ = {
  d_press: ['Press en máquina', 'pecho', 'Codos a 45 grados. 6-10 reps.', [s('warm', 40, 12), s('top', 80, 9), s('backoff', 70, 10)], [[75, 10], [77.5, 8], [77.5, 10], [80, 7], [80, 9]]],
  d_inclinado: ['Press inclinado en máquina', 'pecho', 'Banco en el 3. Bajar en 3 segundos.', [s('top', 30, 12), s('backoff', 26, 12)], [[28, 10], [28, 12], [30, 9], [30, 11], [30, 12]]],
  d_laterales: ['Elevaciones laterales', 'hombro', '12-15 reps, sin balanceo.', [s('top', 12.5, 13), s('backoff', 10, 15)], [[10, 15], [12.5, 11], [12.5, 13]]],
  d_triceps: ['Extensión de tríceps en polea', 'triceps', '', [s('top', 35, 12), { tipo: 'drop', drops: [{ weight: 30, reps: 10 }, { weight: 20, reps: 12 }] }], [[30, 12], [32.5, 11], [35, 10], [35, 12]]],
  // El mismo ejercicio otra vez en ese día, en rest-pause
  d_laterales2: ['Elevaciones laterales', 'hombro', 'Para acabar, casi sin descanso.', [{ tipo: 'rp', weight: 7.5, tandas: [15, 6, 5] }], [[7.5, 15], [7.5, 15]]],
  // Con un nombre que la app no reconoce, para probar «Poner foto»
  d_raro: ['Press especial de mi gimnasio', 'pecho', '', [s('top', 45, 12), s('backoff', 40, 12)], [[40, 12], [45, 12]]],
  d_sentadilla: ['Belt squat', 'cuadriceps', 'Asiento en el 4. No subir hasta controlar la bajada.', [s('warm', 60, 10), s('top', 120, 8), s('backoff', 100, 10)], [[110, 8], [115, 7], [120, 6], [120, 8]]],
  d_femoral: ['Femoral sentado', 'isquios', 'Rodillo en el 2.', [s('top', 59, 12), s('backoff', 52, 12)], [[52, 10], [52, 12], [59, 9], [59, 12]]],
  d_bulgara: ['Prensa de placas', 'cuadriceps', 'Pies a media altura.', [s('top', 22, 10), s('backoff', 18, 12)], [[20, 10], [22, 8], [22, 10]], { lado: 'unilateral' }],
  d_gemelo: ['Gemelo de pie', 'gemelos', 'Pausa arriba de 1 segundo.', [s('top', 90, 14), s('backoff', 80, 15)], [[80, 14], [85, 13], [90, 14]]],
  d_jalon: ['Jalón al pecho', 'espalda', '', [s('aprox', 50, 8), s('top', 73, 10), s('backoff', 66, 11)], [[66, 10], [66, 12], [73, 8], [73, 10]]],
  d_remo: ['Remo T en máquina', 'espalda', 'Pecho pegado. Agarre neutro.', [s('top', 65, 12), s('backoff', 55, 12)], [[65, 11], [65, 12], [65, 11], [65, 12]]],
  d_curl: ['Curl predicador', 'biceps', '', [s('top', 14, 10), { tipo: 'rp', weight: 12, tandas: [10, 4, 3] }], [[12, 12], [14, 8], [14, 10]]],
  d_face: ['Aperturas hacia atrás', 'hombro', '', [s('top', 25, 15)], [[27.5, 14], [27.5, 13], [25, 16], [25, 15]]],
  d_muerto: ['Peso muerto belt', 'isquios', 'Cinturón a partir de 100 kg.', [s('warm', 60, 8), s('top', 110, 8), s('backoff', 95, 10)], [[100, 9], [105, 8], [110, 7], [110, 8]]],
  d_hip: ['Hip thrust', 'gluteo', '', [s('top', 140, 10), s('backoff', 120, 12)], [[130, 10], [135, 10], [140, 8], [140, 10]]],
  d_abs: ['Crunch en máquina', 'core', '', [s('top', 45, 15), s('backoff', 40, 15)], [[40, 15], [45, 12], [45, 15]]],
};
const DIAS = [
  ['demo_a', 'Pecho, hombro y tríceps', 'Muñequeras', ['d_press', 'd_inclinado', 'd_raro', 'd_laterales', 'd_triceps', 'd_laterales2'], 0],
  ['demo_b', 'Pierna, cuádriceps', 'Cinturón y rodilleras', ['d_sentadilla', 'd_bulgara', 'd_femoral', 'd_gemelo'], 2],
  ['demo_c', 'Espalda y bíceps', 'Straps', ['d_jalon', 'd_remo', 'd_curl', 'd_face'], 4],
  ['demo_d', 'Pierna, femoral y glúteo', 'Cinturón', ['d_muerto', 'd_hip', 'd_abs'], 5],
];
// El segundo gimnasio, con otros días, otros ejercicios y otros pesos (también cuando el ejercicio es el mismo)
const GIMNASIOS = [{ id: 'g_centro', nombre: 'Gimnasio Centro' }, { id: 'g_norte', nombre: 'Gimnasio Norte' }];
const EJ_NORTE = {
  n_banca: ['Press banca con mancuernas', 'pecho', 'Banco plano.', [s('warm', 16, 12), s('top', 30, 9), s('backoff', 26, 11)], [[28, 10], [30, 9]]],
  n_cruces: ['Cruces en polea alta', 'pecho', '', [s('top', 18, 12), s('backoff', 15, 14)], [[16, 13], [18, 12]]],
  n_laterales: ['Elevaciones laterales', 'hombro', 'Aquí las mancuernas van de 2 en 2.', [s('top', 12, 13), s('backoff', 10, 14)], [[12, 11], [12, 13]]],
  n_jalon: ['Jalón al pecho', 'espalda', 'Esta polea pesa menos que la del otro.', [s('top', 82, 10), s('backoff', 73, 11)], [[77, 11], [82, 10]]],
  n_remo: ['Remo en máquina', 'espalda', 'Asiento en el 5.', [s('top', 70, 10), s('backoff', 60, 12)], [[65, 11], [70, 10]]],
  n_curl: ['Curl martillo', 'biceps', '', [s('top', 16, 10), s('backoff', 14, 12)], [[14, 12], [16, 10]]],
  n_prensa: ['Prensa inclinada', 'cuadriceps', 'Pies juntos y bajos.', [s('warm', 100, 12), s('top', 200, 10), s('backoff', 180, 12)], []],
  n_tumbado: ['Femoral tumbado', 'isquios', '', [s('top', 45, 11), s('backoff', 40, 12)], []],
  n_dragon: ['Dragon flag', 'core', 'Bajar en 4 segundos.', [s('top', null, 8), s('backoff', null, 6)], []],
};
const DIAS_NORTE = [
  ['demo_n1', 'Torso', 'Muñequeras', ['n_banca', 'n_cruces', 'n_laterales'], 0, 1],
  ['demo_n2', 'Espalda y bíceps', 'Straps', ['n_jalon', 'n_remo', 'n_curl'], 3, 3],
  ['demo_n3', 'Pierna completa y abdomen', '', ['n_prensa', 'n_tumbado', 'n_dragon'], null, null],
];

const SUPLEMENTOS = [
  ['sup_creatina', 'Creatina', '5 g', 'Todos los días, a cualquier hora.'],
  ['sup_omega', 'Omega 3', '2 cápsulas', 'Con la comida.'],
  ['sup_whey', 'Proteína whey', '30 g (1 cacito)', 'Después de entrenar o cuando falte proteína.'],
  ['sup_magnesio', 'Magnesio', '300 mg', 'Antes de dormir.'],
  ['sup_cafe', 'Preentreno', '1 cacito', 'Media hora antes. No por la tarde.', 'entreno'],
].map(([id, nombre, dosis, nota, cuando]) => ({ id, nombre, nota, ...(cuando ? { cuando } : {}), filas: [{ id: id + '_a', label: 'Dosis', value: dosis, destacado: true }] }));

export function estadoDemo(ahora) {
  const hoy = ahora || new Date();
  const sem = (d) => ((addDays(hoy, d).getDay() + 6) % 7) + 1;
  const exercises = {}, entrenosHechos = {}, entrenosAuto = {};
  const fecha = (off) => { const d = addDays(hoy, off); d.setHours(19, 10, 0, 0); return d; };
  const days = DIAS.map(([id, label, equipo, ids, off]) => ({ id, label, equipo, nota: '', ids, semana: sem(off), semanaDesde: ymd(addDays(hoy, -30)), gym: 'g_centro' }));
  DIAS.forEach(([dayId, , , ids, off]) => {
    for (let w = 1; w <= 5; w++) entrenosHechos[ymd(fecha(off - 7 * w))] = dayId;
    ids.forEach((id) => {
      const [name, cat, comentario, currentSets, prog, extra] = EJ[id];
      const history = prog.map(([kg, reps], i) => {
        const dif = kg - prog[prog.length - 1][0];
        const sets = currentSets.map((x) => (x.tipo === 'drop' || x.tipo === 'rp' ? x : x.tipo === 'top' ? { ...x, weight: kg, reps } : { ...x, weight: Math.max(5, x.weight + dif) }));
        return { date: fecha(off - 7 * (prog.length - i)).toISOString(), sets };
      });
      exercises[id] = { name, cat, comentario, currentSets, history, ...(extra || {}) };
    });
  });
  DIAS_NORTE.forEach(([id, label, equipo, ids, off, hechoEn]) => {
    days.push({ id, label, equipo, nota: '', ids, semana: off === null ? null : sem(off), semanaDesde: off === null ? null : ymd(addDays(hoy, -14)), gym: 'g_norte' });
    if (hechoEn !== null) [1, 2].forEach((w) => { entrenosHechos[ymd(fecha(hechoEn - 7 * w))] = id; });
    ids.forEach((x) => {
      const [name, cat, comentario, currentSets, prog] = EJ_NORTE[x];
      const history = prog.map(([kg, reps], i) => ({ date: fecha(hechoEn - 7 * (prog.length - i)).toISOString(), sets: currentSets.map((y) => (y.tipo === 'top' ? { ...y, weight: kg, reps } : y)) }));
      exercises[x] = { name, cat, comentario, currentSets, history, gym: 'g_norte' };
    });
  });
  Object.entries({ d_press: 90, d_inclinado: 32, d_laterales: 15, d_sentadilla: 150, d_femoral: 75, d_jalon: 76, d_remo: 67.5, d_curl: 20, d_hip: 145, d_muerto: 130 }).forEach(([id, kg]) => { exercises[id].objetivo = { text: kg + ' kg', value: kg }; });
  exercises.d_muerto.marcaAntigua = { text: '130 kg', value: 130 };
  // Último entreno, apuntado solo por la app
  const ult = Object.keys(entrenosHechos).sort().slice(-1)[0];
  entrenosAuto[ult] = 'solo';
  const recetas = mkRecetas();
  const de = (tipo, n) => recetas.filter((r) => r.tipo === tipo)[n].id;
  // Semana completa, con el mismo desayuno fijo de lunes a viernes, y otra guardada
  const semana = (salto) => { const p = {}; for (let d = 0; d < 7; d++) { p[d] = {}; ['desayuno', 'comida', 'cena', 'snack'].forEach((m) => { p[d][m] = [{ id: 'p' + salto + d + m, recetaId: de(m, d + salto), raciones: 1 }]; }); } return p; };
  const plan = ponerFijo(semana(0), 'desayuno', de('desayuno', 0), 1, [0, 1, 2, 3, 4]);
  const semanas = [{ id: 'sem_demo', nombre: 'Semana de mucho entreno', fecha: ymd(addDays(hoy, -14)), plan: semana(7), auto: false }];
  const peso = [81.9, 81.6, 81.7, 81.2, 80.9, 81, 80.6, 80.4].map((kg, i) => ({ date: fecha(-7 * (7 - i)).toISOString(), kg }));
  const tomas = {};
  for (let i = 1; i <= 9; i++) tomas[ymd(addDays(hoy, -i))] = SUPLEMENTOS.map((x) => x.id);
  tomas[ymd(hoy)] = ['sup_creatina', 'sup_omega'];
  return migrateState({
    version: APP_VERSION, gimnasios: GIMNASIOS, days, exercises, entrenosHechos, entrenosAuto, entrenosNo: {},
    cardio: [{ id: 'cinta', name: 'Cinta inclinada', modo: 'veces', veces: 3, dias: [], detalle: '20 min, inclinación 12', hechos: [ymd(addDays(hoy, -1))] }],
    formulario: { nombre: 'Álex', edad: 27, sexo: 'M', alturaCm: 178, pesoInicialKg: 82, actividad: 'moderado' },
    medidas: { historial: [84.5, 84, 83.4, 82.8].map((v, i) => ({ id: 'cin' + i, tipo: 'cintura', valor: v, date: fecha(-21 * (3 - i)).toISOString() })) },
    peso: { historial: peso, objetivoKg: 78, direccion: 'bajar' },
    diana: { estados: { pecho: 'fuerte', espalda: 'intermedio', isquios: 'debil', hombro: 'debil' }, titulos: {} },
    extras: { movilidad: { titulo: 'Movilidad de cadera y hombro', url: 'https://www.youtube.com/', modo: 'veces', veces: 3, dias: [], hechos: [ymd(addDays(hoy, -1))] }, suplementos: SUPLEMENTOS, supTomados: tomas },
    comida: { recetas, favoritos: [de('comida', 1), de('cena', 2)], plan, semanas, diario: {}, compra: {}, agua: { unidad: 'litros', objetivo: 3, dias: { [ymd(hoy)]: 1 } },
      cocinar: [{ recetaId: de('cena', 4), raciones: 2 }], compraExtra: [{ id: 'x1', n: 'Papel de cocina', cant: '', hecho: false }, { id: 'x2', n: 'Café', cant: '', hecho: true }] },
    preferencias: { objetivoDiasSemana: 4, auto: { hora: '23:59' }, avisoCopiaHasta: addDays(hoy, 30).toISOString() },
    meta: { activeTab: 'hoy', activeDay: 'demo_a' },
  });
}
