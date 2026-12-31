/* =========================================================================
   IMPORTAR UNA RUTINA DESDE CSV O EXCEL
   Mismas columnas que al exportar (una fila por serie):
   Dia;Equipo;Ejercicio;Musculo;Serie;Tipo;Repeticiones;Peso_kg;Nota_serie;Objetivo;Objetivo_kg;Comentarios
   Solo "Dia" y "Ejercicio" son obligatorias. Separador ";" (también vale "," o tabulador).
   Decimales con coma o punto. En rest-pause y dropset las cifras van separadas por " · " o "/".
   ========================================================================= */
import { APP_VERSION, catReserva, catsDe } from '../data/catalog.js';
import { parseDecimal, parseNum, stripAcc, uid } from './format.js';
import { normalizeSet } from './training.js';
import { gimDe, gimnasiosDe } from './gimnasios.js';

export const PLANTILLA_CSV = '\uFEFF' + [
  'Dia;Equipo;Ejercicio;Musculo;Serie;Tipo;Repeticiones;Peso_kg;Nota_serie;Objetivo;Objetivo_kg;Comentarios',
  'Pierna A;Cincha;Sentadilla;Cuádriceps;1;top set;6;100;;110 kg;110;Bajar controlado',
  'Pierna A;Cincha;Sentadilla;Cuádriceps;2;back-off;8;85;;;;',
  'Pierna A;Cincha;Extensión de cuádriceps;Cuádriceps;1;rest-pause;8 · 4 · 3;60;;;;',
  'Pecho;Muñequeras;Press inclinado;Pecho;1;calentamiento;10;40;;;;',
  'Pecho;Muñequeras;Press inclinado;Pecho;2;top set;8;70,5;;80 kg;80;',
  'Pecho;Muñequeras;Aperturas en polea;Pecho;1;dropset;10 · 8;30 · 22,5;;;;',
].join('\r\n') + '\r\n';

