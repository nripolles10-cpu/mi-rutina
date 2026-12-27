import React from 'react';

export function GlobalStyle() {
  return (
    <style>{`
      :root {
        --bg: #0B1615; --caja: #13221F; --caja2: #1C2F2B; --caja3: #26403A; --line: #223530; --line2: #35504A;
        --muted: #AFC2BD; --dim: #8BA09B;
        /* Áreas seguras (notch y barra de gestos). En Android, Capacitor rellena --safe-area-inset-*; en el navegador se usa env() */
        --safe-top: var(--safe-area-inset-top, env(safe-area-inset-top, 0px));
        --safe-bottom: var(--safe-area-inset-bottom, env(safe-area-inset-bottom, 0px));
        --kb-pad: 0px;
        /* Color de acento (Ajustes → Apariencia) */
        --ac: #2DD4BF; --ac2: #5EE6A5; --ac-claro: #7FF0DF; --ac-rgb: 45,212,191;
      }
      /* Pestaña Rutina: el texto secundario gris pasa a blanco / casi blanco para leerse mejor */
      .rutina-scope { --muted: #DCE8E4; --dim: #B4C6C1; }
      .rutina-scope .lbl { color: #E3EEEA; }
      html, body, #root { background: var(--bg); margin:0; height:100%; }
      * { -webkit-tap-highlight-color: transparent; }
      .font-display { font-family: 'Figtree Variable', system-ui, sans-serif; font-variant-numeric: tabular-nums; }
      .font-body { font-family: 'Figtree Variable', system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif; }
      .gt-scroll { scrollbar-width: none; }
      .gt-scroll::-webkit-scrollbar { display: none; }
      input, textarea, select, button { outline: none; font-family: inherit; }
      button:focus-visible, select:focus-visible, [role=button]:focus-visible { outline: 2px solid var(--ac); outline-offset: 2px; }
      input[type=number]::-webkit-inner-spin-button, input[type=number]::-webkit-outer-spin-button { -webkit-appearance: none; margin: 0; }
      input[type=number] { -moz-appearance: textfield; }
      input[type=date], input[type=time] { color-scheme: dark; min-height: 44px; }

      .card { position: relative; box-sizing: border-box; background: var(--caja); border: 1px solid transparent; border-radius: 22px; padding: 16px; }
      .lbl { color: var(--muted); font-size:13.5px; font-weight:650; margin-bottom:7px; }
      .inp {
        width:100%; box-sizing:border-box; background: var(--caja2); border:1.5px solid transparent; border-radius:13px;
        color:#F4F8F6; font-size:15px; padding:11px 12px; transition: border-color .15s;
      }
      .card .card .inp, .hueco .inp { background: #0F1C1A; }
      .inp:focus { border-color:var(--ac); }
      .inp::placeholder { color:#7C918C; }
      .btn { display:inline-flex; align-items:center; justify-content:center; gap:8px; text-align:center; font-weight:700; font-size:14px; border-radius:15px; padding:12px 14px; min-height:44px; cursor:pointer; border:1px solid transparent; transition: transform .12s, opacity .15s; }
      .btn:active { transform: scale(0.98); }
      .btn:disabled { opacity:.4; cursor:default; }
      .btn-primary { background: var(--ac); color:#06201B; }
      .btn-ghost { background: var(--caja2); color:#E3EEEA; }
      .btn-danger { background: rgba(255,138,122,0.13); color:#FFB4A8; }
      .mini {
        width:40px; height:40px; border-radius:13px; border:0; background: var(--caja2); color:#F4F8F6; font-size:16px; font-weight:700; cursor:pointer;
        display:inline-flex; align-items:center; justify-content:center; padding:0; flex-shrink:0;
      }
      .mini:disabled { opacity:.3; cursor:default; }
      .arrow-btn, .hbtn {
        background: var(--caja2); border:0; color:#F4F8F6; width:44px; height:44px; border-radius:999px; cursor:pointer; flex-shrink:0; line-height:1; padding:0;
        display:inline-flex; align-items:center; justify-content:center; white-space:nowrap; font-weight:700;
      }
      .arrow-btn { font-size:22px; }
      .hbtn:disabled { opacity:.3; cursor:default; }
      .set-select { box-sizing:border-box; font-weight:650; font-size:13.5px; border-radius:999px; border:0; padding:9px 12px; cursor:pointer; max-width:100%; }
      .tocable { cursor:pointer; border:0; text-align:left; color:inherit; font:inherit; width:100%; }
      .tocable:active { transform: scale(0.985); }
      .sin-barra { scrollbar-width:none; }
      .sin-barra::-webkit-scrollbar { display:none; }
      .mayus::first-letter { text-transform: uppercase; }
      span.mayus { display:inline-block; }
      .num { font-variant-numeric: tabular-nums; }
      /* Rejilla de dos en dos: la última, si se queda sola, ocupa la fila entera */
      .fichas > :last-child:nth-child(odd) { grid-column: 1 / -1; min-height: 0 !important; flex-direction: row !important; justify-content: flex-start !important; align-items: center; gap: 14px !important; }
      .fichas > :last-child:nth-child(odd) > :first-child { width: auto !important; }
      /* Fila horizontal de tarjetas que se sale por los lados de la pantalla */
      .carril { display:flex; gap:10px; overflow-x:auto; margin:0 -16px; padding:0 16px 2px; scroll-snap-type:x proximity; scrollbar-width:none; }
      .carril::-webkit-scrollbar { display:none; }
      .carril > * { scroll-snap-align:start; scroll-margin-left:16px; }
      .entra { animation: entra .25s ease-out; }
      @keyframes entra { from { opacity:0; transform: translateY(6px); } }
      @media (prefers-reduced-motion: reduce) { * { transition: none !important; animation: none !important; } }
    `}</style>
  );
}
