// Imágenes y catálogo de ejercicios
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { EJERCICIOS, buscarEjercicios, ejercicioDe, imagenEjercicio } from '../src/data/ejercicios.js';
import { IMG_EJERCICIOS, IMG_OBJETOS, IMG_PORTADAS, IMG_RECETAS, imagenLogro, imagenPasillo, imagenSuplemento, imagenesMaterial, portadaDe } from '../src/data/imagenes.js';
import { MUSCULOS_POR_DEFECTO } from '../src/data/catalog.js';
import { mkRecetas } from '../src/data/recetas.js';
import { buildInitialState, migrateState } from '../src/state/migrate.js';
import { logros } from '../src/utils/entreno.js';
import { loadApp } from './loadApp.js';
import { DEMO_V10 } from './datos/estado-v10.js';
import { irA } from './nav.js';

describe('imágenes', () => {
  test('todas las recetas y todos los ejercicios de serie tienen la suya', () => {
    expect(mkRecetas().filter((r) => !IMG_RECETAS[r.id]).map((r) => r.id)).toEqual([]);
    const s = migrateState(buildInitialState());
    const en = new Set(s.days.flatMap((d) => d.ids));
    expect(Array.from(en).filter((id) => !imagenEjercicio(id, s.exercises[id]))).toEqual([]);
  });
  test('no hay archivos sueltos con un id que no exista', () => {
    const ids = EJERCICIOS.map((e) => e.id);
    expect(Object.keys(IMG_EJERCICIOS).filter((k) => !ids.includes(k) && k !== 'movilidad')).toEqual([]);
    const rec = mkRecetas().map((r) => r.id);
    expect(Object.keys(IMG_RECETAS).filter((k) => !rec.includes(k))).toEqual([]);
  });
  test('un ejercicio distinto no enseña la imagen de otro', () => {
    expect(imagenEjercicio('x', { name: 'Press banca con mancuernas' })).not.toBe(IMG_EJERCICIOS.pressMaq);
    expect(imagenEjercicio('gemelo', { name: 'Curl raro' })).toBe(null);
    expect(imagenEjercicio('gemelo', { name: 'Gemelo de pie (pies juntos)' })).toBe(IMG_EJERCICIOS.gemelo);
    expect(imagenEjercicio('custom_1', { name: 'GEMELO DE PIE (copia)' })).toBe(IMG_EJERCICIOS.gemelo);
  });
  test('material, suplementos, pasillos, logros y portadas', () => {
    expect(imagenesMaterial('Banda, mosquetón y cincha')).toEqual([IMG_OBJETOS.cincha, IMG_OBJETOS.mosqueton]);
    expect(imagenesMaterial('Muñequeras y de polea')).toEqual([IMG_OBJETOS.munequeras, IMG_OBJETOS.polea]);
    expect(imagenesMaterial('')).toEqual([]);
    expect(imagenSuplemento('Creatina')).toBe(IMG_OBJETOS.creatina);
    expect(imagenSuplemento('Ashwagandha')).toBe(null);
    expect(imagenPasillo('carne')).toBe(IMG_OBJETOS.carne);
    expect(imagenPasillo('otros')).toBe(null);
    const sin = logros(migrateState(buildInitialState()), new Date()).filter((l) => !imagenLogro(l.id)).map((l) => l.id);
    expect(sin).toEqual(['foto1']);
    expect(portadaDe(['cuadriceps', 'gemelos', 'gluteo'])).toBe(IMG_PORTADAS.pierna);
    expect(portadaDe(null)).toBe(IMG_PORTADAS.descanso);
  });
});

describe('catálogo', () => {
  test('sin ids ni nombres repetidos y con músculos que existen', () => {
    const ids = EJERCICIOS.map((e) => e.id); const claves = EJERCICIOS.flatMap((e) => e.claves);
    expect(new Set(ids).size).toBe(ids.length);
    expect(claves.filter((k, i) => claves.indexOf(k) !== i)).toEqual([]);
    expect(EJERCICIOS.filter((e) => !MUSCULOS_POR_DEFECTO.some((m) => m.id === e.cat))).toEqual([]);
    MUSCULOS_POR_DEFECTO.forEach((m) => expect(buscarEjercicios('', m.id).length, m.id).toBeGreaterThan(0));
  });
  test('busca sin tildes y por trozos', () => {
    expect(buscarEjercicios('bulg', 'pecho').map((e) => e.id)).toEqual(['bulgara']);
    expect(ejercicioDe('Sentadilla Búlgara').id).toBe('bulgara');
  });
});

describe('añadir desde el catálogo', () => {
  const A = loadApp();
  const click = async (el) => { fireEvent.click(el); await act(async () => {}); };
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);
  test('un toque lo añade al día con su músculo y no toca los demás', async () => {
    const v = DEMO_V10();
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(v));
    render(<A.App />); await act(async () => {});
    await irA('Rutina');
    if (!screen.queryByText('Press banca')) await click(screen.getByText('Empuje'));
    await click(screen.getByLabelText('Desbloquear edición'));
    await click(screen.getByText(/Añadir ejercicio a este día/));
    fireEvent.change(screen.getByPlaceholderText('ej. Press militar'), { target: { value: 'cruces' } });
    await click(within(screen.getByTestId('catalogo-ejercicios')).getByText('Cruces en polea alta'));
    act(() => { window.dispatchEvent(new Event('pagehide')); });
    const n = JSON.parse(localStorage.getItem(A.STORAGE_KEY));
    expect(n.days[0].ids.slice(0, 2)).toEqual(v.days[0].ids);
    expect(n.exercises[n.days[0].ids[2]]).toMatchObject({ name: 'Cruces en polea alta', cat: 'pecho', history: [] });
    expect(n.exercises.press.currentSets).toEqual(v.exercises.press.currentSets);
  });
});
