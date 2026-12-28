// El mismo ejercicio las veces que quieras, en el mismo día o en otros: cada vez con sus series, su peso y su historial
import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import { loadApp } from './loadApp.js';
import { irA } from './nav.js';
import { DEMO_V10 } from './datos/estado-v10.js';
import { migrateState } from '../src/state/migrate.js';
import { ejercicioDe } from '../src/data/ejercicios.js';
import { anadirEjercicio, cambiarEjercicio } from '../src/utils/elegir.js';
import { cerrarDia, registroDe } from '../src/utils/auto.js';
import { duplicarEjercicio, sesionesDe } from '../src/utils/entreno.js';
import { buildCsv } from '../src/utils/exportar.js';
import { parseCsv, rowsToRutina } from '../src/utils/importar.js';
import { applyImport, buildShareObject, decodeShare, encodeShare } from '../src/utils/share.js';
import { nombreDe, vezDe } from '../src/utils/nombres.js';
import { normalizeSet, weeklySets } from '../src/utils/training.js';
import { clone, ymd } from '../src/utils/format.js';

const vez = (n) => 'Press banca (' + n + '.ª\u00A0vez)';
const HOY = new Date(), HOYK = ymd(HOY);
const press = () => ejercicioDe('Press banca');
const st = () => migrateState(DEMO_V10());
// Press banca normal y, al final del día, otra vez en rest-pause
function repetido() {
  const r = anadirEjercicio(st(), 'd1', { ...press(), nombre: 'Press banca' });
  const s = clone(r.state);
  s.exercises[r.id].currentSets = [normalizeSet({ tipo: 'rp', weight: 50, tandas: [8, 4, 3] }, 0)];
  return { s: migrateState(s), id: r.id };
}

describe('los datos', () => {
  test('añadirlo otra vez al mismo día: uno aparte, y el de antes no se toca', () => {
    const { s, id } = repetido();
    const antes = st();
    expect(id).not.toBe('press'); expect(s.days[0].ids).toEqual([...antes.days[0].ids, id]);
    expect(s.exercises.press).toEqual(antes.exercises.press);
    expect(s.exercises[id]).toMatchObject({ name: 'Press banca', history: [] });
    expect([vezDe(s, 'press'), vezDe(s, id)]).toEqual([{ n: 1, de: 2 }, { n: 2, de: 2 }]);
    expect([nombreDe(s, 'press'), nombreDe(s, id)]).toEqual(['Press banca', vez(2)]);
    const otra = anadirEjercicio(s, 'd1', { ...press(), nombre: 'Press banca' });
    expect(nombreDe(otra.state, otra.id)).toBe(vez(3));
    // En otro día también, y allí es el primero
    const d2 = anadirEjercicio(s, 'd2', { ...press(), nombre: 'Press banca' });
    expect(nombreDe(d2.state, d2.id)).toBe('Press banca');
    expect(weeklySets(s).pecho).toBeGreaterThan(weeklySets(antes).pecho); // cuenta para las series de la semana
  });
  test('cada uno guarda su registro el mismo día y salen los dos en el calendario', () => {
    const { s, id } = repetido();
    const f = cerrarDia(s, HOYK, 'd1', HOY, 'cerrado');
    expect(registroDe(f.exercises.press, HOYK).sets).toEqual(s.exercises.press.currentSets);
    expect(registroDe(f.exercises[id], HOYK).sets).toEqual(s.exercises[id].currentSets);
    const ses = sesionesDe(f).find((x) => x.fecha === HOYK);
    expect(ses.ejercicios.map((e) => e.nombre)).toEqual(expect.arrayContaining(['Press banca', vez(2)]));
  });
  test('«Repetirlo en este día» copia sus series, pero no el historial ni lo marcado hoy', () => {
    const s = st(); s.exercises.press.marcasHoy = { fecha: HOYK, sets: [0], pesos: [0] };
    const r = duplicarEjercicio(s, 'd1', 'press');
    const c = r.state.exercises[r.id];
    expect(c.currentSets).toEqual(s.exercises.press.currentSets); expect(c.history).toEqual([]);
    expect(c).not.toHaveProperty('marcasHoy'); expect(nombreDe(r.state, r.id)).toBe(vez(2));
  });
  test('cambiar otro ejercicio por uno que ya está en el día', () => {
    const s = st(); const otro = s.days[0].ids.find((x) => x !== 'press');
    const r = cambiarEjercicio(s, 'd1', otro, { ...press(), nombre: 'Press banca' });
    expect(r.state.days[0].ids).toEqual(s.days[0].ids.map((x) => (x === otro ? r.id : x))); expect(r.id).not.toBe('press');
  });
  test('la copia, el código y el CSV conservan los dos en su orden', () => {
    const { s, id } = repetido();
    const o = decodeShare(encodeShare(buildShareObject(s, { todo: true, historial: true }))); const obj = o.obj || o;
    expect(applyImport(st(), obj, 'todo').days[0].ids).toEqual(s.days[0].ids);
    const r = rowsToRutina(parseCsv(buildCsv(s)), s);
    expect(r.ok).toBe(true);
    const v = applyImport(s, r.obj, 'rutina');
    expect(v.days[0].ids).toEqual(s.days[0].ids);
    expect(v.exercises.press.currentSets.length).toBe(s.exercises.press.currentSets.length);
    expect(v.exercises[id].currentSets[0]).toMatchObject({ tipo: 'rp', tandas: [8, 4, 3] });
    // Iguales hasta en las series: siguen siendo dos
    const g = duplicarEjercicio(st(), 'd1', 'press');
    const w = rowsToRutina(parseCsv(buildCsv(g.state)), null).obj.rutina;
    expect(new Set(w.days[0].ids).size).toBe(g.state.days[0].ids.length);
  });
});

describe('en pantalla', () => {
  let A; beforeEach(() => { localStorage.clear(); A = loadApp(); }); afterEach(cleanup);
  const click = async (el) => { fireEvent.click(el); await act(async () => {}); };
  const guardado = () => { act(() => { window.dispatchEvent(new Event('pagehide')); }); return JSON.parse(localStorage.getItem(A.STORAGE_KEY)); };
  test('el que ya está sale marcado en el listado, se puede volver a poner y se distingue', async () => {
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(DEMO_V10()));
    render(<A.App />); await act(async () => {});
    await irA('Rutina');
    if (!screen.queryByText('Press banca')) await click(screen.getByText('Empuje'));
    await click(screen.getByLabelText('Desbloquear edición'));
    await click(screen.getByText(/Añadir ejercicio a este día/));
    fireEvent.change(screen.getByLabelText('Buscar ejercicio'), { target: { value: 'press banca' } });
    const ficha = document.querySelector('[data-ejercicio="pressBanca"]');
    expect(within(ficha).getByTestId('ya-en-el-dia').textContent).toBe('Ya puesto');
    await click(ficha);
    expect(screen.getByText('Press banca (2.ª vez)')).toBeTruthy();
    expect(screen.getAllByTestId('tipo-repetido').length).toBeGreaterThan(1);
    const g = guardado(); expect(g.days[0].ids.filter((id) => g.exercises[id].name === 'Press banca').length).toBe(2);
  });
});
