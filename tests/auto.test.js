// Registro automático del entreno: qué se apunta solo, qué no y cómo se quita.
import { describe, expect, test } from 'vitest';
import { buildInitialState, migrateState } from '../src/state/migrate.js';
import { autoDe, avisosDeEntreno, cerrarDia, deducirSemana, diaDeLaFecha, porRevisar, marcarVistos, quitarEntreno, registroDe, revisarEntrenos, saltarEjercicio, sincronizarHoy } from '../src/utils/auto.js';
import { rachaSemanas, sesionesDe } from '../src/utils/entreno.js';
import { addDays, ymd } from '../src/utils/format.js';

const LUNES = new Date(2026, 10, 2, 19, 30); // lunes 2 de noviembre de 2026, 19:30
const K = ymd(LUNES);
const a = (d, h, m) => { const x = addDays(LUNES, d); x.setHours(h, m || 0, 0, 0); return x; };

function base(retoque) {
  const s = migrateState(buildInitialState());
  s.days[0].semana = 1; s.days[1].semana = 3;
  s.preferencias.auto = { ...autoDe(s), activo: true, sinTocar: true, hora: '22:00', desde: '2026-11-02', pausaHasta: null };
  if (retoque) retoque(s);
  return s;
}
const tocar = (s, id, k, sets) => ({ ...s, exercises: { ...s.exercises, [id]: { ...s.exercises[id], marcasHoy: { fecha: k, sets: sets || [0], pesos: [0] } } } });
const ids0 = (s) => s.days[0].ids.filter((id) => s.exercises[id]);

describe('al tocar pesos o repeticiones', () => {
  test('el día que toca, con un ejercicio basta: se guarda ese y el día queda en marcha', () => {
    const s = tocar(base(), ids0(base())[0], K);
    const r = revisarEntrenos(s, LUNES);
    expect(r.nuevo).toBe(true);
    expect(r.state.entrenosHechos[K]).toBe(s.days[0].id);
    expect(r.state.entrenosAuto[K]).toBe('tocado');
    expect(registroDe(r.state.exercises[ids0(s)[0]], K)).toBeTruthy();
    expect(registroDe(r.state.exercises[ids0(s)[1]], K)).toBeFalsy();
  });
  test('revisar dos veces no duplica ni cambia nada', () => {
    const r1 = revisarEntrenos(tocar(base(), ids0(base())[0], K), LUNES);
    const r2 = revisarEntrenos(r1.state, LUNES);
    expect(r2.state).toBe(r1.state);
  });
  test('si cambias el peso otra vez, se corrige el registro de hoy en vez de crear otro', () => {
    const id = ids0(base())[0];
    let s = revisarEntrenos(tocar(base(), id, K), LUNES).state;
    s = { ...s, exercises: { ...s.exercises, [id]: { ...s.exercises[id], currentSets: s.exercises[id].currentSets.map((x, i) => (i ? x : { ...x, weight: 77 })) } } };
    s = revisarEntrenos(s, LUNES).state;
    const hoy = s.exercises[id].history.filter((h) => !h.seed && ymd(new Date(h.date)) === K);
    expect(hoy).toHaveLength(1);
    expect(hoy[0].sets[0].weight).toBe(77);
  });
  test('un día sin entreno asignado hacen falta dos ejercicios (cambiar un peso en casa no cuenta)', () => {
    const k = ymd(a(1, 12)); const [e1, e2] = ids0(base());
    expect(sincronizarHoy(tocar(base(), e1, k), a(1, 12)).dayId).toBe(null);
    expect(sincronizarHoy(tocar(tocar(base(), e1, k), e2, k), a(1, 12)).dayId).toBe(base().days[0].id);
  });
  test('a tu hora se completa con lo que no tocaste, menos lo que marcaste como no hecho', () => {
    const [e1, e2, e3] = ids0(base());
    let s = revisarEntrenos(tocar(base(), e1, K), LUNES).state;
    s = saltarEjercicio(s, e2, K);
    s = revisarEntrenos(s, a(0, 22, 5)).state;
    expect(s.entrenosAuto[K]).toBe('cerrado');
    expect(registroDe(s.exercises[e2], K)).toBeFalsy();
    expect(registroDe(s.exercises[e3], K)).toBeTruthy();
  });
});

