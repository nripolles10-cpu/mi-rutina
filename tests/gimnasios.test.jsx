// Dos gimnasios, cada uno con su rutina y sus pesos; imagen según el lado; sonido del descanso
import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, act, cleanup, within } from '@testing-library/react';
import { loadApp } from './loadApp.js';
import { irA } from './nav.js';
import { addDays, clone, ymd } from '../src/utils/format.js';
import { migrateState } from '../src/state/migrate.js';
import * as G from '../src/utils/gimnasios.js';
import * as C from '../src/utils/gimnasiosCambios.js';
import { avisosDeEntreno, cambiarEntreno, cambiarGimnasio, cerrarDia, deducirSemana, diaDeLaFecha, enOtroGimnasio, estaMontando, revisarEntrenos } from '../src/utils/auto.js';
import { anadirEjercicio } from '../src/utils/elegir.js';
import { applyImport, buildShareObject, decodeShare, encodeShare, validateShareObj } from '../src/utils/share.js';
import { buildCsv, buildTxt } from '../src/utils/exportar.js';
import { parseCsv, rowsToRutina } from '../src/utils/importar.js';
import { activeExerciseIds, weeklySets } from '../src/utils/training.js';
import { rachaSemanas, sesionesDe } from '../src/utils/entreno.js';
import { EJERCICIOS, ejercicioDe, imagenEjercicio } from '../src/data/ejercicios.js';
import { IMG_EJERCICIOS } from '../src/data/imagenes.js';
import { DURACION_DESCANSO, NOTAS_DESCANSO, TIMBRE_DESCANSO } from '../src/utils/campana.js';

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
const HOY = new Date(), HOYK = ymd(HOY);
const SEM = (d) => ((d.getDay() + 6) % 7) + 1;
const OTRO = (n) => ((SEM(HOY) - 1 + n) % 7) + 1; // el día de la semana de hoy + n

const ex = (name, w, extra) => ({ name, cat: 'pecho', comentario: '', currentSets: [{ type: 'normal', reps: 8, weight: w, drops: [] }, { type: 'normal', reps: 8, weight: w, drops: [] }], history: [], ...extra });
// Rutina de siempre: Empuje (hoy) y Tirón (mañana)
function base(retoque) {
  const s = A.buildInitialState();
  s.formulario = { ...s.formulario, nombre: 'Prueba', edad: 30, alturaCm: 178, sexo: 'M' };
  s.exercises = { press: ex('Press banca', 60), remo: ex('Remo con barra', 50, { cat: 'espalda' }) };
  s.days = [
    { id: 'd1', label: 'Empuje', equipo: '', nota: '', ids: ['press'], semana: SEM(HOY), semanaDesde: '2020-01-01' },
    { id: 'd2', label: 'Tirón', equipo: '', nota: '', ids: ['remo'], semana: OTRO(1), semanaDesde: '2020-01-01' },
  ];
  s.meta = { ...s.meta, activeDay: 'd1' };
  s.preferencias = { ...s.preferencias, auto: { activo: false } };
  const n = migrateState(s);
  return retoque ? retoque(n) || n : n;
}
// Con el segundo gimnasio: Torso (hoy) y Pierna (sin día fijo)
function dos(retoque) {
  const r = C.crearGimnasio(base(), { nombreActual: 'Centro', nombre: 'Norte', copiar: false });
  const [a, b] = r.state.gimnasios.map((g) => g.id);
  const s = clone(r.state);
  s.exercises.press2 = ex('Press banca', 45, { gym: b });
  s.exercises.hack = ex('Hack', 80, { gym: b, cat: 'cuadriceps' });
  s.days.push({ id: 'n1', label: 'Torso', equipo: '', nota: '', ids: ['press2'], semana: SEM(HOY), semanaDesde: '2020-01-01', gym: b }, { id: 'n2', label: 'Pierna', equipo: '', nota: '', ids: ['hack'], semana: null, gym: b });
  const n = migrateState(s);
  return { a, b, s: retoque ? retoque(n, a, b) || n : n };
}
async function montar(s) {
  localStorage.setItem(A.STORAGE_KEY, JSON.stringify(s));
  render(<A.App />); await tick();
}