// Lee texto CSV: detecta el separador, respeta comillas y quita el BOM. Devuelve filas de texto.
export function parseCsv(text) {
  const t = String(text || '').replace(/^\uFEFF/, '');
  const firstLine = t.split(/\r?\n/)[0] || '';
  const cuenta = (ch) => (firstLine.match(new RegExp(ch === '\t' ? '\t' : '\\' + ch, 'g')) || []).length;
  const sep = [';', '\t', ','].sort((a, b) => cuenta(b) - cuenta(a))[0];
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < t.length; i++) {
    const ch = t[i];
    if (q) {
      if (ch === '"') { if (t[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === sep) { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && t[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      rows.push(row); row = [];
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ''));
}

const norm = (s) => stripAcc(String(s === null || s === undefined ? '' : s)).toLowerCase().replace(/[\s_\-()/.]/g, '');
const COLS = {
  dia: ['dia'], equipo: ['equipo', 'llevar'], ejercicio: ['ejercicio', 'nombre'], musculo: ['musculo'], serie: ['serie', 'n'],
  tipo: ['tipo', 'tipodeserie'], reps: ['repeticiones', 'reps'], peso: ['pesokg', 'peso', 'kg'], nota: ['notaserie', 'nota'],
  objetivo: ['objetivo'], objetivoKg: ['objetivokg'], comentarios: ['comentarios', 'comentario', 'tecnica'], gimnasio: ['gimnasio', 'gym'],
};
const TIPOS = { topset: 'top', top: 'top', backoff: 'backoff', restpause: 'rp', rp: 'rp', dropset: 'drop', drop: 'drop', calentamiento: 'warm', warm: 'warm', aproximacion: 'aprox', aprox: 'aprox' };

function musculoDe(txt, cats) {
  const n = norm(txt);
  if (!n) return null;
  const id = Object.keys(cats).find((k) => norm(k) === n || norm(cats[k].label) === n) || (cats.core && /^(abdomen|abdominal|abs)$/.test(n) ? 'core' : undefined);
  return id || null;
}
const lista = (v) => String(v === null || v === undefined ? '' : v).split(/[·|/]/).map((x) => x.trim()).filter((x) => x !== '');
const numero = (v) => {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  const t = String(v === null || v === undefined ? '' : v).trim();
  if (t === '' || t === '–' || t === '-') return null;
  const x = parseDecimal(t);
  return typeof x === 'number' ? x : null;
};

// Convierte filas (de CSV o Excel) en una rutina con el formato de los códigos de la app.
// prevState (opcional): para reutilizar los ejercicios que ya tienes con el mismo nombre y no perder su historial.
// Con una columna «Gimnasio» con dos nombres o más, sale una rutina para cada uno. gym (opcional): el tuyo en el que se va a poner.
// Devuelve { ok, obj, avisos, resumen } o { ok: false, error }.
export function rowsToRutina(rows, prevState, gym) {
  if (!rows || rows.length < 2) return { ok: false, error: 'El archivo está vacío o solo tiene la cabecera.' };
  const head = rows[0].map(norm);
  const idx = {};
  Object.keys(COLS).forEach((k) => { idx[k] = head.findIndex((h) => COLS[k].indexOf(h) !== -1); });
  if (idx.dia < 0 || idx.ejercicio < 0) return { ok: false, error: 'Faltan las columnas obligatorias "Dia" y "Ejercicio" en la primera fila. Usa la plantilla.' };
  const get = (r, k) => (idx[k] >= 0 ? r[idx[k]] : null);
  const avisos = [];
  const cats = catsDe(prevState); // tus músculos (también los que hayas creado)
  const reserva = catReserva(cats);
  const nombres = idx.gimnasio >= 0 ? Array.from(new Set(rows.slice(1).map((r) => String(r[idx.gimnasio] || '').trim()).filter(Boolean))) : [];
  const mios = gimnasiosDe(prevState);
  const gimnasios = nombres.length > 1 ? nombres.map((nombre) => ({ id: (mios.find((g) => norm(g.nombre) === norm(nombre)) || { id: 'g_' + uid() }).id, nombre })) : null;
  const days = [];
  const dayByLabel = {};
  const exByKey = {}; // día|nombre → datos (los del último, si está repetido)
  rows.slice(1).forEach((r, n) => {
    const fila = n + 2;
    const dia = String(get(r, 'dia') || '').trim();
    const nombre = String(get(r, 'ejercicio') || '').trim();
    if (!dia || !nombre) { avisos.push('Fila ' + fila + ': sin día o sin ejercicio, se ignora.'); return; }
    const g = gimnasios ? (gimnasios.find((x) => x.nombre === String(get(r, 'gimnasio') || '').trim()) || gimnasios[0]).id : null;
    const claveDia = g ? g + '|' + dia : dia;
    let d = dayByLabel[claveDia];
    if (!d) { d = { id: null, label: dia, equipo: '', nota: '', exs: [], ...(g ? { gym: g } : {}) }; dayByLabel[claveDia] = d; days.push(d); }
    const eq = String(get(r, 'equipo') || '').trim();
    if (eq && !d.equipo) d.equipo = eq;
    const key = claveDia + '|' + nombre;
    const nSerie = numero(get(r, 'serie'));
    let ex = exByKey[key];
    // Si vuelve a salir una serie que ya tenía, es el mismo ejercicio puesto otra vez ese día
    const repetido = !!ex && nSerie !== null && ex.sets.some((x) => x.orden === nSerie);
    if (!ex || repetido) {
      const mus = musculoDe(get(r, 'musculo'), cats);
      if (!mus && get(r, 'musculo')) avisos.push('Fila ' + fila + ': músculo "' + get(r, 'musculo') + '" desconocido, se pone ' + cats[reserva].label + ' (cámbialo en modo edición).');
      ex = { name: nombre, cat: mus || reserva, comentario: '', objetivo: null, sets: [] };
      exByKey[key] = ex; d.exs.push(ex);
    }
    const com = String(get(r, 'comentarios') || '').trim();
    if (com && !ex.comentario) ex.comentario = com;
    const objTxt = String(get(r, 'objetivo') || '').trim();
    const objKg = numero(get(r, 'objetivoKg'));
    if ((objTxt || objKg !== null) && !ex.objetivo) ex.objetivo = { text: objTxt || String(objKg).replace('.', ',') + ' kg', value: objKg !== null ? objKg : parseNum(objTxt) };
    const tipoTxt = norm(get(r, 'tipo'));
    let tipo = TIPOS[tipoTxt] || null;
    if (tipoTxt && !tipo) avisos.push('Fila ' + fila + ': tipo de serie "' + get(r, 'tipo') + '" desconocido, se usa top set/back-off.');
    const nota = String(get(r, 'nota') || '').trim() || null;
    const repsRaw = get(r, 'reps'), pesoRaw = get(r, 'peso');
    let set;
    if (tipo === 'rp') {
      const tandas = lista(repsRaw).map(numero);
      set = { tipo, weight: numero(pesoRaw), tandas: tandas.length >= 2 ? tandas : [tandas[0] === undefined ? null : tandas[0], null, null], nota };
    } else if (tipo === 'drop') {
      const rs = lista(repsRaw).map(numero), ps = lista(pesoRaw).map(numero);
      const nDrops = Math.max(2, rs.length, ps.length);
      const drops = [];
      for (let i = 0; i < nDrops; i++) drops.push({ reps: rs[i] === undefined ? null : rs[i], weight: ps[i] === undefined ? null : ps[i] });
      set = { tipo, drops, nota };
    } else {
      set = { tipo, reps: numero(repsRaw), weight: numero(pesoRaw), nota };
    }
    ex.sets.push({ orden: nSerie === null ? ex.sets.length + 1 : nSerie, set });
  });
  if (!days.length) return { ok: false, error: 'No hay ninguna fila con día y ejercicio.' };

  // Ids: se reutilizan los de tus ejercicios con el mismo nombre (así se conserva su historial)
  const prevEx = (prevState && prevState.exercises) || {};
  // (y solo los del mismo gimnasio, para no juntar sus pesos)
  const enOtro = (id, g) => {
    if (!mios.length) return false;
    const suyos = (prevState.days || []).filter((d) => d.ids.includes(id));
    return !(suyos.length ? suyos : [prevEx[id]]).some((x) => gimDe(prevState, x) === g);
  };
  const usados = {};
  const exercises = {};
  const defsIguales = (a, b) => JSON.stringify([a.cat, a.currentSets, a.objetivo, a.comentario]) === JSON.stringify([b.cat, b.currentSets, b.objetivo, b.comentario]);
  days.forEach((d) => {
    const g = d.gym || gym || null;
    const prevDays = ((prevState && prevState.days) || []).filter((x) => !g || !mios.length || gimDe(prevState, x) === g);
    const prevDay = prevDays.find((x) => norm(x.label) === norm(d.label));
    d.id = prevDay && !days.some((o) => o !== d && o.id === prevDay.id) ? prevDay.id : 'day_' + uid();
    const enEsteDia = {};
    d.ids = d.exs.map((e) => {
      const currentSets = e.sets.sort((a, b) => a.orden - b.orden).map((x, i) => normalizeSet(x.set, i));
      const def = { name: e.name, cat: e.cat, comentario: e.comentario, objetivo: e.objetivo, currentSets };
      const candidatos = Object.keys(prevEx).filter((id) => prevEx[id] && norm(prevEx[id].name) === norm(e.name) && !(g && enOtro(id, g)));
      // Primero los que ya están en este mismo día (en su orden, por si está repetido), luego cualquiera con el mismo nombre
      const puesto = (id) => { const i = prevDay ? prevDay.ids.indexOf(id) : -1; return i === -1 ? 1e6 : i; };
      candidatos.sort((a, b) => puesto(a) - puesto(b));
      let id = candidatos.find((c) => !usados[c]);
      // Mismo ejercicio repetido en otro día con las mismas series: se comparte (como el gemelo de la rutina de serie)
      const yaUsado = candidatos.find((c) => !enEsteDia[c] && usados[c] === (g || true) && defsIguales(exercises[c], def));
      if (yaUsado) { enEsteDia[yaUsado] = true; return yaUsado; }
      if (!id) id = 'imp_' + uid();
      usados[id] = g || true; enEsteDia[id] = true;
      exercises[id] = { ...(prevEx[id] ? { altName: prevEx[id].altName || null, marcaAntigua: prevEx[id].marcaAntigua || null, ...(prevEx[id].imagen ? { imagen: prevEx[id].imagen } : {}) } : {}), ...def, ...(g ? { gym: g } : {}) };
      return id;
    });
  });
  const obj = {
    app: 'gymtracker', v: 1, appVersion: APP_VERSION, creado: new Date().toISOString(), nombre: '', origen: 'csv',
    rutina: { days: days.map((d) => ({ id: d.id, label: d.label, equipo: d.equipo, nota: '', ids: d.ids, ...(d.gym ? { gym: d.gym } : {}) })), exercises },
    ...(gimnasios ? { gimnasios } : {}),
  };
  const nSeries = Object.keys(exercises).reduce((a, id) => a + exercises[id].currentSets.length, 0);
  return { ok: true, obj, avisos, resumen: (gimnasios ? gimnasios.length + ' gimnasios, ' : '') + days.length + ' días, ' + Object.keys(exercises).length + ' ejercicios y ' + nSeries + ' series' };
}
