// Lo nuevo de la mejora a fondo: datos en directo, pesos que suben solos, suplementos, semana y Ajustes por secciones
import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import { loadApp } from './loadApp.js';
import { ajustes, comida, irA } from './nav.js';
import { addDays, ymd } from '../src/utils/format.js';
import * as P from '../src/utils/panel.js';
import { aplicarSubidas, deshacerSubida, subidasPuestas, subidasVistas } from '../src/utils/subidas.js';
import { sugerenciaProgresion, pasoDe } from '../src/utils/progresion.js';
import { caminoPeso, tendenciaPeso } from '../src/utils/peso.js';
import { habituales } from '../src/utils/comida.js';
import { minutosDelDia } from '../src/utils/descanso.js';
import { alternarHoy } from '../src/utils/cardio.js';

let A, errores, oe;
beforeEach(() => {
  localStorage.clear(); A = loadApp(); errores = []; oe = console.error;
  console.error = (...a) => { errores.push(a.map(String).join(' ')); };
});
afterEach(() => { cleanup(); console.error = oe; expect(errores, 'errores de consola:\n' + errores.join('\n')).toEqual([]); });

const tick = () => act(async () => {});
async function click(el) { fireEvent.click(el); await tick(); }
const esperar = () => act(async () => { await new Promise((r) => setTimeout(r, 350)); });
const guardado = () => JSON.parse(localStorage.getItem(A.STORAGE_KEY));
const texto = () => document.body.textContent;
const HOY = new Date(), HOYK = ymd(HOY);
const SEM = (d) => ((d.getDay() + 6) % 7) + 1;
const hace = (n) => ymd(addDays(HOY, -n));

function base(retoque) {
  const s = A.buildInitialState();
  s.formulario = { ...s.formulario, nombre: 'Prueba', edad: 30, alturaCm: 178, sexo: 'M' };
  s.preferencias = { ...s.preferencias, auto: { activo: false } };
  if (retoque) retoque(s);
  return s;
}
async function montar(retoque) {
  const s = base(retoque);
  localStorage.setItem(A.STORAGE_KEY, JSON.stringify(s));
  render(<A.App />); await tick();
  return s;
}

describe('suplementos: tomas del día', () => {
  test('marcar, marcar todos y quitar; los de entreno solo tocan los días de entreno', () => {
    let s = base();
    const ids = s.extras.suplementos.map((x) => x.id);
    expect(ids.length).toBeGreaterThan(1);
    expect(P.resumenSup(s, HOYK)).toMatchObject({ total: ids.length, hechos: 0, completo: false });
    s = P.alternarTomado(s, ids[0], HOYK);
    expect(P.tomadosEl(s, HOYK)).toEqual([ids[0]]);
    s = P.alternarTodos(s, HOYK);
    expect(P.resumenSup(s, HOYK).completo).toBe(true);
    s = P.alternarTodos(s, HOYK);
    expect(P.tomadosEl(s, HOYK)).toEqual([]);
    s.extras.suplementos[0].cuando = 'entreno';
    s.days.forEach((d) => { d.semana = null; });
    expect(P.suplementosDe(s, HOYK).map((x) => x.id)).not.toContain(ids[0]);
    s.entrenosHechos = { [HOYK]: s.days[0].id };
    expect(P.suplementosDe(s, HOYK).map((x) => x.id)).toContain(ids[0]);
  });
  test('la racha cuenta días completos seguidos y las tomas pasan por la migración y por la copia completa', () => {
    let s = base();
    [1, 2, 3].forEach((n) => { s = P.alternarTodos(s, hace(n)); });
    expect(P.rachaSup(s, HOY)).toBe(3);
    const m = A.migrateState(JSON.parse(JSON.stringify(s)));
    expect(m.extras.supTomados).toEqual(s.extras.supTomados);
    const r = A.decodeShare(A.encodeShare(A.buildShareObject(s, { historial: true, peso: true, recetas: true, nutricion: true, todo: true }, null)));
    expect(A.applyImport(base(), r.obj, 'todo').extras.supTomados).toEqual(s.extras.supTomados);
  });
  test('datos raros en las tomas no rompen nada', () => {
    expect(P.normalizarSupTomados(null)).toBe(null);
    expect(P.normalizarSupTomados({ malo: ['a'], '2026-01-02': ['a', 'a', 3, ''], '2026-01-03': 'x' })).toEqual({ '2026-01-02': ['a'] });
  });
  test('el archivo para los amigos no lleva mis días de cardio, de movilidad ni mis tomas', () => {
    let s = base((x) => { x.cardio = [{ id: 'c1', name: 'Cinta', modo: 'veces', veces: 3, dias: [], hechos: [HOYK] }]; x.extras.movilidad.hechos = [HOYK]; });
    s = P.alternarTodos(s, HOYK);
    const json = JSON.stringify(A.buildDefaultData(s, { recetas: true }).extra);
    expect(json).toContain('Cinta');
    expect(json).not.toContain(HOYK);
  });
});

