// Menú de la semana: platos fijos, semanas guardadas, cambio automático y compra que sigue al menú.
import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import { loadApp } from './loadApp.js';
import { irA, comida } from './nav.js';
import { compraPorPasillos, marcarCompra, rellenarSemana } from '../src/utils/compra.js';
import { aplicarSemana, celda, guardarSemana, inicioDeCiclo, limpiarCompra, normalizarMenu, otraSemana, platosFijos, ponerFijo, proximoCambio, revisarMenu, textoDias } from '../src/utils/menu.js';

const A = loadApp();
const DIAS = [0, 1, 2, 3, 4, 5, 6];
const base = () => { const s = A.buildInitialState(); s.comida.plan = rellenarSemana(s, null, () => 0.5).plan; return s; };
const con = (s, c) => ({ ...s, comida: { ...s.comida, ...c } });
const renglon = (s, n) => compraPorPasillos(s).grupos.flatMap((g) => g.items).find((x) => x.nombre === n);
const dia = (k) => new Date(k + 'T12:00:00');

describe('platos fijos', () => {
  test('ocupa solo los días elegidos y respeta los demás', () => {
    const s = base();
    const p = ponerFijo(s.comida.plan, 'desayuno', 'r_avena_platano', 1.5, [0, 1, 2]);
    expect(platosFijos(p)).toEqual([{ momento: 'desayuno', recetaId: 'r_avena_platano', raciones: 1.5, dias: [0, 1, 2] }]);
    [0, 1, 2].forEach((d) => expect(celda(p, d, 'desayuno').map((x) => x.recetaId)).toEqual(['r_avena_platano']));
    [3, 4, 5, 6].forEach((d) => expect(celda(p, d, 'desayuno')).toEqual(celda(s.comida.plan, d, 'desayuno')));
    DIAS.forEach((d) => expect(celda(p, d, 'cena')).toEqual(celda(s.comida.plan, d, 'cena')));
    // al soltarlo, el plato no desaparece
    const q = ponerFijo(p, 'desayuno', 'r_avena_platano', 1, []);
    expect(platosFijos(q)).toEqual([]);
    expect(celda(q, 0, 'desayuno')[0].recetaId).toBe('r_avena_platano');
  });
  test('si el plato ya estaba con otro, no borra al otro', () => {
    const p = ponerFijo({ 0: { comida: [{ id: 'a', recetaId: 'x', raciones: 1 }, { id: 'b', recetaId: 'pan', raciones: 1 }] } }, 'comida', 'pan', 1, [0]);
    expect(celda(p, 0, 'comida').map((x) => x.recetaId)).toEqual(['x', 'pan']);
  });
  test('texto de los días', () => {
    expect([textoDias(DIAS), textoDias([0, 1, 2, 3, 4]), textoDias([5, 6]), textoDias([2]), textoDias([4, 0, 2])]).toEqual(['Todos los días', 'De lunes a viernes', 'Sábado y domingo', 'Miércoles', 'Lunes, miércoles y viernes']);
  });
});

