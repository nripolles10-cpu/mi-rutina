/* =========================================================================
   OBJETIVO DE PESO CORPORAL
   Un único dato compartido: peso.objetivoKg (lo que se ve en Progreso) y formulario.objetivoPesoKg
   (Ajustes) siempre tienen el mismo valor. La calculadora nutricional lo lee de aquí.
   ========================================================================= */
import { parseDecimal } from './format.js';

export const OBJETIVO_PESO_MIN = 30;
export const OBJETIVO_PESO_MAX = 300;

// Valida lo que escribe el usuario. Vacío = quitar el objetivo.
// Devuelve { ok: true, kg: número|null } o { ok: false, error }.
export function validarObjetivoPeso(entrada) {
  if (entrada === null || entrada === undefined) return { ok: true, kg: null };
  let v = entrada;
  if (typeof v === 'string') {
    if (v.trim() === '') return { ok: true, kg: null };
    v = parseDecimal(v.trim());
  }
  if (typeof v !== 'number' || !isFinite(v)) return { ok: false, error: 'Escribe un número, por ejemplo 78,5.' };
  if (v < OBJETIVO_PESO_MIN || v > OBJETIVO_PESO_MAX) return { ok: false, error: 'El objetivo tiene que estar entre ' + OBJETIVO_PESO_MIN + ' y ' + OBJETIVO_PESO_MAX + ' kg.' };
  return { ok: true, kg: Math.round(v * 10) / 10 };
}

// Peso actual: el último registrado o, si no hay, el de Ajustes
export function pesoActualDe(state) {
  const h = (state.peso && state.peso.historial) || [];
  if (h.length && typeof h[h.length - 1].kg === 'number') return h[h.length - 1].kg;
  const f = state.formulario || {};
  return typeof f.pesoInicialKg === 'number' ? f.pesoInicialKg : null;
}

export function direccionObjetivo(actual, objetivo) {
  if (!objetivo || !actual) return null;
  return actual > objetivo ? 'bajar' : actual < objetivo ? 'subir' : null;
}

// Pone (o quita, con kg = null) el objetivo de peso. Si el objetivo no cambia, devuelve el mismo estado.
// Recalcula si hay que bajar o subir y, solo si el objetivo cambia, vuelve a "no alcanzado".
export function aplicarObjetivoPeso(state, kg, pesoReferencia) {
  const nuevo = kg === undefined || kg === null ? null : kg;
  const antes = state.peso.objetivoKg === undefined ? null : state.peso.objetivoKg;
  const refActual = pesoReferencia !== undefined && pesoReferencia !== null ? pesoReferencia : pesoActualDe(state);
  const direccion = direccionObjetivo(refActual, nuevo);
  const cambia = antes !== nuevo;
  if (!cambia && state.peso.direccion === direccion && (state.formulario || {}).objetivoPesoKg === nuevo) return state;
  return {
    ...state,
    formulario: { ...state.formulario, objetivoPesoKg: nuevo },
    peso: { ...state.peso, objetivoKg: nuevo, direccion, objetivoAlcanzado: cambia ? false : !!state.peso.objetivoAlcanzado },
    // La calculadora ya no guarda un objetivo propio: usa este
    nutricion: state.nutricion && state.nutricion.pesoObjetivo !== null && state.nutricion.pesoObjetivo !== undefined
      ? { ...state.nutricion, pesoObjetivo: null } : state.nutricion,
  };
}

/* ---------- Hacia dónde va tu peso ----------
   La báscula sube y baja cada día. La tendencia es la recta que mejor pasa por tus pesajes de las últimas
   4 semanas; con ella se calcula a qué ritmo vas y cuándo llegarías al objetivo.
   Hacen falta al menos 4 pesajes en 10 días o más: con menos no se dice nada. */
const DIA_MS = 86400000;
export function tendenciaPeso(historial, objetivoKg) {
  const h = (historial || []).filter((x) => x && typeof x.kg === 'number' && x.date).map((x) => ({ t: new Date(x.date).getTime(), kg: x.kg })).sort((a, b) => a.t - b.t);
  if (h.length < 4) return null;
  const fin = h[h.length - 1].t;
  const u = h.filter((x) => x.t >= fin - 28 * DIA_MS);
  if (u.length < 4 || fin - u[0].t < 10 * DIA_MS) return null;
  const mx = u.reduce((a, x) => a + (x.t - fin) / DIA_MS, 0) / u.length;
  const my = u.reduce((a, x) => a + x.kg, 0) / u.length;
  let sxy = 0, sxx = 0;
  u.forEach((x) => { const dx = (x.t - fin) / DIA_MS - mx; sxy += dx * (x.kg - my); sxx += dx * dx; });
  if (!sxx) return null;
  const porDia = sxy / sxx;
  const semana = porDia * 7;
  const ahora = my - porDia * mx; // peso de hoy según la recta, sin el ruido de un día suelto
  const quieto = Math.abs(semana) < 0.1;
  let llegada = null;
  if (typeof objetivoKg === 'number' && !quieto) {
    const falta = objetivoKg - ahora;
    if (Math.abs(falta) >= 0.3 && Math.sign(falta) === Math.sign(semana)) {
      const semanas = falta / semana;
      if (semanas <= 78) llegada = { semanas: Math.max(1, Math.round(semanas)), fecha: new Date(fin + (falta / porDia) * DIA_MS).toISOString() };
    }
  }
  const alReves = typeof objetivoKg === 'number' && !quieto && Math.abs(objetivoKg - ahora) >= 0.5 && Math.sign(objetivoKg - ahora) !== Math.sign(semana);
  return { semana, ahora, quieto, llegada, alReves, pesajes: u.length };
}

// Cuánto llevas hecho del camino al objetivo, desde el primer pesaje de este tramo (el más alejado del objetivo)
export function caminoPeso(historial, objetivoKg) {
  const h = (historial || []).filter((x) => x && typeof x.kg === 'number' && x.date).slice().sort((a, b) => new Date(a.date) - new Date(b.date));
  if (typeof objetivoKg !== 'number' || h.length < 2) return null;
  const actual = h[h.length - 1].kg;
  const baja = actual >= objetivoKg;
  const desde = h.reduce((a, x) => (baja ? Math.max(a, x.kg) : Math.min(a, x.kg)), actual);
  const total = Math.abs(desde - objetivoKg);
  const hecho = Math.abs(desde - actual);
  if (total < 0.5) return null;
  return { desde, hecho, total, falta: Math.abs(actual - objetivoKg), pct: Math.min(100, (hecho / total) * 100) };
}