describe('sin tocar nada', () => {
  test('antes de tu hora no apunta; después, sí, con tus pesos, y sale para revisar', () => {
    const s = base();
    expect(revisarEntrenos(s, a(0, 21, 59)).state).toBe(s);
    const r = revisarEntrenos(s, a(0, 22, 0));
    expect(r.apuntados).toEqual([{ fecha: K, dayId: s.days[0].id, solo: true }]);
    ids0(s).forEach((id) => { const h = registroDe(r.state.exercises[id], K); if (h) expect(h.sets).toEqual(s.exercises[id].currentSets); });
    expect(porRevisar(r.state).map((x) => x.fecha)).toEqual([K]);
    expect(porRevisar(marcarVistos(r.state))).toHaveLength(0);
  });
  test('si no abres la app, apunta los días anteriores al volver', () => {
    const r = revisarEntrenos(base(), a(3, 9));
    expect(r.apuntados.map((x) => x.fecha)).toEqual([K, ymd(a(2, 9))]);
    expect(ymd(new Date(registroDe(r.state.exercises[ids0(base())[0]], K).date))).toBe(K);
  });
  test('no apunta días de antes de activarlo ni de antes de asignar el día', () => {
    expect(revisarEntrenos(base((s) => { s.preferencias.auto.desde = ymd(a(3, 9)); }), a(3, 9)).apuntados).toHaveLength(0);
    const r = revisarEntrenos(base((s) => { s.days[0].semanaDesde = ymd(a(1, 9)); }), a(3, 9));
    expect(r.apuntados.map((x) => x.fecha)).toEqual([ymd(a(2, 9))]);
  });
  test('en pausa, apagado o con «sin tocar» quitado no apunta nada', () => {
    [{ pausaHasta: '2026-12-01' }, { activo: false }, { sinTocar: false }].forEach((p) => {
      const s = base((x) => { Object.assign(x.preferencias.auto, p); });
      expect(revisarEntrenos(s, a(0, 23)).state).toBe(s);
    });
  });
  test('si ese día ya guardaste algo a mano no se mete', () => {
    const s = base((x) => { x.exercises[ids0(x)[0]].history.push({ date: LUNES.toISOString(), sets: x.exercises[ids0(x)[0]].currentSets }); });
    expect(revisarEntrenos(s, a(0, 23)).apuntados).toHaveLength(0);
  });
});

describe('«No fui»', () => {
  test('quita solo lo apuntado por la app, deja lo demás igual y no lo vuelve a apuntar', () => {
    const s = base();
    const q = quitarEntreno(revisarEntrenos(s, a(0, 23)).state, K);
    ids0(s).forEach((id) => expect(q.exercises[id].history).toEqual(s.exercises[id].history));
    expect(q.entrenosHechos[K]).toBeUndefined();
    expect(revisarEntrenos(q, a(0, 23, 30)).state).toBe(q);
    // y si al final sí fuiste, se puede apuntar
    expect(cerrarDia(q, K, s.days[0].id, a(0, 23, 40), 'cerrado').entrenosNo[K]).toBeUndefined();
  });
  test('un registro que guardaste a mano no se borra', () => {
    const id = ids0(base())[0];
    const mio = { date: LUNES.toISOString(), sets: [{ tipo: 'top', weight: 50, reps: 5 }] };
    const s = base((x) => { x.exercises[id].history.push(mio); });
    expect(quitarEntreno(cerrarDia(s, K, s.days[0].id, LUNES), K).exercises[id].history).toContainEqual(mio);
  });
});

test('cuenta para la racha igual que un entreno guardado a mano', () => {
  const s = base((x) => { x.days[1].semana = null; });
  const r = revisarEntrenos(s, a(0, 23)).state;
  expect(rachaSemanas(sesionesDe(r), 1, a(0, 23)).estaSemana).toBe(1);
});

test('la semana se deduce del historial solo si se repite', () => {
  const s = base((x) => { x.days.forEach((d) => { d.semana = null; }); x.entrenosHechos = { [ymd(a(-7, 9))]: x.days[0].id, [ymd(a(-14, 9))]: x.days[0].id, [ymd(a(-5, 9))]: x.days[1].id }; });
  expect(deducirSemana(s, LUNES)).toEqual({ [s.days[0].id]: 1 });
});

test('avisos: solo los días que toca, a tu hora, y ninguno si ya está hecho', () => {
  const s = base();
  const av = avisosDeEntreno(s, LUNES, 1);
  expect(av).toHaveLength(2);
  expect(new Date(av[0].at)).toEqual(a(0, 22));
  expect(av[0].extra).toEqual({ que: 'entreno', fecha: K, dayId: s.days[0].id });
  expect(avisosDeEntreno({ ...s, entrenosHechos: { [K]: s.days[0].id } }, LUNES, 1)).toHaveLength(1);
  expect(diaDeLaFecha(s, ymd(a(1, 9)))).toBeFalsy();
});

test('el cambio de hora de invierno no cambia el día apuntado', () => {
  const s = base((x) => { x.days[0].semana = 7; x.preferencias.auto.desde = '2026-10-20'; });
  const r = revisarEntrenos(s, new Date(2026, 9, 25, 23, 0));
  expect(r.apuntados.some((x) => x.fecha === '2026-10-25')).toBe(true);
});
