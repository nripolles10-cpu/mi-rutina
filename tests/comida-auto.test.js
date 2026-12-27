// Menú apuntado solo, copia con fotos y cambio de idea después de «Hoy no he ido».
import { describe, expect, test } from 'vitest';
import { buildInitialState, migrateState } from '../src/state/migrate.js';
import { comidasPorRevisar, confirmarComidas, quitarComidas, revisarComidas } from '../src/utils/comidaAuto.js';
import { fotosDeCopia, MAX_FOTOS_COPIA, textoCopia } from '../src/utils/copias.js';
import { leerCopiaJson } from '../src/utils/copiaJson.js';
import { quitarEntreno, revisarEntrenos } from '../src/utils/auto.js';
import { ymd } from '../src/utils/format.js';

const MARTES = new Date(2026, 10, 3, 9, 0);
const LUNES_K = '2026-11-02';
function base() {
  const s = migrateState(buildInitialState());
  const [r1, r2] = s.comida.recetas;
  s.comida.plan = { 0: { comida: [{ id: 'a', recetaId: r1.id, raciones: 1 }], cena: [{ id: 'b', recetaId: r2.id, raciones: 2 }] } };
  s.preferencias.comidaAuto = { activo: true, desde: LUNES_K, dias: {} };
  return s;
}

describe('menú apuntado solo', () => {
  test('al día siguiente pasa al diario, una sola vez, y sale para revisar', () => {
    const s = revisarComidas(base(), MARTES);
    expect(s.comida.diario[LUNES_K].map((e) => [e.momento, e.raciones, e.auto])).toEqual([['comida', 1, true], ['cena', 2, true]]);
    expect(revisarComidas(s, MARTES)).toBe(s);
    expect(comidasPorRevisar(s, MARTES)[0].comidas).toBe(2);
    expect(migrateState(JSON.parse(JSON.stringify(s))).preferencias.comidaAuto).toEqual(s.preferencias.comidaAuto);
  });
  test('el mismo día no apunta nada, ni antes de activarse, ni en vacaciones, ni si está apagado', () => {
    expect(revisarComidas(base(), new Date(2026, 10, 2, 23, 0)).comida.diario).toEqual({});
    [(s) => { s.preferencias.comidaAuto.desde = '2026-11-03'; }, (s) => { s.preferencias.comidaAuto.activo = false; }, (s) => { s.preferencias.auto.pausaHasta = '2026-11-05'; }].forEach((f) => {
      const s = base(); f(s);
      expect(revisarComidas(s, MARTES)).toBe(s);
    });
  });
  test('la comida que ya apuntaste no se toca', () => {
    const b = base(); const mia = { id: 'm', momento: 'comida', nombre: 'Pizza', kcal: 900, p: 1, c: 1, g: 1 };
    b.comida.diario = { [LUNES_K]: [mia] };
    const l = revisarComidas(b, MARTES).comida.diario[LUNES_K];
    expect(l[0]).toBe(mia);
    expect(l.map((e) => e.momento)).toEqual(['comida', 'cena']);
  });
  test('«No lo comí» quita solo lo automático y no vuelve; «Todo bien» lo confirma', () => {
    const s = revisarComidas(base(), MARTES);
    const q = quitarComidas(s, LUNES_K);
    expect(q.comida.diario[LUNES_K]).toBeUndefined();
    expect(revisarComidas(q, MARTES)).toBe(q);
    const c = confirmarComidas(s, MARTES);
    expect(c.comida.diario[LUNES_K].some((e) => 'auto' in e)).toBe(false);
    expect(comidasPorRevisar(c, MARTES)).toEqual([]);
  });
});

describe('copia con fotos', () => {
  const foto = 'data:image/jpeg;base64,AAAA';
  test('la copia lleva todo y se recupera igual', async () => {
    const s = base();
    const r = leerCopiaJson(await textoCopia(s, async () => ({ press: foto })));
    expect(r.ok).toBe(true);
    expect(r.fotos).toEqual({ press: foto });
    expect(r.state).toEqual(migrateState(JSON.parse(JSON.stringify(s))));
    expect('fotosCopia' in r.state).toBe(false);
  });
  test('sin fotos, si fallan o si no caben, los datos se copian igual; una copia antigua se lee', async () => {
    const s = base(), limpio = JSON.stringify(s);
    expect(await textoCopia(s, async () => ({}))).toBe(limpio);
    expect(await textoCopia(s, async () => { throw new Error('x'); })).toBe(limpio);
    expect(await textoCopia(s, async () => ({ a: 'x'.repeat(MAX_FOTOS_COPIA + 1) }))).toBe(limpio);
    // Si con toda su calidad no caben, van reducidas
    const r = JSON.parse(await textoCopia(s, async (tam) => ({ a: tam ? 'pequeña' : 'x'.repeat(MAX_FOTOS_COPIA + 1) })));
    expect(r.fotosCopia).toEqual({ a: 'pequeña' });
    expect(leerCopiaJson(limpio).fotos).toBe(null);
    expect(fotosDeCopia({ fotosCopia: { a: 'http://x', b: foto } })).toEqual({ b: foto });
  });
});

describe('dije que no iba y al final fui', () => {
  const T = new Date(2026, 10, 2, 19, 0), K = ymd(T);
  const tocar = (s, id) => ({ ...s, exercises: { ...s.exercises, [id]: { ...s.exercises[id], marcasHoy: { fecha: K, sets: [0], pesos: [0] } } } });
  test('un retoque no cuenta; con dos ejercicios se detecta otra vez', () => {
    let s = base(); s.days[0].semana = 1;
    const [a, b, c] = s.days[0].ids;
    s = quitarEntreno(revisarEntrenos(tocar(tocar(s, a), b), T).state, K);
    expect(revisarEntrenos(s, T).state).toBe(s); // lo tocado antes de decir que no ya no cuenta
    s = tocar(s, b);
    expect(revisarEntrenos(s, T).state.entrenosHechos[K]).toBeUndefined();
    s = revisarEntrenos(tocar(s, c), T).state;
    expect(s.entrenosHechos[K]).toBe(s.days[0].id);
    expect(s.entrenosNo[K]).toBeUndefined();
  });
});
