// Pruebas de interfaz: monta la app real en un navegador simulado (jsdom), recorre pestañas,
// ventanas y flujos, y falla si React o la app escriben cualquier error en consola
// o si aparece "undefined" / "NaN" / "Infinity" en pantalla.
import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, act, within, cleanup } from '@testing-library/react';
import { loadApp } from './loadApp.js';
import { ajustes, comida, desbloquear, entrarDia, irA } from './nav.js';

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
  vi.useRealTimers();
  expect(errores, 'errores de consola:\n' + errores.join('\n')).toEqual([]);
});

const tick = () => act(async () => {});
async function click(el) { fireEvent.click(el); await tick(); }
async function type(el, value) { fireEvent.change(el, { target: { value } }); await tick(); }
const btn = (name) => screen.getByRole('button', { name });
const texto = () => document.body.textContent;
function sinBasura() { expect(texto()).not.toMatch(/undefined|NaN|Infinity|\[object Object\]/); }
// Primera vez sin datos: la app pide tu nombre (Bienvenida). Los tests van con un nombre ya puesto.
async function montar(retoque) {
  if (!localStorage.getItem(A.STORAGE_KEY)) { const s = A.buildInitialState(); s.formulario.nombre = 'Prueba'; if (retoque) retoque(s); localStorage.setItem(A.STORAGE_KEY, JSON.stringify(s)); }
  const r = render(<A.App />); await tick(); await entrarDia(); return r;
}
async function tab(nombre) { await irA(nombre); sinBasura(); } // la barra inferior es lo último
const guardado = () => JSON.parse(localStorage.getItem(A.STORAGE_KEY));
async function flush() { act(() => { document.dispatchEvent(new Event('visibilitychange')); window.dispatchEvent(new Event('pagehide')); }); }

describe('arranque y pestañas', () => {
  test('todas las pestañas se pintan sin errores ni textos rotos', async () => {
    await montar();
    expect(screen.getByText('Pierna A')).toBeTruthy();
    for (const t of ['Cardio', 'Progreso', 'Diana', 'Comida', 'Suplementos', '1RM', 'Discos', 'Glosario', 'Rutina']) await tab(t);
    // secciones de Comida
    await tab('Comida');
    for (const s of ['Recetas', 'Semana', 'Compra', 'Objetivo', 'Hoy']) { await comida(s); sinBasura(); }
    // Diana: vista de detrás
    await tab('Diana');
    await click(screen.getByText('Detrás'));
    sinBasura();
    // Ajustes
    await click(screen.getByTitle('Ajustes'));
    expect(screen.getByText('Ajustes')).toBeTruthy();
    sinBasura();
  });

  test('el carrusel de días avanza y vuelve', async () => {
    await montar();
    await click(screen.getByLabelText('Día siguiente'));
    expect(screen.getByText('Pecho, hombro y bíceps')).toBeTruthy();
    await click(screen.getByLabelText('Día anterior'));
    await click(screen.getByLabelText('Día anterior'));
    expect(screen.getByText('Abs y músculos +')).toBeTruthy();
  });
});

