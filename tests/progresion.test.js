// Recomendaciones de peso: dependen del ejercicio, de las notas y de lo que hayas hecho.
import { describe, expect, test } from 'vitest';
import { aplicarSugerencia, leerNotas, rangoDe, saltoDe, sugerenciaProgresion } from '../src/utils/progresion.js';

const reg = (weight, reps, extra) => ({ date: '2026-11-02T18:00:00.000Z', sets: [{ tipo: 'top', weight, reps }], ...extra });
const ej = (weight, reps, x) => ({ name: 'Curl', cat: 'biceps', comentario: '', currentSets: [{ tipo: 'top', weight, reps }], history: [reg(weight, reps)], ...x });

describe('leer las notas', () => {
  test.each([
    ['8-12 reps, codos quietos', 8, 12], ['De 6 a 8 repes', 6, 8], ['rango 10/15', 10, 15], ['hasta 12', 8, 12], ['12 repes', 10, 12],
    ['Asiento en el 4, inclinación 12', null, null], ['Bajar en 3-4 segundos', null, null], ['Subir 2-5 kg cuando pueda', null, null],
  ])('%s', (t, min, max) => { const n = leerNotas(t); expect([n.min, n.max]).toEqual([min, max]); });
  test('no subir, molestias y técnica', () => {
    expect(leerNotas('No subir hasta controlar la bajada').noSubir).toBe(true);
    expect(leerNotas('Me duele el hombro').molestias).toBe(true);
    expect(leerNotas('Sin dolor').molestias).toBe(false);
    expect(leerNotas('Técnica antes que peso').estricto).toBe(true);
  });
});

describe('cuándo subir', () => {
  test('al llegar a 12 en un accesorio, sube; con 11, todavía no', () => {
    expect(sugerenciaProgresion(ej(14, 12)).tipo).toBe('subir');
    expect(sugerenciaProgresion(ej(14, 11)).tipo).toBe('mantener');
  });
  test('en un básico pesado el tope es 10; en gemelo, 15', () => {
    expect(rangoDe({ name: 'Press banca', cat: 'pecho' }).max).toBe(10);
    expect(rangoDe({ name: 'Gemelo de pie', cat: 'gemelos' }).max).toBe(15);
    expect(rangoDe({ name: 'Sentadilla sin peso', cat: 'cuadriceps' }).max).toBe(12); // no es una sentadilla pesada
  });
  test('mandan tus notas, y por encima el rango que fijes tú', () => {
    expect(sugerenciaProgresion(ej(14, 12, { comentario: '12-15 reps' })).tipo).toBe('mantener');
    expect(sugerenciaProgresion(ej(14, 12, { comentario: '12-15 reps', prog: { min: 6, max: 10, inc: 3 } })).peso).toBe(17);
  });
  test('si pusiste «no subir», no propone peso', () => {
    expect(sugerenciaProgresion(ej(14, 14, { comentario: 'No subir de momento' })).peso).toBe(null);
  });
  test('sin registros no inventa nada', () => {
    expect(sugerenciaProgresion(ej(14, 12, { history: [] })).tipo).toBe('sin-datos');
  });
  test('en una máquina de placas sube a la placa siguiente', () => {
    const x = ej(73, 12, { history: [reg(59, 12), reg(66, 12), reg(73, 12)] });
    expect(saltoDe(x, 73)).toBe(7);
    expect(sugerenciaProgresion(x).peso).toBe(80);
  });
  test('un registro apuntado solo tras subir el peso no vuelve a pedir subir', () => {
    const x = ej(32, 12, { history: [reg(30, 12), reg(32, 12, { auto: true, conf: [] })] });
    expect(sugerenciaProgresion(x).tipo).toBe('subido');
  });
});

test('aplicar cambia el peso y no toca el tipo, las notas ni el número de series', () => {
  const x = ej(30, 12, { currentSets: [{ tipo: 'warm', weight: 12, reps: 12, nota: 'suave' }, { tipo: 'top', weight: 30, reps: 12, nota: 'mi nota' }, { tipo: 'backoff', weight: 26, reps: 12, nota: null }] });
  x.history = [{ date: '2026-11-02T18:00:00.000Z', sets: JSON.parse(JSON.stringify(x.currentSets)) }];
  const antes = JSON.stringify(x);
  const n = aplicarSugerencia(x, sugerenciaProgresion(x));
  expect(n.map((s) => [s.tipo, s.nota])).toEqual(x.currentSets.map((s) => [s.tipo, s.nota]));
  expect(n[1].weight).toBeGreaterThan(30);
  expect(JSON.stringify(x)).toBe(antes);
});
