// Conectar con Claude: qué lleva el resumen, cuándo se guarda y qué pasa si algo falla.
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { loadApp } from './loadApp.js';
import { DEMO_V10 } from './datos/estado-v10.js';
import { estadoDemo } from '../scripts/demo/estado.js';
import { FIN_RESUMEN, cuerpoResumen, resumenParaClaude } from '../src/utils/resumenClaude.js';
import { addDays, ymd } from '../src/utils/format.js';

const A = loadApp();
const AHORA = new Date(2026, 10, 2, 10, 0); // lunes

describe('el resumen', () => {
  const congelar = (o) => { Object.values(o).forEach((v) => { if (v && typeof v === 'object' && !Object.isFrozen(v)) congelar(v); }); return Object.freeze(o); };

  test('cuenta el entreno de hoy, los próximos días, el peso, el menú y la compra, sin tocar los datos', () => {
    const s = congelar(estadoDemo(AHORA));
    const t = resumenParaClaude(s, AHORA);
    expect(t).toContain('Puesto al día: lunes 2026-11-02 a las 10:00');
    expect(t).toContain('Hoy: Pecho, hombro y tríceps en Gimnasio Centro (toca)');
    expect(t).toContain('- Press en máquina (80 kg x 9 reps)');
    expect(t).toContain('miércoles 2026-11-04, Pierna, cuádriceps');
    expect(t).toContain('Ahora: 80,4 kg. Objetivo: 78 kg.');
    expect(t).toMatch(/Objetivo del día: \d{4} kcal, [1-9]\d* g de proteína, [1-9]\d* g de hidratos y [1-9]\d* g de grasa/);
    expect(t).toContain('- martes 2026-11-03. desayuno: ');
    expect(t).toContain('Papel de cocina');
    expect(t).not.toContain('Café,'); // ya tachado en la lista
    expect(t).toContain('Creatina (tomado)');
    expect(t.trimEnd().endsWith(FIN_RESUMEN)).toBe(true);
    expect(t).not.toMatch(/undefined|NaN|\[object|null/);
    expect(t.length).toBeLessThan(20000);
  });

  test('no lleva fotos, notas de los ejercicios ni enlaces', () => {
    const s = estadoDemo(AHORA);
    s.fotosProgreso = [{ id: 'f1', date: AHORA.toISOString() }];
    const t = resumenParaClaude(s, AHORA);
    expect(t).not.toMatch(/https?:|data:image|Codos a 45/);
  });

  test('con la app recién instalada, con datos antiguos y con datos raros también sale', () => {
    [A.buildInitialState(), A.migrateState(DEMO_V10())].forEach((s) => {
      const t = resumenParaClaude(s, AHORA);
      expect(t).not.toMatch(/undefined|NaN|No se pudo preparar/);
    });
    const roto = estadoDemo(AHORA); roto.comida = null;
    const t = resumenParaClaude(roto, AHORA);
    expect(t).toContain('## Comida\nNo se pudo preparar esta parte.');
    expect(t).toContain('Hoy: Pecho');
  });

  test('solo cambia si hay algo nuevo: otro día u otro dato, no la hora', () => {
    const s = estadoDemo(AHORA);
    expect(cuerpoResumen(s, new Date(2026, 10, 2, 11, 30))).toBe(cuerpoResumen(s, AHORA));
    expect(cuerpoResumen(s, addDays(AHORA, 1))).not.toBe(cuerpoResumen(s, AHORA));
  });
});

describe('en el móvil', () => {
  let escuchas, enlace;
  beforeEach(() => {
    localStorage.clear(); vi.useFakeTimers(); vi.setSystemTime(AHORA);
    escuchas = []; enlace = { conectado: false, cuando: 0, huella: '', fallo: '' };
    vi.spyOn(A.Native, 'isNative').mockReturnValue(true);
    vi.spyOn(A.Native, 'notificationStatus').mockResolvedValue({ soportado: true, permiso: 'granted', exacto: 'granted' });
    vi.spyOn(A.Native, 'programarAvisosEntreno').mockResolvedValue({ ok: true });
    vi.spyOn(A.Native, 'guardarCopia').mockResolvedValue({ ok: true, ruta: 'DOCUMENTS:x' });
    vi.spyOn(A.Native, 'onAppStateChange').mockImplementation((fn) => { escuchas.push(fn); return () => {}; });
    vi.spyOn(A.Native, 'estadoClaude').mockImplementation(async () => ({ ...enlace }));
    vi.spyOn(A.Native, 'escribirClaude').mockImplementation(async (texto, huella) => { enlace = { ...enlace, cuando: Date.now(), huella, fallo: '', texto }; return { ...enlace }; });
    vi.spyOn(A.Native, 'conectarClaude').mockImplementation(async (nombre, texto, huella) => { enlace = { conectado: true, cuando: Date.now(), huella, fallo: '', nombre, texto }; return { ...enlace }; });
    vi.spyOn(A.Native, 'desconectarClaude').mockImplementation(async () => { enlace = { conectado: false }; return { ...enlace }; });
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });
  const pasa = (ms) => act(async () => { await vi.advanceTimersByTimeAsync(ms); });
  const pulsa = (nombre) => act(async () => { fireEvent.click(screen.getByRole('button', { name: nombre })); });
  async function montar() {
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(estadoDemo(AHORA)));
    render(<A.App />); await pasa(4000);
  }
  async function abrir() { await pulsa('Ajustes'); await pulsa(/Conectar con Claude/); }

  test('sin conectar no se guarda nada fuera del móvil', async () => {
    await montar();
    await act(async () => { escuchas.forEach((f) => f(false)); });
    await act(async () => { escuchas.forEach((f) => f(true)); });
    await pasa(10000);
    expect(A.Native.escribirClaude).not.toHaveBeenCalled();
  });

  test('conectar, ver lo que lee, actualizar y desconectar; los datos de la app no cambian', async () => {
    await montar();
    const antes = localStorage.getItem(A.STORAGE_KEY);
    await abrir();
    expect(document.body.textContent).toContain('elige Google Drive');
    await pulsa('Conectar con Claude');
    expect(enlace.nombre).toBe('Mi Rutina para Claude.txt');
    expect(enlace.texto).toContain('Hoy: Pecho, hombro y tríceps');
    expect(document.body.textContent).toContain('El resumen se guardó hoy a las 10:00');
    await pulsa('Ver lo que lee Claude');
    expect(document.querySelector('pre').textContent).toContain('# Mi Rutina: resumen para Claude');
    await pulsa('Actualizar ahora');
    expect(A.Native.escribirClaude).toHaveBeenCalledTimes(1);
    await pulsa('Desconectar');
    await act(async () => { fireEvent.click(screen.getAllByRole('button', { name: 'Desconectar' }).find((b) => !b.closest('[data-testid="conectar-claude"]'))); });
    expect(A.Native.desconectarClaude).toHaveBeenCalled();
    await pasa(1000);
    expect(localStorage.getItem(A.STORAGE_KEY)).toBe(antes);
  });

  test('conectado: se guarda al abrir y al salir, solo si hay algo nuevo', async () => {
    enlace = { conectado: true, cuando: 1, huella: 'vieja', fallo: '' };
    await montar();
    expect(A.Native.escribirClaude).toHaveBeenCalledTimes(1);
    await act(async () => { escuchas.forEach((f) => f(false)); });
    expect(A.Native.escribirClaude).toHaveBeenCalledTimes(1); // nada nuevo
    vi.setSystemTime(addDays(AHORA, 1));
    await act(async () => { escuchas.forEach((f) => f(true)); });
    await pasa(4000);
    expect(A.Native.escribirClaude).toHaveBeenCalledTimes(2);
    expect(enlace.texto).toContain('martes ' + ymd(addDays(AHORA, 1)));
  });

  test('si Drive deja de dejar escribir, lo dice en Ajustes y se puede volver a conectar', async () => {
    enlace = { conectado: true, cuando: 1, huella: 'vieja', fallo: '' };
    A.Native.escribirClaude.mockImplementation(async () => { enlace = { ...enlace, fallo: 'permiso' }; return { ...enlace }; });
    await montar();
    await pulsa('Ajustes');
    expect(document.body.textContent).toContain('Hay que volver a conectarlo');
    await pulsa(/Conectar con Claude/);
    await pulsa('Volver a conectar');
    expect(document.body.textContent).toContain('Se actualiza solo');
  });

  test('si eliges una carpeta del móvil, lo explica; si cancelas, no dice nada', async () => {
    await montar(); await abrir();
    A.Native.conectarClaude.mockResolvedValueOnce({ conectado: false, error: 'no-drive' });
    await pulsa('Conectar con Claude');
    expect(screen.getByRole('alert').textContent).toContain('elige Google Drive');
    A.Native.conectarClaude.mockResolvedValueOnce({ conectado: false, error: 'cancelado' });
    await pulsa('Conectar con Claude');
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