describe('rutina', () => {
  test('modo edición: crear ejercicio, series de cada tipo, coma decimal, y se guarda solo', async () => {
    const ini = A.buildInitialState(); ini.days[0].semana = ((new Date().getDay() + 6) % 7) + 1;
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(ini));
    await montar();
    await desbloquear();
    await click(screen.getByText('Añadir ejercicio a este día'));
    await click(screen.getByText(/Crear uno que no está/));
    await type(screen.getByPlaceholderText('ej. Press militar'), 'Press de prueba');
    await click(screen.getAllByText('Pectoral medio/inferior').find((el) => el.tagName === 'BUTTON'));
    await click(btn('Añadir ejercicio'));
    // abrir la tarjeta nueva
    await click(screen.getByText('Press de prueba'));
    const card = screen.getByText('Press de prueba').closest('.card');
    // escribir peso con coma en la serie 1
    const pesos = within(card).getAllByPlaceholderText('kg');
    await type(pesos[0], '102,5');
    await type(within(card).getAllByPlaceholderText('reps')[0], '8');
    let st = A.migrateState(guardado());
    await flush();
    const id = Object.keys(guardado().exercises).find((k) => guardado().exercises[k].name === 'Press de prueba');
    expect(guardado().exercises[id].currentSets[0].weight).toBe(102.5);
    expect(guardado().exercises[id].currentSets[0].reps).toBe(8);
    // añadir serie y cambiarla a rest-pause y luego a dropset
    await click(within(card).getByText('Añadir serie'));
    const selects = card.querySelectorAll('select.set-select');
    expect(selects.length).toBe(3);
    fireEvent.change(selects[2], { target: { value: 'rp' } }); await tick();
    expect(within(card).getByText('Tanda 3')).toBeTruthy();
    await click(within(card).getByTitle('Más tandas'));
    expect(within(card).getByText('Tanda 4')).toBeTruthy();
    fireEvent.change(card.querySelectorAll('select.set-select')[2], { target: { value: 'drop' } }); await tick();
    expect(within(card).getByText('Descenso 1')).toBeTruthy();
    await click(within(card).getByText('Añadir descenso'));
    expect(within(card).getByText('Descenso 2')).toBeTruthy();
    fireEvent.change(card.querySelectorAll('select.set-select')[2], { target: { value: 'warm' } }); await tick();
    // las repeticiones pasan a azul al salir del campo; guardar exige que todas las series estén en azul
    for (const r of within(card).queryAllByPlaceholderText('reps')) { if (!r.value) await type(r, '8'); fireEvent.blur(r); await tick(); }
    // se guarda solo, sin pulsar nada
    await flush();
    expect(within(card).getByText('Guardado hoy ✓')).toBeTruthy();
    expect(guardado().exercises[id].history).toHaveLength(1);
    await click(within(card).getByText('Objetivo y cuándo subir'));
    // sugerir objetivo (+12,5 % de 102,5 = 115,5)
    await click(within(card).getByText(/Sugerir objetivo/));
    expect(within(card).getAllByText(/115,5 kg \(sugerido/).length).toBeGreaterThan(0);
    sinBasura();
    void st;
  });

  test('ya no hay botones de deshacer ni rehacer (lo pidió el dueño) y borrar pide confirmación', async () => {
    await montar();
    expect(screen.queryByTitle('Deshacer')).toBeNull();
    expect(screen.queryByTitle('Rehacer')).toBeNull();
    await desbloquear();
    await click(screen.getByText('Eliminar este día'));
    expect(texto()).toMatch(/No se puede deshacer/);
    await click(btn('Cancelar'));
    await flush();
    expect(guardado().days.length).toBe(5);
  });

  test('el trofeo 🏆 muestra el peso de la serie 1 del ÚLTIMO registro (aunque sea menor), y se actualiza al guardar', async () => {
    const st = A.buildInitialState();
    st.exercises.gemelo.history = [
      { date: '2026-10-01T10:00:00.000Z', sets: [{ tipo: 'top', reps: 7, weight: 110 }] },
      { date: '2026-10-08T10:00:00.000Z', sets: [{ tipo: 'top', reps: 7, weight: 100 }] },
    ];
    st.exercises.gemelo.currentSets[0].weight = 97.5;
    st.days[0].semana = ((new Date().getDay() + 6) % 7) + 1;
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(st));
    await montar();
    const card = () => screen.getByText('Gemelo de pie').closest('.card');
    expect(within(card()).getByTitle('Peso de la serie 1 en tu último registro').textContent).toBe('100 kg');
    expect(card().textContent).not.toContain('110 kg');
    // al guardar el registro de hoy (con 97,5 en la serie 1), el trofeo pasa a 97,5
    await click(screen.getByText('Gemelo de pie'));
    for (const r of within(card()).getAllByPlaceholderText('reps')) { await type(r, '7'); fireEvent.blur(r); await tick(); }
    await flush();
    expect(within(card()).getByTitle('Peso de la serie 1 en tu último registro').textContent).toBe('97,5 kg');
  });

  test('quitar ejercicio con confirmación, mover, crear y borrar día', async () => {
    await montar();
    await desbloquear();
    // mover el segundo ejercicio arriba
    const subir = screen.getAllByTitle('Subir uno');
    expect(subir[0].disabled).toBe(true);
    await click(subir[1]);
    await flush();
    expect(guardado().days[0].ids.slice(0, 2)).toEqual(['aductores', 'gemelo']);
    // quitar un ejercicio
    await click(screen.getAllByText('Aductores')[0]);
    await click(screen.getByText('Quitar este ejercicio del día'));
    await click(btn('Quitar'));
    await flush();
    expect(guardado().days[0].ids).not.toContain('aductores');
    // crear un día
    await click(screen.getByText('Crear un día nuevo de rutina'));
    await type(screen.getByPlaceholderText('ej. Brazo y hombro'), 'Día extra');
    await click(btn('Crear día'));
    expect(screen.getByDisplayValue('Día extra')).toBeTruthy();
    // borrarlo
    await click(screen.getByText('Eliminar este día'));
    await click(btn('Eliminar día'));
    await flush();
    expect(guardado().days.length).toBe(5);
  });
});

