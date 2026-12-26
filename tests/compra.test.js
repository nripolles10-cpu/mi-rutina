// Lista de la compra por pasillos y menú de la semana.
import { describe, expect, test } from 'vitest';
import { buildInitialState, migrateState } from '../src/state/migrate.js';
import { compraPorPasillos, leerExtra, normalizarCompra, pasilloDe, rellenarSemana, textoCompra } from '../src/utils/compra.js';

const st = () => migrateState(buildInitialState());
const con = (patch) => { const s = st(); s.comida = { ...s.comida, ...patch }; return s; };

test('cada cosa en su pasillo', () => {
  Object.entries({ 'Pechuga de pollo': 'carne', Merluza: 'pescado', Espinacas: 'verdura', Plátano: 'fruta', 'Yogur griego': 'lacteos', Huevos: 'lacteos', 'Arroz (peso en crudo)': 'despensa', 'Aceite de oliva': 'especias', 'Pan integral': 'pan', 'Leche de coco': 'botes', 'Crema de cacahuete': 'frutos', 'Proteína whey': 'proteina', 'Papel de cocina': 'otros' })
    .forEach(([n, p]) => expect(pasilloDe(n), n).toBe(p));
});
test('todos los ingredientes de tus recetas caen en un pasillo concreto', () => {
  const sin = new Set();
  st().comida.recetas.forEach((r) => r.ingredientes.forEach((i) => { if (pasilloDe(i.n) === 'otros') sin.add(i.n); }));
  expect(Array.from(sin)).toEqual([]);
});
test('tu cambio de pasillo manda', () => { expect(pasilloDe('Huevos', { huevos: 'carne' })).toBe('carne'); });

describe('quiero cocinar', () => {
  const q = (r) => compraPorPasillos(con({ plan: {}, cocinar: r })).grupos.flatMap((g) => g.items).find((x) => x.nombre === 'Pechuga de pollo');
  test('suma los ingredientes según las raciones', () => {
    expect(q([{ recetaId: 'r_arroz_pollo', raciones: 1 }]).cantidad).toBe('150 g');
    expect(q([{ recetaId: 'r_arroz_pollo', raciones: 3 }]).cantidad).toBe('450 g');
  });
  test('se junta con el menú de la semana, que se puede quitar', () => {
    const base = { plan: { 0: { comida: [{ id: 'a', recetaId: 'r_arroz_pollo', raciones: 1 }] } }, cocinar: [{ recetaId: 'r_arroz_pollo', raciones: 1 }] };
    const pollo = (s) => compraPorPasillos(s).grupos.flatMap((g) => g.items).find((x) => x.nombre === 'Pechuga de pollo').cantidad;
    expect(pollo(con(base))).toBe('300 g');
    expect(pollo(con({ ...base, compraPlan: false }))).toBe('150 g');
  });
  test('una receta borrada no rompe la lista', () => { expect(compraPorPasillos(con({ plan: {}, cocinar: [{ recetaId: 'no_existe', raciones: 1 }] })).total).toBe(0); });
});

test('lo que escribes a mano', () => {
  expect(leerExtra('leche 2 L')).toEqual({ n: 'Leche', cant: '2 L' });
  expect(leerExtra('2 kg de tomates')).toEqual({ n: 'Tomates', cant: '2 kg' });
  expect(leerExtra('papel')).toEqual({ n: 'Papel', cant: '' });
});
test('el texto para compartir va por pasillos y sin lo ya comprado', () => {
  const s = con({ plan: {}, cocinar: [], compraExtra: [{ id: '1', n: 'Tomates', cant: '2 kg', hecho: false }, { id: '2', n: 'Café', cant: '', hecho: true }] });
  expect(textoCompra(compraPorPasillos(s).grupos)).toBe('🛒 Lista de la compra\n\nVERDURA\n• Tomates — 2 kg');
});
test('datos raros guardados no rompen', () => {
  expect(normalizarCompra({ compraExtra: [null, { n: 3 }, { n: 'Pan' }], cocinar: 'x', pasillos: [] })).toMatchObject({ compraExtra: [{ n: 'Pan', cant: '', hecho: false }], cocinar: [], compraPlan: true, pasillos: {} });
});

test('rellenar la semana llena los 28 huecos y no toca lo que ya pusiste', () => {
  const mio = [{ id: 'mio', recetaId: 'r_arroz_pollo', raciones: 1.5 }];
  const r = rellenarSemana(con({ plan: { 2: { comida: mio } } }), { kcal: 2400, protG: 170 }, () => 0.5);
  expect(r.puestos).toBe(27);
  expect(r.plan[2].comida).toEqual(mio);
  for (let i = 0; i < 7; i++) ['desayuno', 'comida', 'cena', 'snack'].forEach((m) => expect(r.plan[i][m]).toHaveLength(1));
});
