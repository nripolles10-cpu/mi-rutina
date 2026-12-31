// Imágenes y catálogo de ejercicios
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { EJERCICIOS, buscarEjercicios, buscarOParecidos, ejercicioDe, imagenEjercicio, parecidosA } from '../src/data/ejercicios.js';
import { IMG_EJERCICIOS, IMG_OBJETOS, IMG_PORTADAS, IMG_RECETAS, imagenLogro, imagenPasillo, imagenSuplemento, imagenesMaterial, portadaDe } from '../src/data/imagenes.js';
import { MUSCULOS_POR_DEFECTO } from '../src/data/catalog.js';
import { mkRecetas } from '../src/data/recetas.js';
import { buildInitialState, migrateState } from '../src/state/migrate.js';
import { anadirEjercicio, cambiarEjercicio } from '../src/utils/elegir.js';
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
    expect(imagenesMaterial('Banda, mosquetón y cincha')).toEqual(expect.arrayContaining([IMG_OBJETOS.cincha, IMG_OBJETOS.mosqueton]));
    expect(imagenesMaterial('Muñequeras y de polea')).toEqual([IMG_OBJETOS.munequeras, IMG_OBJETOS.polea]);
    expect(imagenesMaterial('')).toEqual([]);
    expect(imagenSuplemento('Creatina')).toBe(IMG_OBJETOS.creatina);
    expect(imagenSuplemento('Ashwagandha')).toBe(null);
    expect(imagenPasillo('carne')).toBe(IMG_OBJETOS.carne);
    expect(imagenPasillo('otros')).toBe(IMG_OBJETOS.otros);
    expect(imagenPasillo('inventado')).toBe(null);
    const sin = logros(migrateState(buildInitialState()), new Date()).filter((l) => !imagenLogro(l.id)).map((l) => l.id);
    expect(sin).toEqual([]);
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
    MUSCULOS_POR_DEFECTO.forEach((m) => expect(EJERCICIOS.filter((e) => e.cat === m.id).length, m.id).toBeGreaterThan(0));
  });
  test('busca sin tildes y por trozos', () => {
    expect(buscarEjercicios('BÚLG').map((e) => e.id)).toEqual(['bulgara', 'bulgaraMulti']);
    expect(EJERCICIOS.length).toBe(367);
    expect(EJERCICIOS.slice(0, 207).filter((e) => !IMG_EJERCICIOS[e.id]).map((e) => e.id)).toEqual([]); // los de antes tienen todos su imagen
    expect(ejercicioDe('Sentadilla Búlgara').id).toBe('bulgara');
    expect(buscarEjercicios('  ')).toBe(EJERCICIOS);
  });
  test.each([
    // tríceps en polea hacia arriba
    ['katana', 'katana'], ['press francés en polea', 'francesPoleaCuerda'], ['tríceps hacia arriba en polea', 'francesPoleaCuerda'], ['francés con soga', 'francesPoleaCuerda'], ['extensión de tríceps hacia arriba con barra', 'francesPoleaBarra'],
    // en inglés, junto, separado, en singular y en plural
    ['pull up', 'dominadas'], ['pullups', 'dominadas'], ['Pull-Ups', 'dominadas'], ['dominada', 'dominadas'], ['muscle ups', 'muscleUp'], ['muscleup', 'muscleUp'], ['dips', 'fondosPecho'], ['push ups', 'flexiones'], ['l sit', 'lSit'], ['lsit', 'lSit'], ['t bar', 'remoTBarra'], ['toes to bar', 'piesBarra'],
    // otras formas de decirlo
    ['smith', 'bancaMulti'], ['bíceps con banda elástica', 'gomaCurl'], ['trx', 'remoAnillas'], ['pesa rusa', 'swing'], ['lagartijas', 'flexiones'], ['flexiones a una mano', 'flexUni'], ['pantorrilla', 'gemelo'], ['abdominales en casa', 'crunch'], ['espalda calistenia', 'remoInvertido'],
  ])('buscar «%s» lo encuentra', (texto, id) => {
    const r = buscarOParecidos(texto);
    expect(r.parecidos).toBe(false);
    expect(r.lista.map((e) => e.id)).toContain(id);
  });
  test('lo que buscas no trae lo que no es', () => {
    expect(buscarEjercicios('pino').map((e) => e.id)).toEqual(['flexPino', 'pinoPared', 'pino']); // «supino» no
    expect(buscarEjercicios('curl nórdico').map((e) => e.id)).toEqual(['nordico']);
    expect(buscarEjercicios('pecho en casa').every((e) => e.casa)).toBe(true);
    expect(buscarEjercicios('bíceps a un brazo').every((e) => e.uni)).toBe(true);
  });
  test('todos se encuentran por su nombre y por cada uno de sus alias', () => {
    EJERCICIOS.forEach((e) => [e.nombre].concat(e.claves).forEach((k) => expect(buscarEjercicios(k).map((x) => x.id), k).toContain(e.id)));
  });
  test('con una errata o un nombre que no está propone los que más se parecen', () => {
    [['sentadila', 'sentadilla'], ['dominadsa', 'dominadas'], ['press banka', 'pressBanca'], ['burpes', 'burpee']].forEach(([t, id]) => expect(buscarOParecidos(t).lista.map((e) => e.id), t).toContain(id));
    expect(buscarOParecidos('press banka').parecidos).toBe(true);
    expect(buscarOParecidos('asdfgh')).toEqual({ lista: [], parecidos: false });
  });
  test('Abdominales es un músculo más, con todos dentro, y el hip thrust de placas no es el de discos', () => {
    const abs = EJERCICIOS.filter((e) => e.cat === 'core').map((e) => e.id);
    expect(abs.length).toBeGreaterThan(50);
    ['crunchPolea', 'crunchPoleaPie', 'crunchPoleaOblicuo', 'crunchDisco', 'absMaquinaB', 'plancha', 'rueda', 'piernasColgado'].forEach((id) => expect(abs, id).toContain(id));
    expect(buscarEjercicios('abdominales').map((e) => e.id).sort()).toEqual(expect.arrayContaining(abs));
    expect(MUSCULOS_POR_DEFECTO.find((m) => m.id === 'core').label).toBe('Abdominales');
    expect(ejercicioDe('Hip thrust en máquina').id).toBe('hipThrustMaq');
    expect(ejercicioDe('Hip thrust en máquina de placas').id).toBe('hipThrustPlacas');
    expect(buscarEjercicios('hip thrust placas').map((e) => e.id)).toEqual(['hipThrustPlacas']);
    expect(buscarEjercicios('hip thrust discos').map((e) => e.id)).toEqual(['hipThrustMaq']);
    expect(ejercicioDe('Crunch en polea').id).toBe('crunchPolea');
  });
  test('hay de sobra para casa y para el parque', () => {
    const de = (k) => EJERCICIOS.filter((e) => e[k]);
    expect(de('casa').length).toBeGreaterThan(80);
    expect(de('calistenia').length).toBeGreaterThan(55);
    ['pecho', 'espalda', 'espalda_alta', 'hombro', 'biceps', 'triceps', 'cuadriceps', 'gluteo', 'isquios', 'gemelos', 'core', 'lumbar', 'abductores', 'aductores'].forEach((c) => expect(de('casa').some((e) => e.cat === c), c).toBe(true));
    expect(de('casa').concat(de('calistenia')).filter((e) => /maquina|multipower|polea/.test(e.claves[0])).map((e) => e.id)).toEqual([]);
  });
  test('un ejercicio que ahora tiene ficha propia no se queda sin la imagen que salía', () => {
    [['Dominadas lastradas', 'espalda', 'dominadasLastradas', 'dominadas'], ['Fondos lastrados', 'pecho', 'fondosLastrados', 'fondosPecho'], ['Katana', 'triceps', 'katana', 'tricepsNucaPolea'], ['Remo con barra T', 'espalda_alta', 'remoTBarra', 'remoT'], ['Sit up', 'core', 'sitUp', 'crunch']]
      .forEach(([name, cat, suya, antes]) => expect(imagenEjercicio('x', { name, cat }), name).toBe(IMG_EJERCICIOS[suya] || IMG_EJERCICIOS[antes]));
    expect(imagenEjercicio('x', { name: 'Dominadas', cat: 'espalda', lado: 'unilateral' })).toBe(IMG_EJERCICIOS.dominadaUni || IMG_EJERCICIOS.dominadas);
    expect(parecidosA('Extensión katana en polea', 'triceps')[0].id).toBe('katana');
  });
});

