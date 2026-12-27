/* =========================================================================
   LISTA DE LA COMPRA POR PASILLOS
   Junta lo del menú de la semana, las recetas que eliges en "Quiero cocinar" y lo que añades a mano,
   lo suma y lo ordena por pasillos del súper. Funciones puras.
   Lo tachado se guarda en comida.compra = { clave: cantidad comprada } (true en listas antiguas o sin cantidad): si luego
   cambias el menú y hace falta más, vuelve a salir solo lo que falta.
   ========================================================================= */
import { MOMENTOS } from '../data/catalog.js';
import { fmt, stripAcc, uid } from './format.js';

export const PASILLOS = [
  { id: 'verdura', label: 'Verdura', color: '#4ADE80' },
  { id: 'fruta', label: 'Fruta', color: '#FB7185' },
  { id: 'carne', label: 'Carne', color: '#F87171' },
  { id: 'pescado', label: 'Pescado', color: '#38BDF8' },
  { id: 'lacteos', label: 'Lácteos y huevos', color: '#FDE68A' },
  { id: 'pan', label: 'Pan y tortillas', color: '#F5B54A' },
  { id: 'despensa', label: 'Arroz, pasta y legumbres', color: '#FB923C' },
  { id: 'botes', label: 'Conservas y salsas', color: '#F472B6' },
  { id: 'frutos', label: 'Desayuno y frutos secos', color: '#C4A484' },
  { id: 'especias', label: 'Aceite y especias', color: '#A3E635' },
  { id: 'proteina', label: 'Suplementos', color: '#A78BFA' },
  { id: 'otros', label: 'Otros', color: '#94A3B8' },
];
export const pasilloInfo = (id) => PASILLOS.find((p) => p.id === id) || PASILLOS[PASILLOS.length - 1];

export const claveNombre = (n) => stripAcc(n).toLowerCase().trim();

// Se mira en orden: la primera regla que encaja decide (por eso "leche de coco" va antes que "leche")
const REGLAS = [
  ['proteina', /whey|proteina en polvo|caseina|creatina|batido de proteina/],
  ['botes', /leche de coco|salsa|tomate (triturado|frito)|atun al natural|atun en lata|en lata|conserva|mostaza|ketchup|mayonesa|hummus|aceitunas|maiz dulce|pepinillo|soja\b/],
  ['frutos', /crema de cacahuete|cacahuete|nuez|nueces|almendra|avellana|pistacho|anacardo|copos|avena|granola|cereales|miel|cacao|chocolate|semillas|chia|datil|mermelada|cafe|te verde|galleta/],
  ['pescado', /salmon|merluza|bacalao|atun|gamba|langostino|pescado|sardina|lubina|dorada|marisco|calamar|sepia|trucha|mejillon/],
  ['carne', /pollo|pavo|ternera|cerdo|lomo|solomillo|carne|jamon|conejo|cordero|hamburguesa(?!.*pan)|bacon|embutido|chorizo|fuet/],
  ['lacteos', /leche|yogur|skyr|queso|requeson|mozzarella|cottage|parmesano|huevo|claras|mantequilla|kefir|nata|feta/],
  ['pan', /^pan\b|pan de|wrap|tortilla|pita|tortitas|tostada|biscote/],
  ['especias', /aceite|sal\b|pimienta|canela|curry|especias|pimenton|comino|oregano|vinagre|ajo en polvo|perejil/],
  ['despensa', /arroz|pasta|quinoa|cuscus|lenteja|garbanzo|alubia|fideo|macarron|espagueti|harina|legumbre|tofu/],
  ['fruta', /platano|manzana|fresa|frutos rojos|mango|\bpina|kiwi|naranja|\bperas?\b|\buvas?\b|arandano|melon|sandia|limon|\blimas?\b|melocoton|fruta/],
  ['verdura', /brocoli|calabacin|calabaza|espinaca|lechuga|tomate|pepino|pimiento|zanahoria|cebolla|ajo|patata|boniato|champinon|seta|coliflor|judias|esparrago|rucula|verdura|edamame|guisante|aguacate|berenjena|puerro|apio|col\b|ensalada|canonigo/],
  ['otros', /agua|papel|detergente|jabon|lavavajillas|servilleta/],
];
export function pasilloDe(nombre, propios) {
  const k = claveNombre(nombre);
  if (propios && propios[k] && PASILLOS.some((p) => p.id === propios[k])) return propios[k];
  if (/^pan de hamburguesa/.test(k)) return 'pan';
  const r = REGLAS.find((x) => x[1].test(k));
  return r ? r[0] : 'otros';
}

/* ---------- Datos ---------- */