describe('progreso y peso', () => {
  test('registrar peso con coma, ver la cifra con coma y ampliar el gráfico', async () => {
    await montar();
    await tab('Progreso');
    const campo = screen.getAllByPlaceholderText('kg')[0];
    await type(campo, '83,4');
    await click(screen.getByText('Registrar peso de hoy'));
    expect(texto()).toContain('83,4 kg');
    await click(screen.getByText('Ampliar'));
    expect(screen.getAllByText('Peso corporal').length).toBeGreaterThan(1);
    for (const r of ['3 meses', '6 meses', 'Todo', 'Mes']) await click(screen.getAllByText(r).slice(-1)[0]);
    sinBasura();
  });
});

describe('comida', () => {
  test('agua en litros: botella, medio litro y corrección con decimales', async () => {
    await montar();
    await tab('Comida');
    const total = () => screen.getByTestId('agua-total').textContent;
    expect(total()).toContain('0 de 3 L');
    // tocar la tarjeta suma una botella de 1 L, sin abrir el candado
    await click(screen.getByTestId('agua'));
    expect(total()).toContain('1 de 3 L');
    expect(screen.queryByTestId('agua-quitar')).toBeNull(); // los ajustes solo con el candado abierto
    await desbloquear();
    // los botones de ajuste no suman otra botella al tocarlos (no se cuentan como toque en la tarjeta)
    await click(screen.getByText('Sumar 0,5 L'));
    expect(total()).toContain('1,5 de 3 L');
    await type(screen.getByDisplayValue('1,5'), '2,5');
    expect(total()).toContain('2,5 de 3 L');
    await click(screen.getByText('Quitar 0,5 L'));
    expect(total()).toContain('2 de 3 L');
    await click(screen.getByTestId('agua-quitar'));
    expect(total()).toContain('1 de 3 L');
    // objetivo: botellas al día
    await click(screen.getByTestId('agua').querySelectorAll('button')[1]); // + del objetivo
    expect(total()).toContain('1 de 3,5 L');
    await flush();
    expect(guardado().comida.agua.dias[A.ymd(new Date())]).toBe(1);
    expect(guardado().comida.agua.objetivo).toBe(3.5);
  });

  test('receta: ingredientes con cantidades, pasos, raciones y añadir al diario', async () => {
    await montar();
    await tab('Comida');
    await comida('Recetas');
    await click(screen.getByText('Avena proteica con plátano y canela'));
    expect(screen.getByText('Copos de avena')).toBeTruthy();
    expect(texto()).toContain('60 g');
    expect(screen.getByText('Preparación')).toBeTruthy();
    // dos raciones → cantidades dobles
    const mas = screen.getAllByLabelText('Subir').slice(-1)[0];
    await click(mas); await click(mas);
    expect(texto()).toContain('120 g');
    await click(screen.getByText('Al diario'));
    await click(btn('Añadir al diario'));
    expect(texto()).toContain('Añadido al diario ✓');
    sinBasura();
  });

  test('planificador → lista de la compra', async () => {
    await montar();
    await tab('Comida');
    await comida('Semana');
    await click(screen.getByTitle('Añadir a desayuno'));
    await click(screen.getByText('Avena proteica con plátano y canela'));
    await click(btn('Añadir'));
    await comida('Compra');
    expect(screen.getByText('Copos de avena')).toBeTruthy();
    expect(texto()).toContain('60 g');
    await click(screen.getByText('Copos de avena'));
    expect(texto()).toMatch(/1 de \d+/);
  });

  test('editor de recetas: calcular macros con los ingredientes', async () => {
    await montar();
    await tab('Comida');
    await comida('Recetas');
    await click(btn('Crear mi receta'));
    await type(screen.getByText('Nombre').nextSibling, 'Pollo solo');
    await type(screen.getByPlaceholderText('Ingrediente'), 'Pechuga de pollo');
    await type(screen.getByPlaceholderText('cant.'), '200');
    await click(screen.getByText('Calcular macros con los ingredientes'));
    expect(texto()).toContain('Calorías por ración (se calculan): 207 kcal'); // 45 g P y 3 g G
    await click(btn('Guardar receta'));
    expect(screen.getByText('Pollo solo')).toBeTruthy();
  });
});

