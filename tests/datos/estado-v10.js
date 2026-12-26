// Datos inventados tal como los guardaba la versión 10, con todos los apartados rellenos.
import { mkRecetas } from '../../src/data/recetas.js';
import { MUSCULOS_POR_DEFECTO } from '../../src/data/catalog.js';
import { normalizarZonas } from '../../src/utils/medidasZonas.js';

const s = (tipo, weight, reps, nota) => ({ tipo, reps, weight, nota: nota || null });
const ex = (x) => ({ altName: null, objetivo: null, marcaAntigua: null, comentario: '', ...x });
export function DEMO_V10() {
  return JSON.parse(JSON.stringify({
    version: 10,
    exercises: {
      press: ex({ name: 'Press banca', cat: 'pecho', comentario: 'Codos a 45º.\n6-10 reps. Pausa abajo 🔥', objetivo: { text: '100 kg', value: 100, sugerido: false }, marcaAntigua: { text: '110 kg', value: 110 },
        currentSets: [s('top', 80, 8, 'última con ayuda'), s('backoff', 70, 10)], history: [{ date: '2026-10-05T18:00:00.000Z', sets: [s('top', 77.5, 8), s('backoff', 67.5, 10)] }, { date: '2026-10-12T18:00:00.000Z', sets: [s('top', 80, 8, 'última con ayuda'), s('backoff', 70, 10)] }] }),
      aperturas: ex({ name: 'Aperturas', cat: 'pecho', lado: 'unilateral', ladoInicio: 'derecho', descansoLados: 25, currentSets: [s('top', 20, 12)], history: [{ date: '2026-10-12T18:00:00.000Z', sets: [s('top', 20, 12)] }] }),
      remo: ex({ name: 'Remo', cat: 'espalda', comentario: 'Asiento 3', currentSets: [s('aprox', 40, 8), { tipo: 'drop', nota: null, drops: [{ reps: 10, weight: 60 }, { reps: 8, weight: 40 }], reps: 10, weight: 60 }, { tipo: 'rp', nota: null, tandas: [10, 4, 3], reps: 10, weight: 50 }], history: [] }),
      jalon: ex({ name: 'Jalón', cat: 'espalda', currentSets: [s('top', 73, 9)], history: [{ date: '2026-10-07T18:00:00.000Z', sets: [s('top', 73, 9)], seed: true }] }),
    },
    days: [
      { id: 'd1', label: 'Empuje', equipo: 'Muñequeras', nota: 'Calentar bien el hombro', ids: ['press', 'aperturas'], semana: 1 },
      { id: 'd2', label: 'Tirón', equipo: '', nota: '', ids: ['remo', 'jalon'], alternos: [{ a: 'remo', b: 'jalon', activo: 'jalon' }], semana: null },
    ],
    diana: { estados: { biceps: 'debil' }, titulos: { biceps: 'Pico' } },
    musculos: MUSCULOS_POR_DEFECTO.map((m) => ({ ...m })),
    cardio: [{ id: 'cinta', name: 'Cinta', frecuencia: '', detalle: '20 min', modo: 'veces', veces: 3, dias: [], hechos: ['2026-10-06'] }],
    formulario: { nombre: 'Prueba', edad: 30, sexo: 'M', alturaCm: 178, pesoInicialKg: 82, actividad: 'moderado', grasaPct: null, objetivoPesoKg: 78, objetivoPasosDiarios: 9000 },
    peso: { historial: [{ id: 'p1', date: '2026-10-01T08:00:00.000Z', kg: 82 }, { id: 'p2', date: '2026-10-10T08:00:00.000Z', kg: 81.2 }], objetivoKg: 78, direccion: 'bajar', objetivoAlcanzado: false },
    extras: { movilidad: { titulo: 'Mi movilidad', url: 'https://example.com/v', modo: 'veces', dias: [], veces: 2, hechos: ['2026-10-08'] }, suplementos: [{ id: 'creatina', nombre: 'Creatina', nota: 'Con agua', filas: [{ id: 'a', label: 'Dosis', value: '5 g', destacado: true }] }] },
    nutricion: { objetivo: 'definicion', ritmo: 'normal', pesoActual: 81.2, pesoObjetivo: null, edad: 30, alturaCm: 178, sexo: null, actividad: 'moderado', grasaPct: null, tdeeReal: null },
    comida: {
      recetas: mkRecetas().map((r) => ({ ...r, propia: false, editada: false })).concat([{ id: 'r_mia', nombre: 'Mi receta', tipo: 'cena', objetivos: ['volumen'], p: 30, c: 40, g: 10, ingredientes: [{ n: 'Pasta', q: 80, u: 'g' }], pasos: ['Cocer.', 'Servir.'], propia: true, editada: false }]),
      favoritos: ['r_mia'],
      plan: { 0: { desayuno: [], comida: [{ id: 'a', recetaId: 'r_mia', raciones: 1.5 }], cena: [], snack: [] } },
      diario: { '2026-10-12': [{ id: 'e1', momento: 'cena', nombre: 'Mi receta', recetaId: 'r_mia', raciones: 1, por: { kcal: 370, p: 30, c: 40, g: 10 }, kcal: 370, p: 30, c: 40, g: 10 }] },
      compra: { 'pasta|g': true },
      agua: { objetivo: 3, dias: { '2026-10-12': 2.5 }, unidad: 'litros' },
    },
    preferencias: { tema: 'cian', letra: 'grande', descanso: 120, descansoAproximacion: 60, descansoCalentamiento: 45, descansoLados: 20, objetivoDiasSemana: 4, pantallaEncendida: true, descarga: { activa: true, cadaSemanas: 6, inicio: '2026-09-07' }, recordatorios: { activos: true, dias: [1, 3], hora: '18:30', ids: [7001] } },
    registro: { '2026-10-12': { pasos: 8000, sueno: 4, energia: 3 } },
    medidas: { historial: [{ id: 'm1', tipo: 'cintura', valor: 84, date: '2026-10-01T08:00:00.000Z' }], zonas: normalizarZonas(null, []) },
    fotosProgreso: [],
    entrenosHechos: { '2026-10-05': 'd1', '2026-10-07': 'd2', '2026-10-12': 'd1' },
    meta: { activeTab: 'rutina', activeDay: 'd1', editMode: false, progresoSec: 'analisis', entrenoSec: 'rutina', comidaSec: 'hoy', musculosVersion: 2 },
  }));
}
