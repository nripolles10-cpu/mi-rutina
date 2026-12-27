// Cuatro meses de uso inventado, con cierres de la app, días sin abrirla y cambios de idea.
// Tras cada paso se guarda y se vuelve a cargar, y se comprueba que no se pierde ni se duplica nada.
import { expect, test } from 'vitest';
import { migrateState } from '../src/state/migrate.js';
import { avisosDeEntreno, cerrarDia, marcarVistos, quitarEntreno, revisarEntrenos, saltarEjercicio } from '../src/utils/auto.js';
import { confirmarComidas, quitarComidas, revisarComidas } from '../src/utils/comidaAuto.js';
import { addDays, ymd } from '../src/utils/format.js';
import { DEMO_V10 } from './datos/estado-v10.js';

function azar(n) { let x = n; return () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; }
const recargar = (s) => migrateState(JSON.parse(JSON.stringify(s)));
const amano = (s) => Object.keys(s.exercises).map((id) => [id, s.exercises[id].comentario, s.exercises[id].history.filter((h) => !h.auto)]);

test.each([1, 7, 42, 2026])('semilla %i', (semilla) => {
  const r = azar(semilla);
  let s = migrateState(DEMO_V10());
  s.days.slice(0, 3).forEach((d, i) => { d.semana = [1, 3, 5][i]; });
  const rec = s.comida.recetas[0].id;
  s.comida.plan = Object.fromEntries([0, 1, 2, 3, 4, 5, 6].map((d) => [d, { comida: [{ id: 'p' + d, recetaId: rec, raciones: 1 }] }]));
  const inicio = new Date(2026, 9, 19, 8, 0); // después de los registros a mano; cruza el cambio de hora y el de año
  s.preferencias.auto = { ...s.preferencias.auto, desde: ymd(inicio), pausaHasta: null };
  s.preferencias.comidaAuto = { activo: true, desde: ymd(inicio), dias: {} };
  const manual = JSON.stringify(amano(s)), diarioMio = JSON.stringify(s.comida.diario);
  const no = new Set();
  const paso = (t) => { s = recargar(revisarComidas(revisarEntrenos(s, t).state, t)); };
  for (let d = 0; d < 120; d++) {
    if (r() < 0.15) continue; // ese día no se abre la app
    const dia = addDays(inicio, d), k = ymd(dia);
    const a = (h) => { const x = new Date(dia); x.setHours(h, 10, 0, 0); return x; };
    paso(a(9));
    if (r() < 0.5) {
      const day = s.days[Math.floor(r() * s.days.length)];
      day.ids.filter((id) => s.exercises[id]).forEach((id) => {
        if (r() < 0.6) s = { ...s, exercises: { ...s.exercises, [id]: { ...s.exercises[id], marcasHoy: { fecha: k, sets: [0], pesos: [0] } } } };
        if (r() < 0.1) s = saltarEjercicio(s, id, k);
      });
      no.delete(k);
      paso(a(19));
    }
    if (r() < 0.15) { s = quitarEntreno(s, k); no.add(k); }
    if (r() < 0.05) { s = cerrarDia(s, k, s.days[0].id, a(20), 'cerrado'); no.delete(k); }
    if (r() < 0.3) s = confirmarComidas(marcarVistos(s), a(21));
    if (r() < 0.1) s = quitarComidas(s, ymd(addDays(dia, -1)));
    paso(a(23));
    const otra = recargar(s); paso(a(23)); expect(s).toEqual(otra); // repetir la revisión no cambia nada
    no.forEach((x) => expect(s.entrenosHechos[x]).toBeUndefined());
    avisosDeEntreno(s, a(12)).forEach((v) => { expect(v.at).toBeGreaterThan(a(12).getTime()); expect(s.entrenosHechos[v.extra.fecha]).toBeUndefined(); });
  }
  expect(amano(s)).toEqual(JSON.parse(manual)); // lo registrado a mano y los comentarios, intactos
  Object.entries(JSON.parse(diarioMio)).forEach(([k, l]) => expect(s.comida.diario[k]).toEqual(expect.arrayContaining(l)));
  Object.values(s.exercises).forEach((ex) => {
    const f = ex.history.filter((h) => h.auto).map((h) => ymd(new Date(h.date)));
    expect(new Set(f).size).toBe(f.length); // nunca dos registros del mismo día
    expect(f.slice().sort()).toEqual(f);
    f.forEach((k) => expect(s.entrenosHechos[k]).toBeTruthy());
  });
  expect(Object.keys(s.entrenosHechos).length).toBeGreaterThan(30);
});