describe('extras', () => {
  test('1RM todo en español y sin textos pegados', async () => {
    await montar();
    await tab('1RM');
    const peso = screen.getByText('Peso levantado').parentElement.querySelector('input');
    const reps = screen.getByText('Repeticiones (1–30)').parentElement.querySelector('input');
    await type(peso, '100');
    await type(reps, '6');
    const res = screen.getByTestId('rm-resultado').textContent;
    expect(res).toContain('118,1 kg');
    expect(res).toContain('Entre 116,1 y 120 kg según el método de cálculo');
    expect(res).not.toMatch(/(Epley|Brzycki)\d/);
    expect(res).not.toMatch(/\d(kg|Entre|según)/);
    expect(res).toContain('95 % unas 2 repeticiones112,2 kg');
  });

  test('discos sin barra (0 kg) y con decimales', async () => {
    await montar();
    await tab('Discos');
    await click(screen.getByText('Sin barra (0 kg)'));
    const obj = screen.getByText('Peso total que quieres montar').parentElement.querySelector('input');
    await type(obj, '45');
    const r = screen.getByTestId('discos-resultado').textContent;
    expect(r).toContain('1 × 20 kg');
    expect(r).toContain('1 × 2,5 kg');
    expect(r).toContain('Total en discos: 45 kg');
    expect(r).not.toContain('barra 0');
    await click(screen.getByText('20 kg'));
    await type(obj, '21');
    expect(screen.getByTestId('discos-resultado').textContent).toContain('te quedas en 20 kg (faltan 1 kg)');
  });

  test('calculadora nutricional con datos y sin datos', async () => {
    await montar((s) => { s.peso.historial = [{ id: 'p0', date: '2026-10-01T10:00:00.000Z', kg: 84 }]; });
    await tab('Comida');
    expect(texto()).toMatch(/Rellena Mi objetivo/); // los macros de arriba piden la calculadora
    await click(screen.getByTestId('macros-ajustar')); // ⚙️ Ajustar lleva a Mi objetivo
    expect(texto()).toMatch(/necesito tu peso, edad y altura/);
    await type(screen.getByText('Edad').parentElement.querySelector('input'), '30');
    await type(screen.getByText('Altura').parentElement.querySelector('input'), '180');
    expect(texto()).toMatch(/Calorías objetivo al día/);
    // y los macros de arriba ya muestran el objetivo
    expect(screen.getByTestId('macros-dia').textContent).toMatch(/te quedan/);
    expect(screen.getByTestId('macros-dia').textContent).toMatch(/0 de [\d.]+ kcal/);
    sinBasura();
  });
});