describe('con un solo gimnasio no cambia nada', () => {
  test('ni se guarda nada nuevo ni se mira ningún gimnasio', () => {
    const s = base();
    ['gimnasios', 'elegido'].forEach((k) => expect(k in s).toBe(false));
    expect(s.days.some((d) => 'gym' in d)).toBe(false);
    expect(G.hayGimnasios(s)).toBe(false);
    expect(G.gimnasioDe(s, HOYK)).toBe(null);
    expect(G.diasDe(s, 'lo-que-sea')).toEqual(s.days);
    expect(diaDeLaFecha(s, HOYK).id).toBe('d1');
    expect(anadirEjercicio(s, 'd1', EJERCICIOS.find((e) => e.id === 'hack')).state.exercises.press).not.toHaveProperty('gym');
    expect(buildCsv(s)).not.toMatch(/Gimnasio/);
    expect(buildShareObject(s, {})).not.toHaveProperty('gimnasios');
  });
  test('un solo gimnasio guardado (o basura) se limpia al abrir', () => {
    const s = base();
    const x = migrateState({ ...clone(s), gimnasios: [{ id: 'g', nombre: 'Solo' }], elegido: { hoy: 1, '2026-01-01': { nada: 2 } }, days: clone(s.days).map((d) => ({ ...d, gym: 'g' })) });
    expect('gimnasios' in x).toBe(false); expect('elegido' in x).toBe(false);
    expect(x.days).toEqual(s.days);
  });
});

describe('añadir el segundo', () => {
  test('vacío: tu rutina, tus pesos y tu historial se quedan idénticos', () => {
    const s = base((n) => { n.exercises.press.history = [{ date: '2026-01-05T10:00:00.000Z', sets: clone(n.exercises.press.currentSets) }]; n.entrenosHechos = { '2026-01-05': 'd1' }; });
    const r = C.crearGimnasio(s, { nombreActual: ' Centro ', nombre: '', copiar: false });
    expect(r.state.gimnasios.map((g) => g.nombre)).toEqual(['Centro', 'Gimnasio B']);
    expect(r.state.exercises).toEqual(s.exercises);
    expect(r.state.entrenosHechos).toEqual(s.entrenosHechos);
    expect(r.state.days.map(({ gym, ...d }) => { expect(gym).toBe(r.state.gimnasios[0].id); return d; })).toEqual(s.days);
    expect(G.diasDe(r.state, r.id)).toEqual([]);
    expect(migrateState(clone(r.state))).toEqual(migrateState(clone(migrateState(clone(r.state)))));
  });
  test('copiado: mismos días y pesos, pero los ejercicios son otros y sin historial', () => {
    const s = base((n) => { n.exercises.press.history = [{ date: '2026-01-05T10:00:00.000Z', sets: clone(n.exercises.press.currentSets) }]; n.days[0].ids = ['press', 'remo']; n.days[0].alternos = [{ a: 'press', b: 'remo', activo: 'remo' }]; });
    const r = C.crearGimnasio(s, { nombre: 'Norte', copiar: true });
    const mios = G.diasDe(r.state, r.state.gimnasios[0].id), nuevos = G.diasDe(r.state, r.id);
    expect(nuevos.map((d) => [d.label, d.semana])).toEqual(mios.map((d) => [d.label, d.semana]));
    expect(nuevos.flatMap((d) => d.ids).some((id) => ['press', 'remo'].includes(id))).toBe(false);
    const p = r.state.exercises[nuevos[0].ids[0]];
    expect(p).toMatchObject({ name: 'Press banca', history: [], gym: r.id }); expect(p.currentSets[0].weight).toBe(60);
    expect(nuevos[0].alternos).toEqual([{ a: nuevos[0].ids[0], b: nuevos[0].ids[1], activo: nuevos[0].ids[1] }]);
    expect(nuevos[1].ids[0]).toBe(nuevos[0].ids[1]); // el mismo ejercicio en dos días sigue siendo uno
    expect(r.state.exercises.press.history.length).toBe(1);
    expect(migrateState(clone(r.state)).days.map((d) => d.semana)).toEqual(r.state.days.map((d) => d.semana));
  });
  test('hasta cuatro, renombrar y quitar', () => {
    let { s, a, b } = dos();
    s = C.renombrarGimnasio(s, b, 'Sur');
    expect(G.nombreGim(s, b)).toBe('Sur');
    let t = s;
    for (let i = 0; i < 4; i++) t = C.crearGimnasio(t, { nombre: 'X' + i }).state;
    expect(t.gimnasios.length).toBe(4);
    s = { ...s, entrenosHechos: { [HOYK]: 'n1' } };
    const q = C.quitarGimnasio(s, b);
    expect('gimnasios' in q).toBe(false);
    expect(q.days.map((d) => [d.id, 'gym' in d])).toEqual([['d1', false], ['d2', false]]);
    expect(q.exercises).toEqual(s.exercises); expect(q.entrenosHechos).toEqual(s.entrenosHechos); // no se pierde ningún registro
    const q2 = C.quitarGimnasio(s, a);
    expect(q2.days.map((d) => d.id)).toEqual(['n1', 'n2']); expect(q2.meta.activeDay).toBe('n1');
  });
});