// Campos de la compra dentro de comida: lo añadido a mano, las recetas elegidas y los pasillos que has cambiado
export function normalizarCompra(c) {
  const x = c && typeof c === 'object' ? c : {};
  return {
    compraExtra: (Array.isArray(x.compraExtra) ? x.compraExtra : []).filter((e) => e && typeof e.n === 'string' && e.n.trim())
      .map((e) => ({ id: e.id || 'x_' + uid(), n: e.n, cant: typeof e.cant === 'string' ? e.cant : '', hecho: !!e.hecho })),
    cocinar: (Array.isArray(x.cocinar) ? x.cocinar : []).filter((e) => e && typeof e.recetaId === 'string')
      .map((e) => ({ recetaId: e.recetaId, raciones: typeof e.raciones === 'number' && e.raciones > 0 ? e.raciones : 1 })),
    // Desde que la compra sale siempre del menú (campo menu), los datos anteriores empiezan contándolo
    compraPlan: x.compraPlan !== false || !x.menu,
    pasillos: x.pasillos && typeof x.pasillos === 'object' && !Array.isArray(x.pasillos) ? x.pasillos : {},
  };
}

// Ingredientes que hacen falta, sumados por nombre y unidad: [{ key, nombre, u, q, sinCantidad, recetas }]
export function listaCompra(state) {
  const c = state.comida;
  const map = {};
  const sumar = (r, raciones) => r.ingredientes.forEach((ing) => {
    if (!String(ing.n || '').trim()) return;
    const key = claveNombre(ing.n) + '|' + String(ing.u || '').toLowerCase();
    const cur = map[key] || (map[key] = { key, nombre: ing.n, u: ing.u, q: 0, sinCantidad: false, recetas: [] });
    if (ing.q === null || ing.q === undefined || ing.q === '') cur.sinCantidad = true; else cur.q += Number(ing.q) * raciones;
    if (cur.recetas.indexOf(r.nombre) === -1) cur.recetas.push(r.nombre);
  });
  const receta = (id) => c.recetas.find((x) => x.id === id);
  const plan = c.plan || {};
  if (c.compraPlan !== false) {
    Object.keys(plan).forEach((di) => MOMENTOS.forEach((m) => ((plan[di] || {})[m[0]] || []).forEach((it) => { const r = receta(it.recetaId); if (r) sumar(r, it.raciones); })));
  }
  (c.cocinar || []).forEach((it) => { const r = receta(it.recetaId); if (r) sumar(r, it.raciones); });
  return Object.keys(map).map((k) => map[k]).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
}

export function cantidadTexto(q, u) {
  if (!q) return u || '';
  const n = Math.round(q * 100) / 100;
  const un = String(u || '');
  if (un === 'g' && n >= 1000) return fmt(n / 1000, 2) + ' kg';
  if (un === 'ml' && n >= 1000) return fmt(n / 1000, 2) + ' L';
  const plural = { lata: 'latas', diente: 'dientes', pizca: 'pizcas', loncha: 'lonchas', rebanada: 'rebanadas', porción: 'porciones', puñado: 'puñados', rodaja: 'rodajas', hoja: 'hojas' };
  return fmt(n, 1) + ' ' + (n > 1 && plural[un] ? plural[un] : un);
}

// Media cebolla no se compra: las unidades sueltas se redondean hacia arriba
const entero = (q, u) => (u === 'ud' ? Math.ceil(q - 0.01) : q);

// La lista lista para pintar: un renglón por alimento (aunque salga en gramos y en cucharadas) y agrupada por pasillos
export function compraPorPasillos(state) {
  const c = state.comida;
  const marcas = c.compra || {};
  const porNombre = {};
  listaCompra(state).forEach((x) => {
    const k = claveNombre(x.nombre);
    const cur = porNombre[k] || (porNombre[k] = { id: k, nombre: x.nombre, keys: [], partes: [], recetas: [], pasillo: pasilloDe(x.nombre, c.pasillos) });
    const m = marcas[x.key];
    const cogido = m === true ? Infinity : Number(m) || 0;
    const falta = Math.max(0, x.q - cogido);
    const hecho = m === true || (cogido > 0 && falta < 0.01);
    cur.keys.push(x.key);
    cur.partes.push({ key: x.key, q: x.q, hecho, texto: cantidadTexto(entero(hecho ? x.q : falta, x.u), x.u), resto: !hecho && cogido > 0 });
    x.recetas.forEach((r) => { if (cur.recetas.indexOf(r) === -1) cur.recetas.push(r); });
  });
  const items = Object.keys(porNombre).map((k) => {
    const x = porNombre[k];
    const hecho = x.partes.every((p) => p.hecho);
    const ver = hecho ? x.partes : x.partes.filter((p) => !p.hecho);
    return { ...x, hecho, cantidad: ver.map((p) => p.texto).filter(Boolean).join(' + '), resto: !hecho && x.partes.some((p) => p.hecho || p.resto) };
  });
  (c.compraExtra || []).forEach((e) => items.push({ id: e.id, extra: true, nombre: e.n, keys: [], recetas: [], cantidad: e.cant || '', hecho: !!e.hecho, pasillo: pasilloDe(e.n, c.pasillos) }));
  const grupos = PASILLOS.map((p) => ({ ...p, items: items.filter((x) => x.pasillo === p.id).sort((a, b) => (a.hecho ? 1 : 0) - (b.hecho ? 1 : 0) || a.nombre.localeCompare(b.nombre, 'es')) })).filter((g) => g.items.length);
  return { grupos, total: items.length, hechos: items.filter((x) => x.hecho).length };
}