describe('ajustes: compartir, importar, copia, exportar y restablecer', () => {
  test('generar código, importarlo y restaurar la copia previa', async () => {
    await montar();
    await ajustes('Compartir y copias');
    await click(screen.getByText('Compartir mi rutina'));
    await click(btn('Generar código'));
    const code = document.querySelector('textarea[readonly]').value;
    expect(code.startsWith('GYMR1.')).toBe(true);
    await click(screen.getAllByText('✕ Cerrar').slice(-1)[0]);
    await click(screen.getByText('Importar rutina o restaurar copia'));
    await type(screen.getByPlaceholderText('GYMR1.…'), code);
    await click(btn('Comprobar código'));
    expect(texto()).toContain('Código válido');
    await click(btn('Importar…'));
    await click(btn('Importar'));
    expect(texto()).toContain('Importación completada ✓');
    await click(screen.getByText('Deshacer la última importación'));
    await click(btn('Restaurar'));
    expect(texto()).toContain('Estado anterior restaurado ✓');
  });

  test('código corrupto: mensaje claro y no cambia nada', async () => {
    await montar();
    await ajustes('Compartir y copias');
    await click(screen.getByText('Importar rutina o restaurar copia'));
    await type(screen.getByPlaceholderText('GYMR1.…'), 'GYMR1.abc.def');
    await click(btn('Comprobar código'));
    expect(texto()).toMatch(/corrupto/);
  });

  test('exportaciones .xlsx / .docx / .csv / .txt', async () => {
    const llamadas = [];
    const original = A.Native.saveFile;
    A.Native.saveFile = async (name, content, mime, base64) => { llamadas.push({ name, content, mime, base64 }); return true; };
    try {
      await montar();
      await ajustes('Descargar mi rutina');
      for (const b of screen.getAllByText('Descargar')) { fireEvent.click(b); await act(async () => { await new Promise((r) => setTimeout(r, 50)); }); }
      await act(async () => { await new Promise((r) => setTimeout(r, 300)); }); // el .docx se genera en segundo plano
      const por = (n) => llamadas.find((x) => x.name === n);
      expect(llamadas.map((x) => x.name).sort()).toEqual(['mi_rutina.docx', 'mi_rutina.txt', 'mi_rutina.xlsx']);
      expect(por('mi_rutina.xlsx').base64).toBe(true);
      expect(por('mi_rutina.docx').base64).toBe(true);
      // un .xlsx y un .docx son ZIP: empiezan por "PK"
      expect(atob(por('mi_rutina.xlsx').content).slice(0, 2)).toBe('PK');
      expect(atob(por('mi_rutina.docx').content).slice(0, 2)).toBe('PK');
      expect(por('mi_rutina.txt').content).toContain('Pectoral superior');
      expect(texto()).toContain('Archivo preparado ✓');
    } finally { A.Native.saveFile = original; }
  });

  test('restablecer guarda copia y vuelve a los datos de serie', async () => {
    await montar();
    await tab('Progreso');
    await type(screen.getAllByPlaceholderText('kg')[0], '77,7');
    await click(screen.getByText('Registrar peso de hoy'));
    await click(screen.getByTitle('Ajustes'));
    await click(screen.getByText('Restablecer todos los datos'));
    await click(btn('Restablecer'));
    await flush();
    expect(guardado().peso.historial.some((r) => r.kg === 77.7)).toBe(false);
    expect(JSON.parse(localStorage.getItem(A.BACKUP_KEY)).peso.historial.some((r) => r.kg === 77.7)).toBe(true);
  });

  test('nombre de usuario editable', async () => {
    await montar();
    await ajustes('Tus datos');
    await type(screen.getByPlaceholderText('Escribe tu nombre'), 'Nacho');
    await click(btn('Guardar cambios'));
    await flush();
    expect(guardado().formulario.nombre).toBe('Nacho');
  });
});

