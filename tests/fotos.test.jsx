// La foto de cada ejercicio: reconocerlo aunque no se llame igual y elegirla a mano entre las de la app
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { EJERCICIOS, ejercicioDe, imagenAutomatica, imagenEjercicio, parecidosA } from '../src/data/ejercicios.js';
import { IMG_EJERCICIOS } from '../src/data/imagenes.js';
import { fotoDeEjercicio } from '../src/components/EjMini.jsx';
import { migrateState } from '../src/state/migrate.js';
import { copiaEjercicio } from '../src/utils/entreno.js';
import { applyImport, buildShareObject } from '../src/utils/share.js';
import { loadApp } from './loadApp.js';
import { DEMO_V10 } from './datos/estado-v10.js';
import { irA } from './nav.js';

const auto = (name, cat, mas) => { const r = imagenAutomatica('x', { name, cat, ...mas }); return r ? r.id : null; };

describe('reconocer el ejercicio por su nombre', () => {
  test.each([
    ['Extensiones cuadriceps maq', 'cuadriceps', 'extCuadricepsBi'], ['Prensa 45º', 'cuadriceps', 'prensaInclinada'], ['Prensa inclinada Technogym', 'cuadriceps', 'prensaInclinada'],
    ['Curl femoral máquina sentado', 'isquios', 'femoralSentadoA'], ['Femoral acostado', 'isquios', 'femoralTumbado'], ['Gemelos sentado', 'gemelos', 'gemeloSentado'], ['Gemlo de pie', 'gemelos', 'gemelo'],
    ['Jalón pecho', 'espalda', 'jalonPecho'], ['Remo con mancuerna a una mano', 'espalda', 'remoManc'], ['Pull over polea', 'espalda', 'pullover'], ['Peck deck', 'pecho', 'aperturasMaq'],
    ['Press inclinado smith', 'pecho_sup', 'pressIncMulti'], ['Cruce de poleas a un brazo', 'pecho', 'cruceUni'], ['Laterales', 'hombro_lat', 'elevLat'], ['Press hombros mancuernas', 'hombro', 'pressHombroManc'],
    ['Curl martillo bíceps', 'biceps', 'curlMartillo'], ['Curl barra Z', 'biceps', 'curlZ'], ['Tríceps polea cuerda', 'triceps', 'tricepsCuerda'], ['Tríceps unilateral polea', 'triceps', 'tricepsPoleaUni'],
    ['Encogimientos trapecio mancuernas', 'trapecio', 'encogManc'], ['Hip trust', 'gluteo', 'hipThrust'], ['Búlgaras multipower', 'gluteo', 'bulgaraMulti'], ['Abductor máquina', 'abductores', 'abduccion'], ['Adductores', 'aductores', 'aductores'],
  ])('«%s»', (nombre, cat, id) => { expect(auto(nombre, cat)).toBe(id); });
  test('si no está claro no pone la de otro', () => {
    ['Curl raro', 'Press raro', 'Ejercicio nuevo', 'Remo', 'Rotación rara', ''].forEach((n) => expect(auto(n, 'biceps'), n).toBe(null));
    expect(auto('Prensa inclinada Technogym', 'pecho')).toBe(null); // el músculo no cuadra
  });
  test('todos los de la lista se reconocen a sí mismos, también con algo añadido al nombre', () => {
    expect(EJERCICIOS.filter((e) => auto(e.nombre, e.cat) !== e.id).map((e) => e.id)).toEqual([]);
    expect(EJERCICIOS.filter((e) => auto(e.nombre + ' xx', e.cat) !== e.id).map((e) => e.id)).toEqual([]);
  });
  test('«unilateral» en el nombre enseña la de un lado', () => {
    expect(imagenEjercicio('x', { name: 'Femoral tumbado unilateral', cat: 'isquios' })).toBe(IMG_EJERCICIOS.femoralTumbUni);
    expect(imagenEjercicio('x', { name: 'Hack squat a una pierna', cat: 'cuadriceps' })).toBe(IMG_EJERCICIOS.hackUni);
  });
  test('reconocer la foto no junta ejercicios distintos: para eso sigue mandando el nombre exacto', () => {
    expect(ejercicioDe('Extensiones cuadriceps maq')).toBe(null);
    expect(ejercicioDe('Laterales')).toBe(null);
  });
  test('propone primero los que más se parecen', () => {
    expect(parecidosA('Remo máquina unilateral agarre neutro', 'espalda').map((e) => e.id)).toContain('remoMaqUni');
    expect(parecidosA('Press francés mancuernas', 'triceps')[0].id).toBe('francesManc');
    expect(parecidosA('Tibial', 'gemelos').every((e) => e.cat === 'gemelos')).toBe(true);
    expect(parecidosA('', '')).toEqual([]);
  });
});

