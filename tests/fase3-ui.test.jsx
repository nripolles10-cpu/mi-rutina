// Pruebas de interfaz de la Fase 3 (app real montada en jsdom)
import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import { loadApp } from './loadApp.js';
import { ajustes, desbloquear, entrarDia, irA } from './nav.js';

let A, errores, oe;
beforeEach(() => {
  localStorage.clear();
  A = loadApp();
  errores = [];
  oe = console.error;
  console.error = (...a) => { errores.push(a.map(String).join(' ')); };
});
afterEach(() => {
  cleanup();
  console.error = oe;
  A.aplicarCatalogo(A.MUSCULOS_POR_DEFECTO);
  A.aplicarTema('cian', 'normal');
  expect(errores, 'errores de consola:\n' + errores.join('\n')).toEqual([]);
});

const tick = () => act(async () => {});
async function click(el) { fireEvent.click(el); await tick(); }
async function type(el, value) { fireEvent.change(el, { target: { value } }); await tick(); }
const btn = (name) => screen.getByRole('button', { name });
const texto = () => document.body.textContent;
function sinBasura() { expect(texto()).not.toMatch(/undefined|NaN|Infinity|\[object Object\]/); }
async function montar() { const r = render(<A.App />); await tick(); await entrarDia(); return r; }
async function tab(nombre) { await irA(nombre); sinBasura(); }
const guardado = () => JSON.parse(localStorage.getItem(A.STORAGE_KEY));
async function flush() { act(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); }); }

describe('modo entreno en vivo', () => {
  test('botones grandes de peso y reps, al marcar la serie arranca el descanso y al acabar se guarda el registro', async () => {
    await montar();
    const histAntes = A.buildInitialState().exercises.gemelo.history.length;
    await click(btn('Empezar entreno en vivo'));
    expect(screen.getByTestId('vivo-ejercicio').textContent).toBe('Gemelo de pie');
    await click(screen.getAllByRole('button', { name: 'Sumar 2,5' })[0]);
    expect(screen.getByTestId('vivo-peso').value).toBe('102,5');
    await click(screen.getAllByRole('button', { name: 'Sumar 1' })[0]);
    expect(screen.getByTestId('vivo-reps').value).toBe('8');
    await click(screen.getByTestId('vivo-hecha'));
    expect(screen.getByTestId('vivo-descanso')).toBeTruthy(); // arranca el descanso
    expect(texto()).toMatch(/Serie 2 de 3/);
    await click(screen.getByTestId('vivo-hecha'));
    await click(screen.getByTestId('vivo-hecha')); // última serie: guarda el registro y pasa al siguiente
    expect(screen.getByTestId('vivo-ejercicio').textContent).toBe('Aductores');
    await flush();
    const g = guardado().exercises.gemelo;
    expect(g.history.length).toBe(histAntes + 1);
    expect(g.history[g.history.length - 1].sets[0]).toMatchObject({ weight: 102.5, reps: 8 });
    expect(g.currentSets[0].weight).toBe(102.5);
    await click(btn('✕ Cerrar'));
    sinBasura();
  });
});

describe('historial, sugerencias y duplicar', () => {
  test('historial del ejercicio con récords y 1RM; la sugerencia solo cambia el peso si tocas el botón', async () => {
    const st = A.buildInitialState();
    st.exercises.gemelo.history.push({ date: '2026-10-20T10:00:00.000Z', sets: [{ tipo: 'top', weight: 100, reps: 10 }] });
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(st));
    await montar();
    await click(screen.getByText('Gemelo de pie'));
    expect(screen.getByTestId('sugerencia-gemelo').textContent).toMatch(/sube a 102,5 kg/);
    await flush();
    expect(guardado().exercises.gemelo.currentSets[0].weight).toBe(100);
    await click(btn('Poner 102,5 kg'));
    await flush();
    expect(guardado().exercises.gemelo.currentSets[0].weight).toBe(102.5);
    await click(btn('Historial, récords y 1RM'));
    expect(texto()).toMatch(/Mejor 1RM estimado/);
    expect(texto()).toMatch(/Récord1\. /);
    sinBasura();
  });

  test('duplicar día y ejercicio en modo edición (con Deshacer)', async () => {
    await montar();
    await desbloquear();
    await click(btn('Duplicar este día'));
    expect(screen.getByDisplayValue('Pierna A (copia)')).toBeTruthy();
    await flush();
    expect(guardado().days.length).toBe(6);
    await click(btn('↩ Deshacer'));
    await flush();
    expect(guardado().days.length).toBe(5);
    await click(screen.getAllByText('Aductores')[0]);
    await click(btn('Duplicar este ejercicio (sin su historial)'));
    expect(screen.getByText('Aductores (copia)')).toBeTruthy();
    sinBasura();
  });
});

