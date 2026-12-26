import fondoUrl from '../assets/fondo.jpg';

/* =========================================================================
   SECCIÓN 2 · DATOS
   Tema, músculos, tipos de serie, tu rutina actual (semilla), cardio y constantes.
   ========================================================================= */

/* =========================================================================
   TEMA
   ========================================================================= */

export const T = {
  bg: '#0B1615', text: '#F4F8F6',
  muted: 'var(--muted)', dim: 'var(--dim)', // en la pestaña Rutina estas dos variables son casi blancas
  cyan: '#2DD4BF', ac2: '#5EE6A5', acClaro: '#7FF0DF', acRgb: '45,212,191', violet: '#A78BFA', pink: '#F472B6', lime: '#5EE6A5', amber: '#F5B54A', red: '#FF8A7A',
  grad: 'linear-gradient(135deg, #2DD4BF 0%, #5EE6A5 100%)',
};

// Color de acento: cambia con el tema de Ajustes (aplicarTema). En el CSS se usan las variables --ac, --ac2, --ac-claro y --ac-rgb.
export const ACCENT = '#2DD4BF';

export const TEMAS_COLOR = {
  cian:    { nombre: 'Turquesa', ac: '#2DD4BF', ac2: '#5EE6A5', ac3: '#A7F3D0', claro: '#7FF0DF', rgb: '45,212,191' }, // el id se conserva: es el que tienen guardado todos
  azul:    { nombre: 'Azul',     ac: '#4CC2FF', ac2: '#818CF8', ac3: '#F472B6', claro: '#A5E0FF', rgb: '76,194,255' },
  violeta: { nombre: 'Violeta',         ac: '#A78BFA', ac2: '#F472B6', ac3: '#FB7185', claro: '#C4B5FD', rgb: '167,139,250' },
  verde:   { nombre: 'Verde',           ac: '#34D399', ac2: '#A3E635', ac3: '#22D3EE', claro: '#6EE7B7', rgb: '52,211,153' },
  fuego:   { nombre: 'Fuego',           ac: '#FB923C', ac2: '#F472B6', ac3: '#FACC15', claro: '#FDBA74', rgb: '251,146,60' },
};
export const ESCALAS_LETRA = { pequena: ['Pequeña', 0.92], normal: ['Normal', 1], grande: ['Grande', 1.08], muygrande: ['Muy grande', 1.16] };

// Aplica el tema: actualiza T (lo que se pinta desde el código) y las variables CSS (lo que se pinta con estilos)
export function aplicarTema(id, letra) {
  const t = TEMAS_COLOR[id] || TEMAS_COLOR.cian;
  T.cyan = t.ac; T.ac2 = t.ac2; T.acClaro = t.claro; T.acRgb = t.rgb;
  T.grad = 'linear-gradient(135deg, ' + t.ac + ' 0%, ' + t.ac2 + ' 55%, ' + t.ac3 + ' 100%)';
  try {
    const r = document.documentElement.style;
    r.setProperty('--ac', t.ac); r.setProperty('--ac2', t.ac2); r.setProperty('--ac-claro', t.claro); r.setProperty('--ac-rgb', t.rgb);
    const esc = (ESCALAS_LETRA[letra] || ESCALAS_LETRA.normal)[1];
    // Tamaño de letra: se escala toda la pantalla (textos, botones y separaciones a la vez, para que nada se descuadre)
    if (esc === 1) r.removeProperty('zoom'); else r.setProperty('zoom', String(esc));
  } catch (e) { /* sin documento (pruebas): solo cambia T */ }
}

/* Imagen de fondo (comprimida y oscurecida) */
export const BG_IMAGE = fondoUrl;