describe('guardado y datos', () => {
  test('lo guardado sobrevive a cerrar y abrir la app', async () => {
    const r = await montar();
    await tab('Comida');
    await click(screen.getByTestId('agua'));
    await flush();
    r.unmount();
    A = loadApp();
    await montar();
    await tab('Comida');
    expect(screen.getByTestId('agua-total').textContent).toContain('1 de 3 L');
  });

  test('datos dañados: aviso, copia de rescate visible en Ajustes y la app sigue funcionando', async () => {
    localStorage.setItem(A.STORAGE_KEY, '{roto');
    await montar();
    expect(texto()).toMatch(/datos guardados estaban dañados/);
    await click(screen.getByTitle('Ajustes'));
    expect(screen.getByText('Copias de rescate')).toBeTruthy();
    await click(screen.getByText('Copias de rescate'));
    expect(texto()).toMatch(/datos dañados/);
  });

  test('datos de la versión 6 guardados: se abren con la rutina del usuario', async () => {
    const st = A.buildInitialState();
    st.version = 6;
    st.days = [{ id: 'mio', label: 'Mi día propio', equipo: '', nota: '', ids: ['gemelo'] }];
    localStorage.setItem(A.STORAGE_KEY, JSON.stringify(st));
    await montar();
    expect(screen.getByText('Mi día propio')).toBeTruthy();
  });
});

describe('temporizador de descanso', () => {
  test('cuenta con la hora real, se muestra en la cabecera y avisa al terminar', async () => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval'] });
    let vibro = 0;
    A.Native.vibrate = () => { vibro += 1; return true; };
    await montar();
    await click(screen.getByTitle('Descanso entre series'));
    await click(btn('30 s'));
    expect(screen.getAllByText('0:30').length).toBeGreaterThan(0);
    await click(btn('Seguir entrenando (sigue contando)'));
    await act(async () => { vi.advanceTimersByTime(10000); });
    expect(screen.getByTitle('Descanso entre series').textContent).toContain('0:20');
    await act(async () => { vi.advanceTimersByTime(21000); });
    expect(vibro).toBe(1);
    expect(texto()).toMatch(/Descanso terminado/);
  });
});