describe('la semana de un vistazo', () => {
  test('hecho, no fui, toca y descanso', () => {
    const s = base((x) => {
      x.days.forEach((d) => { d.semana = null; });
      x.days[0].semana = SEM(HOY); x.days[0].semanaDesde = '2020-01-01';
    });
    const t = P.semanaDeEntrenos(s, HOY);
    expect(t).toHaveLength(7);
    expect(t.find((x) => x.esHoy)).toMatchObject({ estado: 'toca', fecha: HOYK });
    expect(t.filter((x) => !x.esHoy).every((x) => x.estado === 'libre')).toBe(true);
    s.entrenosHechos = { [HOYK]: s.days[0].id };
    expect(P.semanaDeEntrenos(s, HOY).find((x) => x.esHoy).estado).toBe('hecho');
    s.entrenosHechos = {}; s.entrenosNo = { [HOYK]: true };
    expect(P.semanaDeEntrenos(s, HOY).find((x) => x.esHoy).estado).toBe('no');
  });
  test('en Hoy se ve la tira y tocando hoy se puede decir que no fuiste', async () => {
    await montar((x) => { x.days[0].semana = SEM(HOY); x.days[0].semanaDesde = '2020-01-01'; });
    await irA('Hoy');
    await click(screen.getByTestId('tira-' + HOYK));
    const d = screen.getByTestId('dia-semana');
    await click(within(d).getByText('Ese día no fui')); await esperar();
    expect(guardado().entrenosNo[HOYK]).toBeTruthy();
  });
});

describe('pesos que suben solos', () => {
  // un ejercicio que en su último registro ya llegó al máximo de repeticiones
  const preparado = () => base((x) => {
    x.preferencias.auto = { activo: true, sinTocar: false, aviso: false, hora: '23:59', subir: true };
    x.days.forEach((d) => { d.semana = null; });
    x.days[0].semana = SEM(HOY); x.days[0].semanaDesde = '2020-01-01';
    const id = x.days[0].ids[0], ex = x.exercises[id];
    ex.currentSets = [{ tipo: 'top', reps: 20, weight: 50 }];
    ex.comentario = '8-12 reps';
    ex.history = [{ date: addDays(HOY, -7).toISOString(), sets: [{ tipo: 'top', reps: 20, weight: 50 }] }, { date: addDays(HOY, -3).toISOString(), sets: [{ tipo: 'top', reps: 20, weight: 50 }] }];
  });
  test('sube el peso del próximo entreno, se puede deshacer y no vuelve a insistir', () => {
    const s = preparado(), id = s.days[0].ids[0];
    expect(sugerenciaProgresion(s.exercises[id]).tipo).toBe('subir');
    const t = aplicarSubidas(s, HOY);
    const x = subidasPuestas(t).find((y) => y.id === id);
    expect(x.de).toBe(50); expect(x.a).toBeGreaterThan(50);
    expect(t.exercises[id].currentSets[0].weight).toBe(x.a);
    expect(t.exercises[id].history).toEqual(s.exercises[id].history); // el historial no se toca
    const u = deshacerSubida(t, id);
    expect(u.exercises[id].currentSets).toEqual(s.exercises[id].currentSets);
    expect(aplicarSubidas(u, HOY).exercises[id].currentSets[0].weight).toBe(50);
    expect(subidasPuestas(subidasVistas(t))).toEqual([]);
  });
  test('apagado no cambia nada, y nunca baja un peso', () => {
    const s = preparado(); s.preferencias.auto.subir = false;
    expect(aplicarSubidas(s, HOY)).toBe(s);
    const b = preparado(), id = b.days[0].ids[0];
    b.exercises[id].currentSets[0].reps = 4;
    b.exercises[id].history = b.exercises[id].history.map((h) => ({ ...h, sets: [{ tipo: 'top', reps: 4, weight: 50 }] }));
    expect(aplicarSubidas(b, HOY).exercises[id].currentSets[0].weight).toBe(50);
  });
  test('la preferencia sobrevive a la migración', () => {
    expect(A.migrateState(JSON.parse(JSON.stringify(preparado()))).preferencias.auto.subir).toBe(true);
  });
});