// Marcas de la lista al tachar o destachar un renglón
export function marcarCompra(marcas, x, hecho) {
  const m = { ...marcas };
  x.partes.forEach((p) => { if (hecho) m[p.key] = p.q || true; else delete m[p.key]; });
  return m;
}

// Nombre corto para la lista: sin las aclaraciones de cocina ("Arroz (peso en crudo)" → "Arroz")
export function nombreCorto(n) { return String(n || '').replace(/\s*\((?:peso en|cruda?|en crudo|en seco)[^)]*\)/i, '').trim(); }

export function textoCompra(grupos) {
  const out = ['🛒 Lista de la compra'];
  grupos.forEach((g) => {
    const faltan = g.items.filter((x) => !x.hecho);
    if (!faltan.length) return;
    out.push('', g.label.toUpperCase());
    faltan.forEach((x) => out.push('• ' + nombreCorto(x.nombre) + (x.cantidad ? ' — ' + x.cantidad : '')));
  });
  return out.join('\n');
}

// "2 kg de tomates", "leche 2 L", "huevos x12" → { n, cant }
export function leerExtra(texto) {
  const t = String(texto || '').trim();
  let m = t.match(/^(\d+(?:[.,]\d+)?)\s*(kg|g|l|ml|uds?|latas?|botes?|paquetes?|bolsas?|docenas?)?\s+(?:de\s+)?(.+)$/i);
  if (m) return { n: may(m[3]), cant: (m[1] + ' ' + (m[2] || '')).trim() };
  m = t.match(/^(.+?)\s+x?\s*(\d+(?:[.,]\d+)?\s*(?:kg|g|l|ml|uds?|latas?|botes?|paquetes?|bolsas?)?)$/i);
  if (m) return { n: may(m[1]), cant: m[2] };
  return { n: may(t), cant: '' };
}
function may(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : s; }

/* ---------- Menú de la semana automático ---------- */

const REPARTO = { desayuno: 0.25, comida: 0.35, cena: 0.3, snack: 0.1 };

// Rellena SOLO los huecos vacíos de la semana con tus recetas, para acercarse a tus calorías y proteína.
// Tira de favoritas y de tu objetivo, y evita repetir. Devuelve { plan, puestos }.
// evitar: recetas de la semana anterior, para que la nueva sea distinta.
export function rellenarSemana(state, objetivo, azar, evitar) {
  const c = state.comida;
  const rnd = azar || Math.random;
  const kcalDe = (r) => 4 * r.p + 4 * r.c + 9 * r.g;
  const favs = c.favoritos || [];
  const obj = state.nutricion && state.nutricion.objetivo;
  const plan = {};
  const usos = {};
  Object.keys(c.plan || {}).forEach((d) => MOMENTOS.forEach((m) => ((c.plan[d] || {})[m[0]] || []).forEach((it) => { usos[it.recetaId] = (usos[it.recetaId] || 0) + 1; })));
  let puestos = 0;
  for (let i = 0; i < 7; i++) {
    const dia = { desayuno: [], comida: [], cena: [], snack: [], ...((c.plan || {})[i] || {}) };
    MOMENTOS.forEach(([m]) => {
      if (dia[m].length) return;
      const kcal = objetivo && objetivo.kcal ? objetivo.kcal * REPARTO[m] : null;
      const prot = objetivo && objetivo.protG ? objetivo.protG * REPARTO[m] : null;
      const cand = c.recetas.filter((r) => r.tipo === m && kcalDe(r) > 0).map((r) => {
        let rac = kcal ? Math.round((kcal / kcalDe(r)) * 2) / 2 : 1;
        rac = Math.max(1, Math.min(2, rac));
        let pena = (usos[r.id] || 0) * 0.6 + rnd() * 0.25;
        if (evitar && evitar.indexOf(r.id) !== -1) pena += 1.5;
        if (kcal) pena += Math.abs(kcalDe(r) * rac - kcal) / kcal;
        if (prot) pena += Math.max(0, (prot - r.p * rac) / prot) * 0.8;
        if (favs.indexOf(r.id) !== -1) pena -= 0.35;
        if (obj && r.objetivos.indexOf(obj) !== -1) pena -= 0.2;
        return { r, rac, pena };
      }).sort((a, b) => a.pena - b.pena)[0];
      if (!cand) return;
      dia[m] = [{ id: uid(), recetaId: cand.r.id, raciones: cand.rac }];
      usos[cand.r.id] = (usos[cand.r.id] || 0) + 1;
      puestos += 1;
    });
    plan[i] = dia;
  }
  return { plan, puestos };
}
