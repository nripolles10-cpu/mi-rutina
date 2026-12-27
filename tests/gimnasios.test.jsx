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
import { avisosDeEntreno, cambiarEntreno, cerrarDia, deducirSemana, diaDeLaFecha, revisarEntrenos } from '../src/utils/auto.js';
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
    // Mirar un gimnasio en Entreno no cambia dónde estás hoy
    expect(guardado().elegido).toBe(undefined);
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