describe('cálculos nuevos', () => {
  test('tendencia y camino del peso', () => {
    const h = [28, 21, 14, 7, 0].map((n, i) => ({ id: 'p' + n, date: addDays(HOY, -n).toISOString(), kg: 82 - i * 0.5 }));
    const t = tendenciaPeso(h, 78);
    expect(t.semana).toBeCloseTo(-0.5, 2);
    expect(t.llegada.semanas).toBe(4);
    expect(t.alReves).toBe(false);
    expect(tendenciaPeso(h, 85).alReves).toBe(true);
    expect(tendenciaPeso(h.slice(0, 2), 78)).toBe(null);
    expect(caminoPeso(h, 78)).toMatchObject({ falta: 2, hecho: 2, total: 4, pct: 50 });
  });
  test('lo de siempre: lo que repites en esa comida, sin copiar identificadores', () => {
    const e = (nombre, extra) => ({ id: 'x' + Math.random(), momento: 'desayuno', nombre, kcal: 300, p: 20, c: 30, g: 8, ...extra });
    const c = { recetas: [], diario: { [hace(1)]: [e('Café con avena', { auto: true })], [hace(2)]: [e('café con avena')], [hace(3)]: [e('Tostada')], [HOYK]: [e('Tostada')] } };
    const r = habituales(c, 'desayuno', HOYK);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({ veces: 2 });
    expect(r[0].entrada.id).toBeUndefined(); expect(r[0].entrada.auto).toBeUndefined();
    expect(habituales(c, 'cena', HOYK)).toEqual([]);
  });
  test('duración del día y paso de peso de cada ejercicio', () => {
    const s = base();
    const exs = s.days[0].ids.map((id) => s.exercises[id]);
    const m = minutosDelDia(exs, s.preferencias);
    expect(m).toBeGreaterThan(10); expect(m % 5).toBe(0);
    expect(minutosDelDia([], {})).toBe(0);
    exs.forEach((ex) => expect(pasoDe(ex)).toBeGreaterThan(0));
    expect(pasoDe({ ...exs[0], prog: { inc: 0.5 } })).toBe(0.5);
  });
  test('la propuesta de Diana solo toca lo que no has decidido tú', () => {
    const s = base((x) => {
      x.diana.estados = {};
      Object.values(x.exercises).forEach((ex) => { ex.objetivo = null; ex.history = []; });
      const ex = x.exercises[x.days[0].ids[0]];
      ex.objetivo = { value: 100, sugerido: false }; ex.currentSets = [{ tipo: 'top', reps: 8, weight: 60 }];
      ex.history = [{ date: addDays(HOY, -2).toISOString(), sets: [{ tipo: 'top', reps: 8, weight: 60 }] }];
    });
    const cat = s.exercises[s.days[0].ids[0]].cat;
    const p = P.propuestaDiana(s);
    expect(p.map((x) => x.id)).toEqual([cat]);
    expect(p[0].estado).toBe('debil');
    expect(P.aplicarPropuesta(s, p).diana.estados[cat]).toBe('debil');
    s.diana.estados = { [cat]: 'fuerte' };
    expect(P.propuestaDiana(s)).toEqual([]);
  });
  test('cardio: se puede apuntar un día pasado y quitarlo', () => {
    const c = { modo: 'veces', veces: 3, hechos: [] };
    const uno = alternarHoy(c, addDays(HOY, -1));
    expect(uno).toEqual([hace(1)]);
    expect(alternarHoy({ ...c, hechos: uno }, addDays(HOY, -1))).toEqual([]);
  });
});

