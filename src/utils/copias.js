/* Recordatorio de copia de seguridad para la versión web (iPhone y navegadores):
   allí el navegador puede borrar los datos de una web que no se usa, así que conviene tener una copia por código. */

export const DIAS_SIN_COPIA = 7;
export const DIAS_POSPONER = 7;

// ¿Hay datos propios que merezca la pena guardar? (registros de ejercicios, más de un peso o comidas apuntadas)
export function tieneDatosPropios(state) {
  const exs = state.exercises || {};
  const hist = Object.keys(exs).some((id) => (exs[id].history || []).some((h) => h && !h.seed));
  const pesos = ((state.peso && state.peso.historial) || []).length > 0;
  const diario = Object.keys((state.comida && state.comida.diario) || {}).length > 0;
  return hist || pesos || diario;
}

// true si hay que enseñar el recordatorio: hay datos propios, la última copia tiene más de 7 días (o no hay)
// y no se ha pospuesto.
export function necesitaRecordatorioCopia(state, ahoraMs) {
  const p = state.preferencias || {};
  const ahora = ahoraMs || Date.now();
  if (p.avisoCopiaHasta && new Date(p.avisoCopiaHasta).getTime() > ahora) return false;
  if (!tieneDatosPropios(state)) return false;
  if (!p.ultimaCopia) return true;
  const t = new Date(p.ultimaCopia).getTime();
  return !isFinite(t) || ahora - t > DIAS_SIN_COPIA * 86400000;
}

export function diasDesde(iso, ahoraMs) {
  const t = new Date(iso).getTime();
  if (!iso || !isFinite(t)) return null;
  return Math.floor(((ahoraMs || Date.now()) - t) / 86400000);
}

/* ---------- Copia automática de la app de Android (App.jsx → hacerCopiaAuto) ---------- */
export const DIAS_COPIA_AUTO = 7;
export function tocaCopia(ultima, ahoraMs) {
  const t = ultima ? new Date(ultima).getTime() : NaN;
  return !isFinite(t) || ahoraMs - t >= DIAS_COPIA_AUTO * 86400000 || t > ahoraMs + 86400000;
}
// Nombre del archivo con fecha y hora: nunca se escribe encima de otra copia
export function marcaCopia(d) {
  const p = (n) => String(n).padStart(2, '0');
  return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + '-' + p(d.getMinutes()) + '-' + p(d.getSeconds());
}

/* La copia es el estado completo y, aparte, las fotos (fotosCopia: { id: dataURL }), para poder recuperarlo todo en otro móvil.
   Si las fotos no caben o no se pueden leer, la copia se hace igual sin ellas: los datos nunca se quedan sin guardar. */
export const MAX_FOTOS_COPIA = 20 * 1024 * 1024;
export async function textoCopia(state, leerFotos) {
  // Primero con toda su calidad y, si no caben, reducidas (leerFotos recibe el tamaño máximo)
  for (const tam of [undefined, 500]) {
    let fotosCopia = null;
    try { fotosCopia = await leerFotos(tam); } catch (e) { fotosCopia = null; }
    const ids = fotosCopia ? Object.keys(fotosCopia) : [];
    if (!ids.length) break;
    const peso = ids.reduce((n, id) => n + String(fotosCopia[id]).length, 0);
    if (peso <= MAX_FOTOS_COPIA) return JSON.stringify({ ...state, fotosCopia });
  }
  return JSON.stringify(state);
}
// Fotos que trae una copia (solo imágenes de verdad), o null si no lleva
export function fotosDeCopia(obj) {
  const f = obj && obj.fotosCopia;
  if (!f || typeof f !== 'object' || Array.isArray(f)) return null;
  const out = {};
  Object.keys(f).forEach((id) => { if (typeof f[id] === 'string' && f[id].startsWith('data:image/')) out[id] = f[id]; });
  return Object.keys(out).length ? out : null;
}