describe('¿dónde entrenas hoy?', () => {
  test('lo elegido manda; si no, el único que tiene entreno ese día; si no, el último que usaste', () => {
    const { s, a, b } = dos();
    expect(G.gimnasioDe(s, HOYK)).toBe(a); // los dos tienen entreno hoy y nunca has usado ninguno: el primero
    const ayer = ymd(addDays(HOY, -1));
    expect(G.gimnasioDe({ ...s, entrenosHechos: { [ayer]: 'n1' } }, HOYK)).toBe(b);
    const el = C.elegirPara({ ...s, entrenosHechos: { [ayer]: 'n1' } }, HOYK, { gym: a });
    expect(G.gimnasioDe(el, HOYK)).toBe(a); expect(diaDeLaFecha(el, HOYK).id).toBe('d1');
    const man = ymd(addDays(HOY, 1)); // mañana solo hay entreno en el primero
    expect(G.gimnasioDe({ ...s, entrenosHechos: { [ayer]: 'n1' } }, man)).toBe(a);
    const dia = C.elegirPara(s, HOYK, { gym: b, dia: 'n2' });
    expect(diaDeLaFecha(dia, HOYK).id).toBe('n2'); expect(G.gimnasioDe(dia, HOYK)).toBe(b);
    expect('elegido' in C.elegirPara(dia, HOYK, null)).toBe(false);
    expect(diaDeLaFecha(C.elegirPara(s, HOYK, { gym: b, dia: 'ya-no-existe' }), HOYK).id).toBe('n1'); // día borrado: el que toca allí
  });
  test('el entreno que se apunta solo es el del gimnasio elegido y no toca los pesos del otro', () => {
    let { s, b } = dos((n) => { n.preferencias.auto = { activo: true, sinTocar: true, hora: '00:00', aviso: true, desde: HOYK, pausaHasta: null }; });
    s = C.elegirPara(s, HOYK, { gym: b });
    const r = revisarEntrenos(s, new Date());
    expect(r.state.entrenosHechos[HOYK]).toBe('n1');
    expect(r.state.exercises.press2.history.length).toBe(1);
    expect(r.state.exercises.press.history).toEqual([]);
    const av = avisosDeEntreno({ ...s, preferencias: { ...s.preferencias, auto: { ...s.preferencias.auto, hora: '23:59' } } }, new Date(new Date().setHours(9, 0, 0, 0)), 2);
    expect(av[0].body).toMatch(/^Norte\. /);
  });
  test('«Hice otro entreno»: se quita lo apuntado del anterior y se apunta el bueno', () => {
    const { s } = dos();
    const uno = cerrarDia(s, HOYK, 'd1', new Date(), 'cerrado');
    expect(uno.exercises.press.history.length).toBe(1);
    const otro = cambiarEntreno(uno, HOYK, 'n1', new Date());
    expect(otro.entrenosHechos[HOYK]).toBe('n1');
    expect(otro.exercises.press.history).toEqual([]);
    expect(otro.exercises.press2.history.length).toBe(1);
    expect(sesionesDe(otro).filter((x) => x.fecha === HOYK).length).toBe(1);
  });
  test('la racha cuenta los entrenos de los dos gimnasios', () => {
    const { s } = dos();
    const lunes = addDays(HOY, 1 - SEM(HOY));
    const k = (n) => ymd(addDays(lunes, n));
    const h = { ...s, entrenosHechos: { [k(-7)]: 'd1', [k(-5)]: 'n1', [k(-4)]: 'n2' } };
    expect(rachaSemanas(sesionesDe(h), 3, HOY)).toEqual(rachaSemanas(sesionesDe({ ...s, entrenosHechos: { [k(-7)]: 'd1', [k(-5)]: 'd1', [k(-4)]: 'd2' } }), 3, HOY));
  });
  test('los días de la semana se deducen por gimnasio: el mismo día puede ser de los dos', () => {
    const { s } = dos((n) => {
      n.days.forEach((d) => { d.semana = null; });
      n.entrenosHechos = {};
      [7, 14, 21, 28].forEach((x, i) => { n.entrenosHechos[ymd(addDays(HOY, -x))] = i % 2 ? 'd1' : 'n1'; });
    });
    const d = deducirSemana(s, HOY);
    expect(d.d1).toBe(SEM(HOY)); expect(d.n1).toBe(SEM(HOY));
  });
});

