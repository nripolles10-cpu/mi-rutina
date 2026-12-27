// Actualizar por encima: con los datos de la versión anterior (10), nada de lo que habías puesto cambia.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import React from 'react';
import { act, cleanup, render, screen, fireEvent, within } from '@testing-library/react';
import { loadApp } from './loadApp.js';
import { DEMO_V10 } from './datos/estado-v10.js';
import { irA } from './nav.js';

const A = loadApp();
const tick = () => act(async () => {});
const click = async (el) => { fireEvent.click(el); await tick(); };
const guardado = () => {
  act(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); });
  return JSON.parse(localStorage.getItem(A.STORAGE_KEY));
};
// Siempre a mediodía: que el resultado no dependa de la hora a la que se pasan las pruebas
beforeEach(() => { localStorage.clear(); vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 10, 3, 12, 0) }); });
afterEach(() => { cleanup(); vi.useRealTimers(); });

const igual = (n, v) => {
  Object.keys(v.exercises).forEach((id) => Object.keys(v.exercises[id]).forEach((k) => expect(n.exercises[id][k], id + '.' + k).toEqual(v.exercises[id][k])));
  v.days.forEach((d, i) => Object.keys(d).forEach((k) => expect(n.days[i][k], d.id + '.' + k).toEqual(d[k])));
  expect(n.days).toHaveLength(v.days.length);
  v.comida.recetas.forEach((r) => expect(n.comida.recetas.find((x) => x.id === r.id), r.id).toEqual(r));
  ['plan', 'diario', 'compra', 'favoritos', 'agua'].forEach((k) => expect(n.comida[k], k).toEqual(v.comida[k]));
  ['cardio', 'extras', 'diana', 'peso', 'medidas', 'registro', 'formulario', 'nutricion', 'entrenosHechos', 'fotosProgreso', 'musculos'].forEach((k) => expect(n[k], k).toEqual(v[k]));
  Object.keys(v.preferencias).forEach((k) => expect(n.preferencias[k], 'preferencias.' + k).toEqual(v.preferencias[k]));
};

describe('de la versión 10 a la 11', () => {
  test('rutina, pesos, notas, comentarios, historial, recetas, diario y ajustes quedan idénticos', () => {
    const v = DEMO_V10();
    const n = A.migrateState(JSON.parse(JSON.stringify(v)));
    expect(n.version).toBe(11);
    igual(n, v);
  });
  test('la segunda vez que se abre tampoco cambia', () => {
    const n = A.migrateState(DEMO_V10());
    expect(A.migrateState(JSON.parse(JSON.stringify(n)))).toEqual(n);
  });
  test('abrir la app, pasear por todas las pantallas y cerrar no toca los datos, y queda copia de rescate', async () => {
    const v = DEMO_V10();
    const crudo = JSON.stringify(v);
    localStorage.setItem(A.STORAGE_KEY, crudo);
    render(<A.App />); await tick();
    expect(screen.getByTestId('hoy')).toBeTruthy();
    for (const p of ['Rutina', 'Cardio', 'Movilidad', 'Comida', 'Progreso', 'Diana', 'Suplementos', '1RM', 'Discos', 'Glosario', 'Hoy']) { await irA(p); expect(document.body.textContent).not.toMatch(/undefined|NaN|\[object/); }
    igual(guardado(), v);
    expect(Object.keys(localStorage).some((k) => localStorage.getItem(k) === crudo && k !== A.STORAGE_KEY)).toBe(true);
  });
  test('el primer día no apunta entrenos de días pasados', async () => {
    const v = DEMO_V10();
    v.days.forEach((d, i) => { d.semana = i + 1; });
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(v));
    render(<A.App />); await tick();
    const n = guardado(); const hoy = A.ymd(new Date());
    expect(Object.keys(n.entrenosHechos).filter((k) => k !== hoy)).toEqual(Object.keys(v.entrenosHechos));
  });
});

describe('compartir y copia', () => {
  test('la copia completa lleva y devuelve los datos nuevos', () => {
    const s = A.migrateState(DEMO_V10());
    s.comida.cocinar = [{ recetaId: s.comida.recetas[0].id, raciones: 2 }];
    s.comida.compraExtra = [{ id: 'x', n: 'Pan', cant: '', hecho: false }];
    s.entrenosNo = { '2026-10-10': true }; s.entrenosAuto = { '2026-10-12': 'cerrado' };
    s.exercises.press.prog = { min: 5, max: 8, inc: 2.5 };
    const vuelta = A.migrateState(JSON.parse(JSON.stringify(s)));
    ['cocinar', 'compraExtra'].forEach((k) => expect(vuelta.comida[k]).toEqual(s.comida[k]));
    expect(vuelta.entrenosNo).toEqual(s.entrenosNo);
    expect(vuelta.entrenosAuto).toEqual(s.entrenosAuto);
    expect(vuelta.exercises.press.prog).toEqual({ min: 5, max: 8, inc: 2.5 });
  });
});

describe('pantalla Hoy', () => {
  async function montar(f) {
    const s = A.migrateState(DEMO_V10());
    s.days[0].semana = ((new Date().getDay() + 6) % 7) + 1;
    s.preferencias.auto = { ...s.preferencias.auto, hora: '23:59' };
    if (f) f(s);
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(s));
    render(<A.App />); await tick();
    return s;
  }
  test('dice qué toca; «Hoy no he ido» lo quita y se puede deshacer', async () => {
    await montar();
    expect(screen.getByTestId('hero-entreno').textContent).toMatch(/Hoy toca.*Empuje/);
    await click(screen.getByTestId('no-fui'));
    expect(screen.getByTestId('hero-entreno').textContent).toContain('Hoy no has ido');
    expect(guardado().entrenosNo[A.ymd(new Date())]).toBe(true);
    await click(screen.getByRole('button', { name: '↩ Deshacer' }));
    expect(screen.getByTestId('hero-entreno').textContent).toContain('Hoy toca');
  });
  test('cambiar un peso con + guarda el entreno sin pulsar guardar', async () => {
    const s = await montar();
    await click(within(screen.getByTestId('hero-entreno')).getByRole('button', { name: 'Ver ejercicios' }));
    await click(screen.getByText('Press banca'));
    await click(screen.getByRole('button', { name: 'Subir peso de la serie 1' }));
    const n = guardado(); const hoy = A.ymd(new Date());
    expect(n.exercises.press.currentSets[0].weight).toBe(82.5);
    expect(n.entrenosHechos[hoy]).toBe(s.days[0].id);
    expect(n.exercises.press.history.slice(-1)[0].sets[0].weight).toBe(82.5);
    expect(n.exercises.press.comentario).toBe(s.exercises.press.comentario);
  });
  test('«Poner todos» aplica las subidas y se deshace', async () => {
    const s = await montar();
    const t = screen.getByTestId('toca-subir');
    expect(t.textContent).toContain('Aperturas');
    await click(within(t).getAllByRole('button', { name: /^Poner/ }).slice(-1)[0]);
    expect(guardado().exercises.aperturas.currentSets[0].weight).toBeGreaterThan(20);
    await click(screen.getByRole('button', { name: '↩ Deshacer' }));
    expect(guardado().exercises.aperturas.currentSets).toEqual(s.exercises.aperturas.currentSets);
  });
});