describe('cambiar y repetir semanas', () => {
  test('cambia lo que no es fijo, deja los fijos y no llena los huecos', () => {
    const s = base();
    let plan = ponerFijo(s.comida.plan, 'desayuno', 'r_avena_platano', 1, DIAS);
    plan = { ...plan, 3: { ...plan[3], snack: [] } };
    const n = otraSemana(con(s, { plan }), null, () => 0.5);
    DIAS.forEach((d) => {
      expect(celda(n, d, 'desayuno')).toEqual(celda(plan, d, 'desayuno'));
      ['comida', 'cena'].forEach((m) => { expect(celda(n, d, m)).toHaveLength(1); expect(celda(n, d, m)[0].recetaId).not.toBe(celda(plan, d, m)[0].recetaId); });
    });
    expect(celda(n, 3, 'snack')).toEqual([]);
  });
  test('un fijo que va con otro plato sigue acompañado', () => {
    const s = base();
    const plan = { 0: { comida: [{ id: 'p', recetaId: 'r_pasta_atun', raciones: 1, fijo: true }, { id: 'q', recetaId: 'r_arroz_pollo', raciones: 1 }] } };
    const l = celda(otraSemana(con(s, { plan }), null, () => 0.5), 0, 'comida');
    expect(l).toHaveLength(2);
    expect(l[0]).toEqual(plan[0].comida[0]);
  });
  test('guardar no duplica, y ponerla respeta los fijos de ahora', () => {
    const s = base();
    const g = guardarSemana(s.comida, '2026-12-21', false);
    expect(g.semanas).toHaveLength(1);
    expect(g.semanas[0].nombre).toBe('Semana del 21 de diciembre');
    expect(guardarSemana({ ...s.comida, semanas: g.semanas }, '2026-12-28', false)).toMatchObject({ repetida: true, id: g.id });
    const fijo = ponerFijo(otraSemana(s, null, () => 0.5), 'desayuno', 'r_avena_platano', 1, DIAS);
    const p = aplicarSemana(fijo, g.semanas[0].plan);
    expect(celda(p, 0, 'desayuno')[0]).toMatchObject({ recetaId: 'r_avena_platano', fijo: true });
    DIAS.forEach((d) => expect(celda(p, d, 'cena')[0].recetaId).toBe(celda(s.comida.plan, d, 'cena')[0].recetaId));
  });
  test('la app guarda como mucho 4 semanas suyas y nunca borra las tuyas', () => {
    let c = { ...base().comida, semanas: [] };
    c = { ...c, semanas: guardarSemana(c, '2026-01-05', false).semanas };
    for (let i = 0; i < 8; i++) { c = { ...c, plan: { 0: { comida: [{ id: 'z', recetaId: 'r' + i, raciones: 1 }] } } }; c = { ...c, semanas: guardarSemana(c, '2026-02-0' + (i + 1), true).semanas }; }
    expect(c.semanas.filter((x) => x.auto)).toHaveLength(4);
    expect(c.semanas.filter((x) => !x.auto)).toHaveLength(1);
  });
  test('cuándo toca: el día de la compra, cada tantas semanas', () => {
    expect(inicioDeCiclo(5, '2026-12-27')).toBe('2026-12-26'); // domingo 27: el último sábado fue el 26
    expect(inicioDeCiclo(6, '2026-12-27')).toBe('2026-12-27');
    expect(inicioDeCiclo(0, '2026-12-27')).toBe('2026-12-21');
    expect(proximoCambio({ modo: 'cambiar', cada: 2, dia: 5, ultimo: '2026-12-26' }, '2026-12-27')).toBe('2027-01-09');
    expect(proximoCambio({ modo: 'repetir', cada: 1, dia: 0 }, '2026-12-27')).toBeNull();
  });
  test('al abrir la app cambia solo si toca, una vez, y se puede volver', () => {
    const s = con(base(), { menu: { modo: 'cambiar', cada: 1, dia: 5, ultimo: '2026-12-19', nuevo: null } });
    expect(revisarMenu(s, dia('2026-12-25'))).toBe(s);
    const n = revisarMenu(s, dia('2026-12-27'), () => 0.5);
    expect(n.comida.menu).toMatchObject({ ultimo: '2026-12-26', nuevo: { fecha: '2026-12-27' } });
    expect(n.comida.semanas.find((x) => x.id === n.comida.menu.nuevo.anterior).plan).toEqual(s.comida.plan);
    expect(revisarMenu(n, dia('2026-12-28'))).toBe(n);
    const r = con(s, { menu: { ...s.comida.menu, modo: 'repetir' } });
    expect(revisarMenu(r, dia('2027-06-01'))).toBe(r);
  });
});

describe('la compra sigue al menú', () => {
  const plan = (rac) => ({ 0: { comida: [{ id: 'a', recetaId: 'r_arroz_pollo', raciones: rac }] } });
  test('si hace falta más de algo ya comprado, vuelve a salir solo lo que falta', () => {
    let s = con(base(), { plan: plan(1) });
    s = con(s, { compra: marcarCompra({}, renglon(s, 'Pechuga de pollo'), true) });
    expect(renglon(s, 'Pechuga de pollo')).toMatchObject({ hecho: true, cantidad: '150 g' });
    const mas = con(s, { plan: plan(3) });
    expect(renglon(mas, 'Pechuga de pollo')).toMatchObject({ hecho: false, cantidad: '300 g', resto: true });
    expect(renglon(con(s, { plan: plan(0.5) }), 'Pechuga de pollo').hecho).toBe(true);
    expect(compraPorPasillos(con(s, { plan: {} })).total).toBe(0);
  });
  test('las marcas de antes (true) siguen valiendo', () => {
    const s = con(base(), { plan: plan(1) });
    const marcas = {}; renglon(s, 'Pechuga de pollo').keys.forEach((k) => { marcas[k] = true; });
    expect(renglon(con(s, { compra: marcas }), 'Pechuga de pollo').hecho).toBe(true);
  });
  test('a los 6 días se limpia sola, sin perder lo que faltaba', () => {
    let s = con(base(), { plan: plan(1), compraDesde: '2026-12-26', compraExtra: [{ id: '1', n: 'Pan', cant: '', hecho: true }, { id: '2', n: 'Papel', cant: '', hecho: false }], cocinar: [{ recetaId: 'r_pasta_atun', raciones: 1 }] });
    s = con(s, { compra: marcarCompra({}, renglon(s, 'Pechuga de pollo'), true) });
    expect(revisarMenu(s, dia('2026-12-31'))).toBe(s);
    const n = revisarMenu(s, dia('2027-01-01')).comida;
    expect(n).toMatchObject({ compra: {}, compraDesde: null, compraExtra: [{ n: 'Papel' }], cocinar: [{ recetaId: 'r_pasta_atun' }] });
    expect(limpiarCompra(con(s, { plan: {}, compra: Object.fromEntries(compraPorPasillos(s).grupos.flatMap((g) => g.items).flatMap((x) => x.keys).map((k) => [k, true])) })).comida.cocinar).toEqual([]);
  });
});