describe('cambiar de gimnasio hoy', () => {
  const marca = (s, id, que) => { s.exercises[id].marcasHoy = { fecha: HOYK, sets: [], pesos: [], ...que }; };
  test('en el que has elegido y sin nada puesto hoy, se propone el siguiente al último que hiciste allí; no se apunta solo', () => {
    const { s, a, b } = dos((n) => { n.days.find((d) => d.id === 'n1').semana = null; });
    expect(G.diaPropuesto(s, HOYK)).toBe(null); // hoy toca Empuje en Centro
    const en = C.elegirPara(s, HOYK, { gym: b });
    expect(diaDeLaFecha(en, HOYK)).toBe(null); expect(G.diaPropuesto(en, HOYK).id).toBe('n1');
    const ayer = ymd(addDays(HOY, -1)), antes = ymd(addDays(HOY, -3));
    expect(G.diaPropuesto({ ...en, entrenosHechos: { [antes]: 'n1', [ayer]: 'd1' } }, HOYK).id).toBe('n2');
    expect(G.diaPropuesto({ ...en, entrenosHechos: { [ayer]: 'n2' } }, HOYK).id).toBe('n1');
    // Con días puestos, el descanso es descanso mientras no digas que vas
    const libre = { ...s, days: s.days.map((d) => (d.id === 'd1' ? { ...d, semana: OTRO(2) } : d)) };
    expect(G.gimnasioDe(libre, HOYK)).toBe(a); expect(G.diaPropuesto(libre, HOYK)).toBe(null);
    expect(G.diaPropuesto(C.elegirPara(libre, HOYK, { gym: a }), HOYK).id).toBe('d1');
    expect(G.diaPropuesto(base(), HOYK)).toBe(null);
    const auto = { ...en, preferencias: { ...en.preferencias, auto: { activo: true, sinTocar: true, hora: '00:00', aviso: true, desde: HOYK, pausaHasta: null } } };
    expect(revisarEntrenos(auto, new Date()).state.entrenosHechos || {}).toEqual({});
  });
  test('con un entreno a medias en el otro: deja de contar hoy, sin perder los pesos ni lo guardado a mano', () => {
    let { s, b } = dos((n) => {
      n.preferencias.auto = { activo: true, sinTocar: false, hora: '23:59', aviso: false, desde: HOYK, pausaHasta: null };
      n.exercises.press.currentSets[0].weight = 65; marca(n, 'press', { sets: [0], pesos: [0] });
      n.exercises.remo.history = [{ date: new Date().toISOString(), sets: clone(n.exercises.remo.currentSets) }];
    });
    s = revisarEntrenos(s, new Date()).state;
    expect(s.entrenosHechos[HOYK]).toBe('d1'); expect(s.exercises.press.history.length).toBe(1);
    expect(enOtroGimnasio(s, HOYK, b)).toMatchObject({ day: { id: 'd1' }, hecho: false, ejercicios: 1 });
    const c = cambiarGimnasio(s, HOYK, b);
    expect(c.entrenosHechos[HOYK]).toBe(undefined); expect(c.entrenosAuto[HOYK]).toBe(undefined);
    expect(G.gimnasioDe(c, HOYK)).toBe(b); expect(diaDeLaFecha(c, HOYK).id).toBe('n1');
    expect(c.exercises.press.history).toEqual([]); expect(c.exercises.press.currentSets[0].weight).toBe(65);
    expect(c.exercises.remo.history.length).toBe(1); // guardado a mano: no se toca
    expect(revisarEntrenos(c, new Date()).state.entrenosHechos[HOYK]).toBe(undefined); // no vuelve solo al de antes
    // Ya hecho: no cambia nada (se corrige con «Hice otro entreno»)
    const hecho = cerrarDia(s, HOYK, 'd1', new Date(), 'cerrado');
    expect(cambiarGimnasio(hecho, HOYK, b)).toBe(hecho);
  });
  test('montar la rutina con el candado abierto no es entrenar', () => {
    const { s } = dos((n) => { n.exercises.press.history = [{ date: '2026-01-05T10:00:00.000Z', sets: clone(n.exercises.press.currentSets) }]; n.exercises.press2.history = clone(n.exercises.press.history); });
    const abierto = { ...s, meta: { ...s.meta, editMode: true } };
    expect(estaMontando(s, 'hack', HOYK)).toBe(false); // candado cerrado: cuenta
    expect(estaMontando(abierto, 'hack', HOYK)).toBe(true); // nunca lo has hecho
    expect(estaMontando(abierto, 'press', HOYK)).toBe(false); // el tuyo, en el gimnasio de hoy
    expect(estaMontando(abierto, 'press2', HOYK)).toBe(true); // de otro gimnasio
    expect(estaMontando({ ...abierto, entrenosHechos: { [HOYK]: 'n2' } }, 'hack', HOYK)).toBe(false); // ya estás haciendo ese día
  });
});