describe('pantallas', () => {
  test('Ajustes: se entra en cada sección y se vuelve sin salir', async () => {
    await montar();
    await click(screen.getByTitle('Ajustes'));
    const nombres = within(screen.getByTestId('ajustes')).getAllByRole('button').map((b) => b.textContent).filter((t) => !/Restablecer/.test(t));
    expect(nombres.length).toBeGreaterThanOrEqual(11);
    for (const n of nombres) {
      await click(within(screen.getByTestId('ajustes')).getAllByRole('button').find((b) => b.textContent === n));
      expect(texto()).not.toMatch(/undefined|NaN|\[object/);
      await click(screen.getByText('Todos los ajustes'));
    }
    expect(screen.getByText('Restablecer todos los datos')).toBeTruthy();
  });
  test('el interruptor de subir pesos se guarda', async () => {
    await montar((x) => { x.preferencias.auto = { activo: true, sinTocar: false, aviso: false, hora: '23:59' }; });
    await ajustes('Registro del entreno');
    const i = screen.getByRole('switch', { name: /Subirme los pesos/ });
    expect(i.getAttribute('aria-checked')).toBe('false');
    await click(i); await esperar();
    expect(guardado().preferencias.auto.subir).toBe(true);
  });
  test('Discos: la barra y los discos que no tienes se guardan', async () => {
    await montar();
    await irA('Discos');
    expect(screen.getByTestId('pantalla-discos')).toBeTruthy();
    await click(screen.getByText('15 kg', { selector: 'button' }));
    await click(screen.getByLabelText('Discos de 25 kg')); await esperar();
    expect(guardado().preferencias).toMatchObject({ barra: 15, discosSin: [25] });
    expect(texto()).not.toMatch(/undefined|NaN/);
  });
  test('menú de la semana: día a día o entera', async () => {
    await montar((x) => { x.comida.plan = { 0: { desayuno: [{ id: 'a', recetaId: x.comida.recetas[0].id, raciones: 1 }], comida: [], cena: [], snack: [] } }; });
    await irA('Comida'); await comida('Semana');
    await click(within(screen.getByTestId('menu-vista')).getByText('Toda la semana'));
    expect(screen.getByTestId('menu-entero').querySelectorAll('button').length).toBe(7);
  });
  test('entreno en vivo: enseña los discos y al terminar cuenta el récord', async () => {
    await montar((x) => {
      const id = x.days[0].ids[0];
      x.days[0].ids = [id]; x.days[0].alternos = [];
      x.meta.activeDay = x.days[0].id;
      const ex = x.exercises[id];
      ex.name = 'Press banca con barra'; ex.lado = null;
      ex.history = [{ date: addDays(HOY, -5).toISOString(), sets: [{ tipo: 'top', reps: 8, weight: 80 }] }];
      ex.currentSets = [{ tipo: 'top', reps: 8, weight: 85 }];
    });
    await irA('Rutina');
    await click(screen.getByText('Empezar entreno en vivo'));
    await click(screen.getByText('Qué discos pongo'));
    expect(screen.getByTestId('vivo-discos').textContent).toMatch(/En cada lado: 25 \+ 5 \+ 2,5 kg|En cada lado: 20 \+ 10 \+ 2,5 kg|En cada lado/);
    await click(screen.getByTestId('vivo-hecha')); await esperar();
    if (screen.queryByTestId('vivo-terminar')) { await click(screen.getByTestId('vivo-terminar')); if (screen.queryByTestId('vivo-terminar')) await click(screen.getByTestId('vivo-terminar')); }
    await esperar();
    expect(texto()).toContain('Entreno terminado');
    expect(screen.getByTestId('vivo-records').textContent).toMatch(/85 kg/);
    const h = guardado().exercises[guardado().days[0].ids[0]].history;
    expect(h[h.length - 1].sets[0].weight).toBe(85);
  });
});