test('datos raros o antiguos no rompen nada, y la copia en código lo lleva todo', () => {
  expect(normalizarMenu({ menu: 'x', semanas: [null, { plan: 3 }], compraDesde: 4 })).toMatchObject({ menu: { modo: 'repetir', cada: 1, dia: 0 }, semanas: [], compraDesde: null });
  const s = con(base(), { menu: { modo: 'cambiar', cada: 2, dia: 5, ultimo: '2026-12-26', nuevo: null } });
  s.comida.semanas = guardarSemana(s.comida, '2026-12-21', false).semanas;
  s.comida.plan = ponerFijo(s.comida.plan, 'cena', 'r_pasta_atun', 1, [1]);
  const v = A.migrateState(JSON.parse(JSON.stringify(s)));
  ['menu', 'semanas', 'plan'].forEach((k) => expect(v.comida[k]).toEqual(s.comida[k]));
  const o = A.buildShareObject(s, { historial: true, peso: true, recetas: true, nutricion: true, todo: true });
  const t = A.applyImport(A.buildInitialState(), JSON.parse(JSON.stringify(o)), 'todo');
  ['menu', 'semanas', 'plan'].forEach((k) => expect(t.comida[k]).toEqual(s.comida[k]));
});

describe('en la app', () => {
  let errores, oe;
  const tick = () => act(async () => {});
  const click = async (el) => { fireEvent.click(el); await tick(); };
  const btn = (n) => screen.getByRole('button', { name: n });
  beforeEach(() => { localStorage.clear(); errores = []; oe = console.error; console.error = (...a) => { errores.push(a.map(String).join(' ')); }; });
  afterEach(() => { cleanup(); console.error = oe; expect(errores).toEqual([]); });

  test('fijar un desayuno, cambiar otro plato y verlo en la compra, sin casillas', async () => {
    render(<A.App />); await tick();
    await irA('Comida'); await comida('Semana');
    await click(screen.getByTitle('Añadir a desayuno'));
    await click(screen.getByText('Avena proteica con plátano y canela'));
    await click(btn('Añadir'));
    await click(btn('Dejar fijo Avena proteica con plátano y canela'));
    await click(btn('Todos los días'));
    await click(btn('Dejarlo fijo'));
    expect(btn('Es fijo: Avena proteica con plátano y canela')).toBeTruthy();
    await click(btn(/^Ver la compra/));
    expect(screen.getByText('Copos de avena').closest('button').textContent).toContain('420 g'); // 60 g × 7
    expect(document.querySelector('[data-testid^="pasillo-"] [role="checkbox"] svg')).toBeNull();
    await click(btn('Ver menú'));
    await click(btn('Cambiar Avena proteica con plátano y canela'));
    await click(screen.getByText('Yogur griego con granola y manzana'));
    await click(btn('Cambiar por este'));
    await click(btn(/^Ver la compra/));
    expect(screen.getByText('Copos de avena').closest('button').textContent).toContain('360 g');
    expect(screen.getByText('Granola')).toBeTruthy();
  });

  test('guardar la semana, elegir que cambie y volver a ponerla', async () => {
    render(<A.App />); await tick();
    await irA('Comida'); await comida('Semana');
    await click(screen.getByTestId('rellenar-semana'));
    await click(screen.getByTestId('tu-menu'));
    await click(btn('Guardar esta semana'));
    expect(screen.getAllByTestId('semana-guardada')).toHaveLength(1);
    await click(screen.getByRole('radio', { name: /Cambiar los platos/ }));
    await click(btn('Cambiar en sábado'));
    expect(screen.getByTestId('proximo-cambio').textContent).toMatch(/sábado/);
    await click(btn('Cambiar ya los platos que no son fijos'));
    expect(screen.getByTestId('tu-menu').textContent).toMatch(/Cambia el sábado/);
    await click(screen.getByTestId('tu-menu'));
    await click(within(screen.getAllByTestId('semana-guardada')[0]).getByRole('button', { name: 'Poner esta semana' }));
    expect(document.body.textContent).toContain('Menú puesto');
  });
});