describe('cada gimnasio, sus pesos', () => {
  test('al añadir un ejercicio que ya tienes en el otro, entra uno nuevo; si era de aquí, vuelve el tuyo', () => {
    const { s, a, b } = dos();
    const press = ejercicioDe('Press banca');
    const sin = { ...s, days: s.days.map((d) => (d.id === 'd1' ? { ...d, ids: [] } : d)) }; // lo quitas de Centro
    const enNorte = anadirEjercicio(sin, 'n2', press);
    const nuevo = enNorte.state.days.find((d) => d.id === 'n2').ids.slice(-1)[0];
    expect(nuevo).not.toBe('press'); expect(enNorte.state.exercises[nuevo].gym).toBe(b);
    const enCentro = anadirEjercicio(sin, 'd2', press);
    expect(enCentro.state.days.find((d) => d.id === 'd2').ids).toContain('press');
    expect(G.gimDe(s, s.exercises.press)).toBe(a);
  });
  test('las series por semana son de un gimnasio, no la suma', () => {
    const { s, a, b } = dos();
    expect(activeExerciseIds(s).sort()).toEqual(['hack', 'press', 'press2', 'remo']);
    expect(activeExerciseIds(s, b).sort()).toEqual(['hack', 'press2']);
    expect(weeklySets(s)).toEqual(weeklySets(s, a));
    expect(weeklySets(s, b).pecho).toBe(2); expect(weeklySets(s, b).espalda || 0).toBe(0);
  });
});

describe('copias, compartir y archivos', () => {
  test('la copia completa lleva los dos gimnasios y lo elegido; vuelve igual', () => {
    const { s, b } = dos((n, a, g) => C.elegirPara(n, HOYK, { gym: g }));
    const o = decodeShare(encodeShare(buildShareObject(s, { todo: true, historial: true })));
    const obj = o.obj || o;
    expect(validateShareObj(obj)).toBeTruthy();
    const v = applyImport(base(), obj, 'todo');
    expect(v.gimnasios).toEqual(s.gimnasios); expect(v.elegido).toEqual(s.elegido);
    expect(v.days.map((d) => [d.id, d.gym, d.semana])).toEqual(s.days.map((d) => [d.id, d.gym, d.semana]));
    expect(G.gimnasioDe(v, HOYK)).toBe(b);
    // Copia JSON de la app
    expect(migrateState(JSON.parse(JSON.stringify(s)))).toEqual(s);
  });
  test('una rutina suelta se pone en un gimnasio y no toca el otro', () => {
    const { s, a, b } = dos();
    const suelta = buildShareObject(base(), {}); // trae los mismos ids que Centro
    const v = applyImport(s, suelta, 'rutina', b);
    expect(G.diasDe(v, a).map((d) => d.id)).toEqual(['d1', 'd2']);
    expect(v.exercises.press).toEqual(s.exercises.press);
    const enB = G.diasDe(v, b);
    expect(enB.map((d) => d.label)).toEqual(['Empuje', 'Tirón']);
    expect(enB.flatMap((d) => d.ids).some((id) => ['press', 'remo'].includes(id))).toBe(false);
    expect(new Set(v.days.map((d) => d.id)).size).toBe(v.days.length);
  });
  test('CSV y texto dicen el gimnasio, y el CSV vuelve a entrar con sus dos rutinas', () => {
    const { s } = dos();
    expect(buildTxt(s)).toMatch(/CENTRO/); expect(buildTxt(s)).toMatch(/NORTE/);
    const r = rowsToRutina(parseCsv(buildCsv(s)), s);
    expect(r.ok).toBe(true); expect(r.resumen).toMatch(/2 gimnasios/);
    const v = applyImport(s, r.obj, 'rutina');
    expect(v.gimnasios.map((g) => g.nombre)).toEqual(['Centro', 'Norte']);
    expect(v.days.map((d) => [d.label, G.nombreGim(v, d.gym)])).toEqual([['Empuje', 'Centro'], ['Tirón', 'Centro'], ['Torso', 'Norte'], ['Pierna', 'Norte']]);
    const w = (lab) => v.exercises[v.days.find((d) => d.label === lab).ids[0]].currentSets[0].weight;
    expect([w('Empuje'), w('Torso')]).toEqual([60, 45]);
  });
});