describe('la foto elegida', () => {
  test('manda sobre la automática y sobre la tuya, y si ya no existe no estorba', () => {
    const ex = { name: 'Press banca', cat: 'pecho' };
    expect(fotoDeEjercicio('x', ex, {}).src).toBe(IMG_EJERCICIOS.pressBanca);
    expect(fotoDeEjercicio('x', ex, { x: 'data:mia' })).toEqual({ src: 'data:mia', propia: true });
    expect(fotoDeEjercicio('x', { ...ex, imagen: 'flexiones' }, { x: 'data:mia' })).toEqual({ src: IMG_EJERCICIOS.flexiones, propia: false });
    expect(fotoDeEjercicio('x', { ...ex, imagen: 'nada' }, { x: 'data:mia' }).propia).toBe(true);
    expect(fotoDeEjercicio('x', { ...ex, imagen: 'nada' }, {}).src).toBe(IMG_EJERCICIOS.pressBanca);
  });
  test('se guarda, se copia y viaja en el código de compartir', () => {
    const s = migrateState(DEMO_V10());
    expect('imagen' in s.exercises.press).toBe(false);
    s.exercises.press.imagen = 'flexiones';
    expect(migrateState(JSON.parse(JSON.stringify(s))).exercises.press.imagen).toBe('flexiones');
    expect(copiaEjercicio(s.exercises.press).imagen).toBe('flexiones');
    const o = buildShareObject(s, { todo: true, historial: true });
    expect(applyImport(migrateState(DEMO_V10()), JSON.parse(JSON.stringify(o)), 'todo').exercises.press.imagen).toBe('flexiones');
    s.exercises.press.imagen = null;
    expect('imagen' in migrateState(s).exercises.press).toBe(false);
  });
});

describe('elegirla en la app', () => {
  const A = loadApp();
  const click = async (el) => { fireEvent.click(el); await act(async () => {}); };
  const guardado = () => { act(() => { window.dispatchEvent(new Event('pagehide')); }); return JSON.parse(localStorage.getItem(A.STORAGE_KEY)); };
  const abrir = async (retoque) => {
    const v = DEMO_V10(); if (retoque) retoque(v);
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(v));
    render(<A.App />); await act(async () => {});
    await irA('Rutina');
    return v;
  };
  beforeEach(() => localStorage.clear());
  afterEach(cleanup);

  test('uno sin foto: «Poner foto», se elige y no cambia nada más', async () => {
    const v = await abrir((x) => { x.exercises.press.name = 'Invento mío'; });
    if (!screen.queryByText('Invento mío')) await click(screen.getByText('Empuje'));
    await click(screen.getByLabelText('Poner foto a Invento mío'));
    const caja = screen.getByTestId('elegir-foto');
    expect(caja.querySelectorAll('[data-foto]').length).toBeGreaterThanOrEqual(EJERCICIOS.filter((e) => IMG_EJERCICIOS[e.id]).length); // están todas
    fireEvent.change(screen.getByLabelText('Buscar foto'), { target: { value: 'dragon' } });
    expect(Array.from(caja.querySelectorAll('[data-foto]')).map((x) => x.dataset.foto)).toEqual(['dragonFlag']);
    await click(within(caja).getByText('Dragon flag'));
    expect(screen.queryByTestId('elegir-foto')).toBe(null);
    expect(screen.queryByLabelText('Poner foto a Invento mío')).toBe(null);
    const n = guardado().exercises.press;
    expect(n.imagen).toBe('dragonFlag');
    expect(n).toMatchObject({ name: 'Invento mío', cat: v.exercises.press.cat, currentSets: v.exercises.press.currentSets });
    expect(n.history.length).toBe(v.exercises.press.history.length);
    await click(screen.getByRole('button', { name: '↩ Deshacer' }));
    expect(guardado().exercises.press.imagen).toBeUndefined();
  });

  test('junto a Cámara y Galería; se ve cuál está puesta y se puede quitar', async () => {
    await abrir();
    if (!screen.queryByText('Press banca')) await click(screen.getByText('Empuje'));
    await click(screen.getByLabelText('Desbloquear edición'));
    await click(screen.getByText('Press banca'));
    expect(screen.getByText('Cámara')).toBeTruthy();
    expect(screen.getByText('Galería')).toBeTruthy();
    await click(screen.getByText('Fotos de la app'));
    const puestas = () => Array.from(document.querySelectorAll('[data-foto][aria-pressed="true"]')).map((x) => x.dataset.foto);
    expect(new Set(puestas())).toEqual(new Set(['pressBanca']));
    expect(screen.queryByText('Quitar la que elegí')).toBe(null);
    await click(document.querySelector('[data-foto="pressBancaManc"]'));
    expect(guardado().exercises.press.imagen).toBe('pressBancaManc');
    // a un brazo, la misma con un brazo
    await click(screen.getAllByText('Unilateral').pop());
    expect(guardado().exercises.press.imagen).toBe('pressBancaUni');
    await click(screen.getByText('Fotos de la app'));
    expect(new Set(puestas())).toEqual(new Set(['pressBancaUni']));
    await click(screen.getByText('Quitar la que elegí'));
    expect(guardado().exercises.press.imagen).toBeFalsy();
  });
});
