// En el móvil: dar el permiso programa los avisos al momento, y volver a la app los renueva.
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { loadApp } from './loadApp.js';
import { DEMO_V10 } from './datos/estado-v10.js';

const A = loadApp();
beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); vi.setSystemTime(new Date(2026, 10, 2, 10, 0)); });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });
const pasa = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });

test('«Sí, avísame» deja el aviso de hoy puesto sin esperar a otro cambio', async () => {
  const s = A.migrateState(DEMO_V10());
  s.days[0].semana = 1; s.preferencias.auto = { ...s.preferencias.auto, hora: '22:00' };
  localStorage.setItem(A.STORAGE_KEY, JSON.stringify(s));
  let permiso = 'prompt';
  const escuchas = [];
  vi.spyOn(A.Native, 'isNative').mockReturnValue(true);
  vi.spyOn(A.Native, 'notificationStatus').mockImplementation(async () => ({ soportado: true, permiso, exacto: 'granted' }));
  vi.spyOn(A.Native, 'pedirPermisoAvisos').mockImplementation(async () => { permiso = 'granted'; return true; });
  vi.spyOn(A.Native, 'onAppStateChange').mockImplementation((fn) => { escuchas.push(fn); return () => {}; });
  const programar = vi.spyOn(A.Native, 'programarAvisosEntreno').mockResolvedValue({ ok: true });
  render(<A.App />);
  await pasa(2000);
  programar.mockClear();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Sí, avísame' })); });
  await pasa(100);
  expect(programar).toHaveBeenCalled();
  const primero = programar.mock.calls[0][0][0];
  expect(new Date(primero.at)).toEqual(new Date(2026, 10, 2, 22, 0));
  expect(primero.extra.dayId).toBe(s.days[0].id);
  programar.mockClear();
  await act(async () => { escuchas.forEach((f) => f(true)); });
  expect(programar).toHaveBeenCalled();
});

test('al día siguiente el menú de ayer y el entreno salen para revisar, y «No lo comí» lo quita', async () => {
  const s = A.migrateState(DEMO_V10());
  s.days[0].semana = 1; s.comida.plan = { 0: { comida: [{ id: 'x', recetaId: s.comida.recetas[0].id, raciones: 1 }] } };
  s.preferencias.auto = { ...s.preferencias.auto, desde: '2026-11-02' };
  s.preferencias.comidaAuto = { activo: true, desde: '2026-11-02', dias: {} };
  localStorage.setItem(A.STORAGE_KEY, JSON.stringify(s));
  vi.setSystemTime(new Date(2026, 10, 3, 9, 0));
  render(<A.App />);
  await pasa(2500);
  const t = screen.getByTestId('apuntados');
  expect(t.textContent).toMatch(/Empuje.*Ayer.*Menú de ayer1 plato/);
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'No lo comí' })); });
  await pasa(500);
  expect(screen.getByTestId('apuntados').textContent).not.toContain('Menú de ayer');
  expect((JSON.parse(localStorage.getItem(A.STORAGE_KEY)).comida.diario['2026-11-02'] || []).filter((e) => e.auto)).toEqual([]);
});