describe('fase 2: botón atrás, importar CSV, fotos y ajustes', () => {
  test('Escape (botón Atrás) cierra primero la ventana, luego Ajustes', async () => {
    await montar();
    await ajustes('Compartir y copias');
    await click(screen.getByText('Compartir mi rutina'));
    expect(screen.getByText('Compartir mi rutina', { selector: 'div' })).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' }); await tick();
    expect(screen.queryByText('Generar código')).toBeNull(); // se cerró la ventana
    expect(screen.getByText('Compartir y copias')).toBeTruthy(); // seguimos en la sección
    fireEvent.keyDown(window, { key: 'Escape' }); await tick();
    expect(screen.getByText('Tus datos')).toBeTruthy(); // y luego en el índice de Ajustes
    fireEvent.keyDown(window, { key: 'Escape' }); await tick();
    expect(screen.queryByTestId('ajustes')).toBeNull(); // volvió a la pantalla principal
    expect(screen.getByText('Pierna A')).toBeTruthy();
    // sin ventanas abiertas, Atrás lleva a Hoy; y en Hoy ya no queda nada: la app se cierra
    while (document.querySelector('nav button[aria-current="page"]').textContent !== 'Hoy') { fireEvent.keyDown(window, { key: 'Escape' }); await tick(); }
    expect(A.backStackSize()).toBe(0);
  });

  test('Escape cierra un diálogo de confirmación antes que la ventana de debajo', async () => {
    await montar();
    await click(screen.getByTitle('Ajustes'));
    await click(screen.getByText('Restablecer todos los datos'));
    expect(screen.getByText('¿Restablecer todo?')).toBeTruthy();
    fireEvent.keyDown(window, { key: 'Escape' }); await tick();
    expect(screen.queryByText('¿Restablecer todo?')).toBeNull();
    expect(screen.getByText('Ajustes')).toBeTruthy();
  });

  test('importar rutina pegando el CSV de la plantilla', async () => {
    await montar();
    await ajustes('Compartir y copias');
    await click(screen.getByText('Importar rutina desde Excel o CSV'));
    expect(screen.getByTestId('plantilla-csv').textContent).toContain('Dia;Equipo;Ejercicio');
    await type(screen.getByPlaceholderText(/Dia;Equipo;Ejercicio/), A.PLANTILLA_CSV);
    await click(btn('Comprobar CSV pegado'));
    expect(texto()).toContain('Rutina leída: 2 días, 4 ejercicios y 6 series');
    await click(btn('Importar…'));
    await click(btn('Importar'));
    expect(texto()).toContain('Importación completada ✓');
    await click(screen.getAllByText('✕ Cerrar').slice(-1)[0]);
    await flush();
    expect(guardado().days.map((d) => d.label)).toEqual(['Pierna A', 'Pecho']);
  });

  test('foto de un ejercicio: se guarda y se ve (navegador)', async () => {
    const original = A.Native.pickPhoto;
    A.Native.pickPhoto = async () => 'data:image/jpeg;base64,/9j/AAAA';
    try {
      await montar();
      await desbloquear();
      await click(screen.getByText('Gemelo de pie'));
      await click(screen.getByText('Galería'));
      expect(JSON.parse(localStorage.getItem(A.FOTOS_KEY)).gemelo).toBe('data:image/jpeg;base64,/9j/AAAA');
      expect(document.querySelector('img[src="data:image/jpeg;base64,/9j/AAAA"]')).toBeTruthy();
      await click(screen.getByText('Quitar foto'));
      expect(JSON.parse(localStorage.getItem(A.FOTOS_KEY)).gemelo).toBeUndefined();
    } finally { A.Native.pickPhoto = original; }
  });

  test('mantener pantalla encendida se guarda en los datos', async () => {
    await montar();
    await ajustes('Pantalla y avisos');
    await click(screen.getByText('Mantener la pantalla encendida mientras uses la app'));
    await flush();
    expect(guardado().preferencias.pantallaEncendida).toBe(true);
  });

  test('el temporizador explica que en el navegador el aviso solo suena con la app abierta', async () => {
    await montar();
    await click(screen.getByTitle('Descanso entre series'));
    expect(screen.getByTestId('timer-aviso').textContent).toMatch(/En el navegador/);
  });

  test('crear defaultData.json desde Ajustes sin datos personales', async () => {
    const llamadas = [];
    const original = A.Native.saveFile;
    A.Native.saveFile = async (name, content) => { llamadas.push({ name, content }); return true; };
    try {
      await montar();
      await tab('Progreso');
      await type(screen.getAllByPlaceholderText('kg')[0], '81,2');
      await click(screen.getByText('Registrar peso de hoy'));
      await ajustes('Rutina para tus amigos');
      fireEvent.click(screen.getByText('Crear defaultData.json'));
      await act(async () => { await new Promise((r) => setTimeout(r, 20)); });
      expect(llamadas[0].name).toBe('defaultData.json');
      const obj = JSON.parse(llamadas[0].content);
      expect(obj.rutina.days.length).toBe(5);
      expect(obj.peso).toBeUndefined();
      expect(JSON.stringify(obj)).not.toContain('81.2');
    } finally { A.Native.saveFile = original; }
  });
});