describe('añadir y cambiar (sin perder nada)', () => {
  const st = () => migrateState(DEMO_V10());
  const cruces = { id: 'crucesAlta', nombre: 'Cruces en polea alta', cat: 'pecho', uni: false };
  test('cambiar: ocupa el mismo sitio, también si alterna, y el anterior se guarda entero', () => {
    const s = st(); const r = cambiarEjercicio(s, 'd2', 'jalon', cruces);
    expect(r.state.days[1].ids).toEqual(['remo', r.id]);
    expect(r.state.days[1].alternos).toEqual([{ a: 'remo', b: r.id, activo: r.id }]);
    expect(r.state.exercises.jalon).toEqual(s.exercises.jalon);
    expect(r.state.days[0]).toEqual(s.days[0]);
    expect(migrateState(JSON.parse(JSON.stringify(r.state))).exercises.jalon).toEqual(s.exercises.jalon);
  });
  test('si vuelves al que quitaste, vuelve el tuyo con su historial', () => {
    const s = st(); const r = cambiarEjercicio(s, 'd2', 'jalon', cruces);
    const v = cambiarEjercicio(r.state, 'd2', r.id, { id: 'jalonPecho', nombre: 'Jalón al pecho', cat: 'espalda', uni: true });
    expect(v.recuperado).toBe(false); // «Jalón» a secas no es «Jalón al pecho»: no se mezclan
    s.exercises.jalon.name = 'Jalón al pecho';
    const r2 = cambiarEjercicio(s, 'd2', 'jalon', cruces);
    const v2 = cambiarEjercicio(r2.state, 'd2', r2.id, { id: 'jalonPecho', nombre: 'Jalón al pecho', cat: 'espalda', uni: true });
    expect(v2.id).toBe('jalon');
    expect(v2.recuperado).toBe(true);
    expect(v2.state.exercises.jalon).toEqual(s.exercises.jalon);
  });
  test('uno de un brazo entra como unilateral; uno de los dos, no', () => {
    const a = anadirEjercicio(st(), 'd1', { id: 'pressMaqUni', nombre: 'Press en máquina a un brazo', cat: 'pecho', uni: true });
    expect(a.state.exercises[a.id].lado).toBe('unilateral');
    const b = anadirEjercicio(st(), 'd1', cruces);
    expect(b.state.exercises[b.id].lado).not.toBe('unilateral');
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
    fireEvent.change(screen.getByLabelText('Buscar ejercicio'), { target: { value: 'cruces' } });
    await click(within(screen.getByTestId('catalogo-ejercicios')).getByText('Cruces en polea alta'));
    act(() => { window.dispatchEvent(new Event('pagehide')); });
    const n = JSON.parse(localStorage.getItem(A.STORAGE_KEY));
    expect(n.days[0].ids.slice(0, 2)).toEqual(v.days[0].ids);
    expect(n.exercises[n.days[0].ids[2]]).toMatchObject({ name: 'Cruces en polea alta', cat: 'pecho', history: [] });
    expect(n.exercises.press.currentSets).toEqual(v.exercises.press.currentSets);
  });
  test('busca por otro nombre, propone parecidos y filtra los de casa', async () => {
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(DEMO_V10()));
    render(<A.App />); await act(async () => {});
    await irA('Rutina');
    if (!screen.queryByText('Press banca')) await click(screen.getByText('Empuje'));
    await click(screen.getByLabelText('Desbloquear edición'));
    await click(screen.getByText(/Añadir ejercicio a este día/));
    const ids = () => Array.from(document.querySelectorAll('[data-ejercicio]')).map((x) => x.dataset.ejercicio);
    const escribe = (value) => fireEvent.change(screen.getByLabelText('Buscar ejercicio'), { target: { value } });
    escribe('pull up'); expect(ids()).toContain('dominadas');
    escribe('sentadila');
    expect(screen.getByText('Los que más se parecen')).toBeTruthy();
    expect(ids()).toContain('sentadilla');
    escribe('saltar a la comba'); expect(screen.getByText(/¿Es cardio\?/)).toBeTruthy();
    escribe('');
    // Cada músculo y cada filtro dicen cuántos ejercicios tienen, y la suma es el total de la app
    const botones = () => Array.from(screen.getByRole('group', { name: 'Músculo' }).querySelectorAll('button')).map((b) => b.textContent);
    const suma = () => botones().slice(1).reduce((t, x) => t + Number(x.match(/\d+$/)[0]), 0);
    expect(screen.getByTestId('total-ejercicios').textContent).toBe(EJERCICIOS.length + ' ejercicios en la app');
    expect(botones()[0]).toBe('Todo el cuerpo' + EJERCICIOS.length);
    expect(suma()).toBe(EJERCICIOS.length);
    expect(botones()).toContain('Abdominales' + EJERCICIOS.filter((e) => e.cat === 'core').length);
    const musculos = botones().map((x) => x.replace(/\d+$/, ''));
    expect(musculos.slice(musculos.indexOf('Tríceps'), musculos.indexOf('Tríceps') + 2)).toEqual(['Tríceps', 'Abdominales']);
    await click(within(screen.getByRole('group', { name: 'Músculo' })).getByText('Abdominales'));
    expect(ids()).toContain('crunchPolea');
    expect(ids()).toContain('crunchPoleaPie');
    expect(ids()).not.toContain('hipThrustPlacas');
    await click(screen.getByText('Todo el cuerpo'));
    await click(screen.getByText('En casa'));
    expect(ids()).toContain('gomaCurl');
    expect(ids()).not.toContain('pressBanca');
    expect(suma()).toBe(EJERCICIOS.filter((e) => e.casa).length); // con un filtro, los números son los de ese filtro
    await click(screen.getByText('Calistenia'));
    expect(ids()).toContain('muscleUp');
    escribe('prensa inclinada');
    expect(ids()).toEqual([]);
    await click(screen.getByText('Quitar el filtro'));
    expect(ids()).toContain('prensaInclinada');
    escribe('katana');
    await click(within(screen.getByTestId('catalogo-ejercicios')).getByText('Extensión de tríceps katana'));
    act(() => { window.dispatchEvent(new Event('pagehide')); });
    const n = JSON.parse(localStorage.getItem(A.STORAGE_KEY));
    expect(n.exercises[n.days[0].ids[2]]).toMatchObject({ name: 'Extensión de tríceps katana', cat: 'triceps', lado: 'unilateral' });
  });
  test('filtra por músculo y por lado, y cambia un ejercicio con deshacer', async () => {
    const v = DEMO_V10();
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(v));
    render(<A.App />); await act(async () => {});
    await irA('Rutina');
    if (!screen.queryByText('Press banca')) await click(screen.getByText('Empuje'));
    await click(screen.getByLabelText('Desbloquear edición'));
    await click(screen.getByText('Press banca'));
    await click(screen.getByText(/Cambiar por otro ejercicio/));
    const ids = () => Array.from(document.querySelectorAll('[data-ejercicio]')).map((x) => x.dataset.ejercicio);
    expect(ids()).toContain('flexiones');
    expect(ids()).not.toContain('sentadilla');
    expect(ids()).not.toContain('pressBanca'); // ya está en ese día
    await click(screen.getByText('Un brazo o una pierna'));
    expect(ids()).toContain('pressMaqUni');
    expect(ids()).not.toContain('flexiones');
    await click(screen.getByText('Todo el cuerpo'));
    expect(ids()).toContain('pistol');
    await click(screen.getByText('Press en máquina a un brazo'));
    const g = () => { act(() => { window.dispatchEvent(new Event('pagehide')); }); return JSON.parse(localStorage.getItem(A.STORAGE_KEY)); };
    expect(g().days[0].ids).not.toContain('press');
    expect(g().exercises.press).toMatchObject(v.exercises.press);
    await click(screen.getByRole('button', { name: '↩ Deshacer' }));
    expect(g().days[0].ids).toEqual(v.days[0].ids);
  });
});
