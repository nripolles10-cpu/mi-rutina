import React from 'react';

/* Iconos de línea (24×24). Una sola forma de dibujarlos en toda la app: <Icono n="pesa" /> */
const D = {
  hoy: <><path d="M4 11.2 12 4l8 7.2V19a1.6 1.6 0 0 1-1.6 1.6H5.600A1.6 1.600 0 0 1 4 19z" /><path d="M9.500 20.500v-6h5v6" /></>,
  pesa: <><path d="M7 7.500v9M17 7.500v9M4 9.500v5M20 9.500v5M7 12h10" /></>,
  comida: <><path d="M7 3.500v6.200a2.300 2.300 0 0 1-4.500 0V3.500M4.750 3.500V20.500M17.500 13.500V20.500M17.500 13.500c-2 0-3-1.700-3-4.500 0-3.200 1.300-5.500 3-5.500z" transform="translate(1.500)" /></>,
  grafica: <><path d="M4 19.500h16" /><path d="M5 15l4.500-5 3.500 3 6-7" /><path d="M15 6h4v4" /></>,
  mas: <><rect x="4" y="4" width="6.500" height="6.500" rx="2" /><rect x="13.500" y="4" width="6.500" height="6.500" rx="2" /><rect x="4" y="13.500" width="6.500" height="6.500" rx="2" /><rect x="13.500" y="13.500" width="6.500" height="6.500" rx="2" /></>,
  ajustes: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2.200" /><circle cx="9" cy="17" r="2.200" /></>,
  candado: <><rect x="5" y="10.500" width="14" height="10" rx="2.500" /><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500" /></>,
  abierto: <><rect x="5" y="10.500" width="14" height="10" rx="2.500" /><path d="M8 10.500V8a4 4 0 0 1 7.700-1.500" /></>,
  reloj: <><circle cx="12" cy="13" r="7.500" /><path d="M12 9v4l2.500 2M9.500 2.500h5" /></>,
  agua: <path d="M12 3.500c3.500 4 6 7 6 10.200a6 6 0 0 1-12 0C6 10.500 8.500 7.500 12 3.500z" />,
  llama: <path d="M12 3c.5 3.500 5.500 5.500 5.500 11a5.500 5.500 0 0 1-11 0c0-2 .8-3.500 2-4.700.3 1.500 1 2.200 1.800 2.500C10 8.500 10.500 5 12 3z" />,
  check: <path d="M5 12.500l4.500 4.500L19 7.500" />,
  subir: <path d="M12 19V5.500M6 11l6-6 6 6" />,
  chevron: <path d="M9 5.500l6.500 6.500L9 18.500" />,
  abajo: <path d="M5.500 9l6.500 6.500L18.500 9" />,
  cerrar: <path d="M6 6l12 12M18 6L6 18" />,
  sumar: <path d="M12 5v14M5 12h14" />,
  restar: <path d="M5 12h14" />,
  carro: <><path d="M3 4.500h2.500l2 11h10l2-8H6.200" /><circle cx="9" cy="19.500" r="1.400" /><circle cx="16.500" cy="19.500" r="1.400" /></>,
  receta: <><path d="M5 4.500h10.500A2.500 2.500 0 0 1 18 7v13.500H7.500A2.500 2.500 0 0 1 5 18z" /><path d="M8.500 9h6M8.500 12.500h6" /></>,
  semana: <><rect x="4" y="5.500" width="16" height="15" rx="3" /><path d="M4 10.500h16M8.500 3.500v4M15.500 3.500v4" /></>,
  diana: <><circle cx="12" cy="12" r="8.500" /><circle cx="12" cy="12" r="4.500" /><circle cx="12" cy="12" r=".8" fill="currentColor" /></>,
  correr: <><circle cx="14.500" cy="4.800" r="1.800" /><path d="M7 10l3.500-2.300 3.500 2-2 4 3 2.500V21M12 13.700 9.500 17 5.500 17.500M14 9.700l1.500 2.300h3" /></>,
  estirar: <><circle cx="12" cy="5" r="1.800" /><path d="M12 7v7M5.500 9.500 12 9l6.500.5M12 14l-5.500 5.500h11L12 14" /></>,
  pastilla: <><rect x="2.800" y="8.200" width="18.400" height="7.600" rx="3.800" transform="rotate(-45 12 12)" /><path d="M9.300 9.300l5.400 5.400" /></>,
  calcular: <><rect x="5" y="3.500" width="14" height="17" rx="3" /><path d="M8.500 8h7M8.500 12.500h.01M12 12.500h.01M15.500 12.500h.01M8.500 16.500h.01M12 16.500h3.500" /></>,
  discos: <><circle cx="12" cy="12" r="8.500" /><circle cx="12" cy="12" r="2.500" /></>,
  libro: <><path d="M4 5.500c3-1.200 5.500-1 8 .8v13c-2.500-1.800-5-2-8-.8zM20 5.500c-3-1.200-5.500-1-8 .8v13c2.500-1.800 5-2 8-.8z" /></>,
  copia: <><path d="M12 3.500l7.500 3v5c0 4.500-3 7.700-7.500 9-4.500-1.300-7.500-4.500-7.500-9v-5z" /><path d="M9 12l2.200 2.200L15.300 10" /></>,
  aviso: <><path d="M6 16.500V11a6 6 0 0 1 12 0v5.500l1.500 1.500h-15z" /><path d="M10 20.500h4" /></>,
  persona: <><circle cx="12" cy="8" r="3.800" /><path d="M4.800 20c.8-3.800 3.600-5.800 7.200-5.800s6.400 2 7.200 5.800" /></>,
  nota: <><path d="M5 5.500A1.500 1.500 0 0 1 6.500 4H17a2 2 0 0 1 2 2v8l-5.500 6h-7A1.500 1.500 0 0 1 5 18.500z" /><path d="M8.500 9h7M8.500 12.500h4" /></>,
  trofeo: <><path d="M8 4.500h8v5.500a4 4 0 0 1-8 0zM8 6H4.800c0 3 1.200 4.700 3.500 5M16 6h3.200c0 3-1.200 4.700-3.500 5M12 14v3.500M8.500 20h7" /></>,
  rayo: <path d="M13 3 5.500 13.500H11L10 21l8-11h-5.500z" />,
  bolsa: <><path d="M5.500 8.500h13l1 11.500h-15z" /><path d="M9 11V7a3 3 0 0 1 6 0v4" /></>,
  enviar: <><path d="M12 15V4M8 7.500 12 3.500l4 4" /><path d="M5 12.500v6A1.500 1.500 0 0 0 6.500 20h11a1.500 1.500 0 0 0 1.500-1.500v-6" /></>,
  copiar: <><rect x="8.500" y="8.500" width="11" height="11" rx="2.500" /><path d="M5 15.500V7A2.500 2.500 0 0 1 7.500 4.500h8" /></>,
  estrella: <path d="M12 4l2.500 5.200 5.700.8-4.100 4 1 5.700L12 17l-5.100 2.700 1-5.700-4.100-4 5.700-.8z" />,
  varita: <><path d="M5 19 15.500 8.500M14 4.500v3M19.500 10h-3M18.500 5.500l-2 2" /><path d="M17.500 14v2.500M16.200 15.200h2.500" /></>,
  buscar: <><circle cx="11" cy="11" r="6.500" /><path d="M16 16l4.500 4.500" /></>,
  camara: <><path d="M4 8.500A1.500 1.500 0 0 1 5.500 7H8l1.500-2.500h5L16 7h2.500A1.500 1.500 0 0 1 20 8.500V18a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18z" /><circle cx="12" cy="13" r="3.500" /></>,
  // Pasillos del súper
  verdura: <><path d="M12 20.500V11M12 14c-4.500 0-7-2.500-7-7 4.500 0 7 2.500 7 7zM12 11.500c0-3.800 2-6 6.500-6.500 0 4.500-2.500 6.500-6.500 6.500z" /></>,
  fruta: <><path d="M12 8c-2-1.500-7-1.200-7 4.300 0 4 2.500 8.200 5 8.200 1 0 1.300-.5 2-.5s1 .5 2 .5c2.500 0 5-4.200 5-8.200C19 6.800 14 6.500 12 8zM12 8c0-2 .8-3.500 2.500-4.500" /></>,
  carne: <><path d="M15.500 4.500a5 5 0 0 1 3.500 8.500c-3 3-6.500 2-8.500 4l-1.500 1.500a2 2 0 1 1-3-.5 2 2 0 1 1-.5-3L7 13.500c2-2 1-5.500 4-8.500a6 6 0 0 1 4.500-.5z" /></>,
  pescado: <><path d="M3.500 12c3-4.500 9-5.500 13-1.500l4-3v9l-4-3c-4 4-10 3-13-1.500z" /><path d="M8 11.500h.01" /></>,
  lacteos: <><path d="M9 3.500h6M9.500 3.500v3.500L7 10.500v9a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-9L14.500 7V3.500M7 13.500h10" /></>,
  pan: <><path d="M6 11C3.500 10 4 5.500 8 5.500h8c4 0 4.500 4.500 2 5.500v7.500a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1zM10 9.500v3M14 9.500v3" /></>,
  despensa: <><path d="M4 11.500h16c0 5-3 8.500-8 8.500s-8-3.500-8-8.500zM8 8c0-1.500 1.500-1.500 1.500-3M12.500 8c0-1.500 1.500-1.500 1.500-3" /></>,
  botes: <><rect x="6.500" y="7.500" width="11" height="13" rx="2.500" /><path d="M8 4h8v3.500H8zM6.500 12h11M6.500 16.500h11" /></>,
  frutos: <><path d="M12 20.500c-4 0-6.500-3-6.500-6.500S8 9 12 9s6.500 1.500 6.500 5-2.500 6.500-6.500 6.500zM5 10.500C5.500 6.500 8 5 12 5s6.500 1.500 7 5.500M12 5V3" /></>,
  especias: <><path d="M8.500 8.500h7l1 10a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2zM9 8.500C9 5.500 10 4 12 4s3 1.500 3 4.500M11 6.500h.01M13 6.500h.01" /></>,
  proteina: <><path d="M7 8h10l-1 11.500a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1zM6.500 5h11v3h-11zM8 13h8" /></>,
  otros: <><path d="M5.500 8.500h13l1 11.500h-15z" /><path d="M9 11V7a3 3 0 0 1 6 0v4" /></>,
};

export function Icono({ n, size = 22, grosor = 1.8, style, relleno }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={relleno ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={grosor} strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, display: 'block', ...style }}>
      {D[n] || D.otros}
    </svg>
  );
}

// Los títulos antiguos llevaban un emoji: aquí se cambia por su icono
export const ICONO_DE_EMOJI = {
  '👤': 'persona', '📱': 'aviso', '🔔': 'aviso', '🏋️': 'pesa', '🎨': 'varita', '🔥': 'llama', '📅': 'semana', '📊': 'grafica', '🎯': 'diana', '📈': 'grafica',
  '🏆': 'trofeo', '🛒': 'carro', '💊': 'pastilla', '🧮': 'calcular', '📖': 'libro', '💡': 'rayo', '💾': 'copia', '🌐': 'copia', '📤': 'enviar', '📥': 'abajo', '🔄': 'copiar',
  '📏': 'calcular', '📸': 'camara', '🏅': 'trofeo', '🛟': 'copia', '♻️': 'copiar',
};