describe('progreso: calendario, cuerpo y logros', () => {
  test('tras guardar un registro el día aparece en el calendario, la racha y los logros', async () => {
    const st = A.buildInitialState();
    st.days[0].semana = ((new Date().getDay() + 6) % 7) + 1; // hoy toca este entreno
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(st));
    await montar();
    await click(screen.getByText('Gemelo de pie'));
    const tarjeta = screen.getByText('Gemelo de pie').closest('.card');
    for (const r of within(tarjeta).getAllByPlaceholderText('reps')) { await click(r); fireEvent.change(r, { target: { value: '8' } }); fireEvent.blur(r); await tick(); }
    await flush(); // con el registro automático no hay que pulsar nada: se guarda al salir o al momento
    await tab('Progreso');
    // el calendario está siempre a la vista (debajo de la racha): el día sale como "Entreno"
    const hoy = A.ymd(new Date());
    expect(screen.getByTestId('cal-' + hoy).getAttribute('data-combo')).toBe('e');
    expect(screen.getByTestId('cal-' + hoy).style.background).toMatch(/rgba/);
    await click(screen.getByTestId('cal-' + hoy));
    expect(screen.getByTestId('cal-resumen').textContent).toMatch(/1 día de entreno/);
    expect(texto()).toMatch(/Gemelo de pie/);
    await click(screen.getByRole('tab', { name: 'Logros' }));
    expect(screen.getByTestId('logro-ses1').textContent).toMatch(/✓/);
    sinBasura();
  });

  test('Cuerpo solo tiene las medidas: con gráfica, edición y borrado', async () => {
    await montar();
    await tab('Progreso');
    await click(screen.getByRole('tab', { name: 'Cuerpo' }));
    // ya no se preguntan pasos, sueño ni energía
    expect(screen.queryByPlaceholderText('pasos')).toBeNull();
    expect(texto()).not.toContain('Tu día');
    // medidas
    await type(screen.getByPlaceholderText('cm'), '84,5');
    await click(btn('Apuntar cintura de hoy'));
    await flush();
    expect(guardado().medidas.historial).toMatchObject([{ tipo: 'cintura', valor: 84.5 }]);
    await click(btn('Editar o borrar'));
    await click(btn('Borrar la medida'));
    await click(btn('Borrar'));
    await flush();
    expect(guardado().medidas.historial).toEqual([]);
    sinBasura();
  });

});

describe('ajustes y extras', () => {
  test('tema de color y tamaño de letra', async () => {
    await montar();
    await ajustes('Apariencia');
    await click(btn(/Violeta/));
    expect(document.documentElement.style.getPropertyValue('--ac')).toBe('#A78BFA');
    await click(btn('Grande'));
    expect(document.documentElement.style.getPropertyValue('zoom')).toBe('1.08');
    await flush();
    expect(guardado().preferencias).toMatchObject({ tema: 'violeta', letra: 'grande' });
    await click(btn('Normal'));
    expect(document.documentElement.style.getPropertyValue('zoom')).toBe('');
    sinBasura();
  });

  test('semana de descarga: se configura en Ajustes y avisa en la rutina', async () => {
    await montar();
    await ajustes('Descanso, racha');
    await click(screen.getByText('Avisarme de la semana de descarga'));
    await flush();
    const d = guardado().preferencias.descarga;
    expect(d.activa).toBe(true);
    expect(d.inicio).toBe(A.ymd(A.mondayOf(new Date())));
    cleanup();
    // con un ciclo que empezó hace 3 semanas y es de 4, esta semana toca descargar
    const st = guardado();
    const hace3 = A.addDays(A.mondayOf(new Date()), -21);
    st.preferencias.descarga = { activa: true, cadaSemanas: 4, inicio: A.ymd(hace3) };
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(st));
    await montar();
    expect(screen.getByTestId('aviso-descarga').textContent).toMatch(/Semana de descarga/);
  });

  test('recordatorios en la versión web: se explica que solo funcionan en Android', async () => {
    await montar();
    await ajustes('Recordatorios');
    await click(btn('Activar recordatorios'));
    expect(texto()).toMatch(/Los recordatorios solo funcionan en la app de Android/);
    sinBasura();
  });

  test('glosario de técnicas en Extras', async () => {
    await montar();
    await tab('Glosario');
    await click(btn(/Rest-pause/));
    expect(texto()).toMatch(/descansas 10–20 segundos/);
  });
});