describe('en pantalla', () => {
  test('de un gimnasio a dos: nombres, rutina propia y elegir en Hoy', async () => {
    await montar(base());
    expect(screen.queryByTestId('hoy-gimnasios')).toBe(null);
    fireEvent.click(Array.from(document.querySelectorAll('nav button')).find((b) => b.textContent === 'Entreno')); await tick();
    await click(screen.getByTestId('anadir-gimnasio'));
    fireEvent.change(screen.getByLabelText('Nombre del gimnasio de ahora'), { target: { value: 'Centro' } });
    fireEvent.change(screen.getByLabelText('Nombre del gimnasio nuevo'), { target: { value: 'Norte' } });
    await click(screen.getByRole('radio', { name: /Copiada/ }));
    await click(screen.getByRole('button', { name: 'Crear gimnasio' })); await esperar();
    expect(guardado().gimnasios.map((g) => g.nombre)).toEqual(['Centro', 'Norte']);
    const sel = screen.getByTestId('rutina-gimnasios');
    expect(within(sel).getByRole('radio', { name: 'Norte' }).getAttribute('aria-checked')).toBe('true'); // se queda viendo el nuevo
    const tarjetas = () => Array.from(document.querySelectorAll('[role="button"][data-testid^="dia-"]')).map((x) => x.getAttribute('data-testid').slice(4));
    const delNuevo = tarjetas(); expect(delNuevo.length).toBe(2); expect(delNuevo).not.toContain('d1');
    await click(within(sel).getByRole('radio', { name: 'Centro' }));
    expect(tarjetas()).toEqual(['d1', 'd2']);
    expect(guardado().elegido).toBe(undefined); // Centro ya era el de hoy
    await irA('Hoy');
    expect(screen.getByTestId('hero-entreno').textContent).toMatch(/Empuje/);
    await click(within(screen.getByTestId('hoy-gimnasios')).getByRole('radio', { name: 'Norte' })); await esperar();
    expect(guardado().elegido[HOYK].gym).toBe(guardado().gimnasios[1].id);
    expect(screen.getByTestId('hero-entreno').textContent).toMatch(/Empuje/); // la copia tiene el mismo día
    // Otro entreno de cualquiera de los dos
    await click(screen.getByTestId('otro-entreno'));
    const lista = screen.getByTestId('lista-entrenos');
    expect(lista.textContent).toMatch(/Centro/); expect(lista.textContent).toMatch(/Norte/);
    await click(within(lista).getAllByRole('button', { name: /^Tirón/ })[0]); await esperar();
    expect(guardado().elegido[HOYK].dia).toBe('d2');
    expect(screen.getByTestId('hero-entreno').textContent).toMatch(/Tirón/);
  });
  const entreno = () => click(Array.from(document.querySelectorAll('nav button')).find((b) => b.textContent === 'Entreno'));
  const toca = (testid, nombre) => click(within(screen.getByTestId(testid)).getByRole('radio', { name: nombre }));
  test('tocar un gimnasio en Entreno cambia Hoy, con tres gimnasios; el lápiz solo con el candado', async () => {
    const { s } = dos();
    const r = C.crearGimnasio(s, { nombre: 'Playa' });
    const p = r.id;
    r.state.exercises.dom = ex('Dominadas', 10, { gym: p, cat: 'espalda' });
    r.state.days.push({ id: 'p1', label: 'Espalda', equipo: '', nota: '', ids: ['dom'], semana: null, gym: p }, { id: 'p2', label: 'Hombro', equipo: '', nota: '', ids: ['dom'], semana: null, gym: p });
    await montar(migrateState(r.state));
    expect(screen.getByTestId('hero-entreno').textContent).toMatch(/Empuje/);
    await entreno();
    expect(screen.queryByRole('button', { name: 'Nombres de los gimnasios' })).toBe(null);
    expect(screen.queryByTestId('hoy-aqui')).toBe(null);
    await toca('rutina-gimnasios', 'Norte');
    expect(screen.getByTestId('dia-n1').textContent).toMatch(/, hoy/);
    await irA('Hoy');
    expect(within(screen.getByTestId('hoy-gimnasios')).getByRole('radio', { name: 'Norte' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByTestId('hero-entreno').textContent).toMatch(/Hoy tocaTorso/);
    // El tercero no tiene días de la semana: propone el primero y se puede cambiar
    await entreno(); await toca('rutina-gimnasios', 'Playa'); await irA('Hoy');
    expect(screen.getByTestId('hero-entreno').textContent).toMatch(/Te propongoEspalda/);
    await click(screen.getByTestId('otro-entreno'));
    await click(within(screen.getByTestId('lista-entrenos')).getByRole('button', { name: /^Hombro/ })); await esperar();
    expect(guardado().elegido[HOYK]).toEqual({ gym: p, dia: 'p2' });
    expect(screen.getByTestId('hero-entreno').textContent).toMatch(/Hoy tocaHombro/);
    // Con el candado abierto: el lápiz, y añadir otro gimnasio abajo del todo
    await entreno();
    await click(screen.getByRole('button', { name: 'Desbloquear edición' }));
    expect(screen.getByRole('button', { name: 'Nombres de los gimnasios' })).toBeTruthy();
    expect(screen.getByTestId('anadir-gimnasio').textContent).toMatch(/gimnasio más/);
    expect(document.body.textContent).not.toMatch(/Rellenar objetivos/);
  });
  test('con el entreno a medias o ya hecho, en Entreno se mira sin tocar nada y en Hoy se puede cambiar', async () => {
    const { s, a, b } = dos((n) => { n.preferencias.auto = { activo: true, sinTocar: false, hora: '23:59', aviso: false, desde: HOYK, pausaHasta: null }; n.exercises.press.marcasHoy = { fecha: HOYK, sets: [0], pesos: [0] }; });
    await montar(revisarEntrenos(s, new Date()).state);
    await entreno(); await toca('rutina-gimnasios', 'Norte');
    expect(screen.getByTestId('hoy-en-otro').textContent).toMatch(/Hoy llevas a medias Empuje en Centro/);
    await esperar(); expect(guardado().entrenosHechos[HOYK]).toBe('d1');
    await irA('Hoy');
    expect(screen.getByTestId('hero-entreno').textContent).toMatch(/Empuje/);
    await toca('hoy-gimnasios', 'Norte');
    expect(document.body.textContent).toMatch(/Ya has empezado Empuje en Centro \(1 ejercicio\)/);
    await click(screen.getByRole('button', { name: 'Sí, cambiar' })); await esperar();
    expect(screen.getByTestId('hero-entreno').textContent).toMatch(/Hoy tocaTorso/);
    expect(guardado().elegido[HOYK]).toEqual({ gym: b }); expect(guardado().entrenosHechos[HOYK]).toBe(undefined);
    // Deshacer lo deja como estaba
    await click(screen.getByRole('button', { name: /Deshacer/ })); await esperar();
    expect(guardado().entrenosHechos[HOYK]).toBe('d1'); expect(guardado().exercises.press.history.length).toBe(1);
    // Hecho en Centro, pero fue en Norte
    cleanup(); await montar(cerrarDia(guardado(), HOYK, 'd1', new Date(), 'cerrado'));
    expect(G.gimnasioDe(guardado(), HOYK)).toBe(a);
    await toca('hoy-gimnasios', 'Norte');
    const lista = screen.getByTestId('lista-entrenos');
    expect(lista.textContent).toMatch(/Torso/); expect(lista.textContent).not.toMatch(/Empuje/);
    await click(within(lista).getByRole('button', { name: /^Torso/ })); await esperar();
    expect(guardado().entrenosHechos[HOYK]).toBe('n1'); expect(guardado().exercises.press.history).toEqual([]);
  });
  test('gimnasio nuevo de principio a fin: crear el día, sus ejercicios y pesos, elegirlo en Entreno y empezar en Hoy', async () => {
    await montar(base((n) => { n.preferencias.auto = { activo: true, sinTocar: false, hora: '23:59', aviso: false, desde: HOYK, pausaHasta: null }; }));
    await entreno(); await click(screen.getByTestId('anadir-gimnasio'));
    fireEvent.change(screen.getByLabelText('Nombre del gimnasio de ahora'), { target: { value: 'Centro' } });
    fireEvent.change(screen.getByLabelText('Nombre del gimnasio nuevo'), { target: { value: 'Norte' } });
    await click(screen.getByRole('button', { name: 'Crear gimnasio' }));
    await click(screen.getByText(/Crear un día nuevo/));
    fireEvent.change(screen.getByPlaceholderText('ej. Brazo y hombro'), { target: { value: 'Pierna' } });
    await click(screen.getByRole('button', { name: 'Crear día' }));
    await click(document.querySelector('[role="button"][data-testid^="dia-"]'));
    for (const n of ['Sentadilla hack', 'Prensa inclinada']) { await click(screen.getByText(/Añadir ejercicio a este día/)); fireEvent.change(screen.getByLabelText('Buscar ejercicio'), { target: { value: n } }); await click(document.querySelector('[data-ejercicio]')); }
    for (const n of ['Sentadilla hack', 'Prensa inclinada']) await click(screen.getByText(n));
    Array.from(document.querySelectorAll('input')).filter((i) => i.placeholder === 'kg' || i.getAttribute('aria-label') === 'kg').forEach((i) => { fireEvent.change(i, { target: { value: '80' } }); fireEvent.blur(i); });
    Array.from(document.querySelectorAll('input')).filter((i) => /rep/i.test(i.placeholder + i.getAttribute('aria-label'))).forEach((i) => { fireEvent.change(i, { target: { value: '10' } }); fireEvent.blur(i); });
    await act(async () => { await new Promise((r) => setTimeout(r, 1900)); });
    const g = guardado(), dia = g.days.find((d) => d.label === 'Pierna');
    expect(dia.ids.every((id) => g.exercises[id].currentSets.some((x) => x.weight === 80))).toBe(true); // los pesos se guardan
    expect((g.entrenosHechos || {})[HOYK]).toBe(undefined); // y montarla no se apunta como entreno
    await click(screen.getByTestId('volver-dias'));
    await click(screen.getByTestId('hoy-aqui')); // recién creado: Hoy seguía en Centro
    await irA('Hoy');
    expect(screen.getByTestId('hero-entreno').textContent).toMatch(/Te propongoPierna/);
    // Al hacer la primera serie ya es el entreno de hoy
    await click(screen.getByRole('button', { name: 'Empezar' })); await click(screen.getByRole('button', { name: /Serie hecha/ }));
    await act(async () => { await new Promise((r) => setTimeout(r, 1900)); });
    expect(guardado().entrenosHechos[HOYK]).toBe(dia.id);
  });
  test('gimnasio sin rutina: Hoy lo dice y lleva a montarla; renombrar y quitar', async () => {
    const r = C.crearGimnasio(base(), { nombreActual: 'Centro', nombre: 'Norte' });
    await montar(r.state);
    await click(within(screen.getByTestId('hoy-gimnasios')).getByRole('radio', { name: 'Norte' }));
    expect(screen.getByTestId('hero-descanso').textContent).toMatch(/Falta la rutina de Norte/);
    await click(screen.getByRole('button', { name: 'Montarla' }));
    expect(screen.getByTestId('gimnasio-vacio')).toBeTruthy();
    await click(screen.getByRole('button', { name: 'Nombres de los gimnasios' }));
    fireEvent.change(screen.getByLabelText('Nombre del gimnasio 2'), { target: { value: 'Playa' } }); await esperar();
    expect(guardado().gimnasios[1].nombre).toBe('Playa');
    await click(screen.getByRole('button', { name: 'Quitar Playa' }));
    await click(screen.getByRole('button', { name: 'Quitar gimnasio' })); await esperar();
    expect('gimnasios' in guardado()).toBe(false);
    expect(guardado().days.map((d) => d.id)).toEqual(['d1', 'd2']);
  });
  test('todas las pantallas se abren con dos gimnasios', async () => {
    const { s } = dos();
    await montar(s);
    for (const p of ['Hoy', 'Rutina', 'Cardio', 'Comida', 'Progreso', 'Diana', '1RM', 'Discos', 'Suplementos']) { await irA(p); expect(document.body.textContent.length, p).toBeGreaterThan(80); }
  });
});

describe('imagen según una pierna o las dos', () => {
  const img = (name, lado) => imagenEjercicio('x', { name, ...(lado ? { lado } : {}) });
  test('cambia al ponerlo unilateral o bilateral, y si no has dicho nada se queda la del ejercicio', () => {
    const de = (id) => IMG_EJERCICIOS[id], n = (id) => EJERCICIOS.find((e) => e.id === id).nombre;
    [['prensaInclinada', 'prensaIncUni'], ['hack', 'hackUni'], ['femoralSentadoA', 'femoralSentUni'], ['curlPolea', 'curlPoleaUni'], ['jalonAncho', 'jalonPecho'], ['elevLat', 'elevLatUni']].forEach(([dosL, uno]) => {
      expect(img(n(dosL), 'unilateral'), dosL).toBe(de(uno)); expect(img(n(uno), 'bilateral'), uno).toBe(de(dosL));
      expect(img(n(dosL)), dosL).toBe(de(dosL)); expect(img(n(uno)), uno).toBe(de(uno));
      expect(img(n(dosL), 'bilateral'), dosL).toBe(de(dosL)); expect(img(n(uno), 'unilateral'), uno).toBe(de(uno));
    });
    expect(img('Prensa de placas', 'unilateral')).toBe(de('prensaPlacas')); expect(img('Prensa de placas', 'bilateral')).toBe(de('prensaHoriz'));
    expect(img('Sentadilla búlgara', 'bilateral')).toBe(de('bulgara')); // sin pareja: la suya
  });
  test('dragon flag, en abdominales', () => {
    expect(ejercicioDe('Dragon flag')).toMatchObject({ id: 'dragonFlag', cat: 'core' });
  });
});

describe('sonido del descanso', () => {
  test('las notas caben en lo que dura', () => {
    const cola = Math.max(...TIMBRE_DESCANSO.map((x) => x[2]));
    NOTAS_DESCANSO.forEach(([f, t, v]) => { expect(f).toBeGreaterThan(400); expect(v).toBeLessThanOrEqual(1); expect(t + cola).toBeLessThan(DURACION_DESCANSO); });
  });
});
