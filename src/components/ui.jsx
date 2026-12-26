import { OPCIONES_DESCANSO, textoDescanso } from '../utils/descanso.js';
import React, { useState, useEffect, useContext, createContext, useRef } from 'react';
import ReactDOM from 'react-dom';
import { useBackHandler } from '../native/back.js';
import { ICONO_DE_EMOJI, Icono } from './Icono.jsx';
import { T } from '../data/theme.js';
import { fmt, formatDecimal, num, nz, parseDecimal } from '../utils/format.js';

/* =========================================================================
   CONTEXTO Y COMPONENTES PEQUEÑOS
   ========================================================================= */

export const GymContext = createContext(null);

export function useGym() { return useContext(GymContext); }

export function Chip({ active, onClick, children, accent, style }) {
  const c = accent || T.cyan;
  return (
    <button onClick={onClick} className="font-body chip" style={{
      padding: '9px 14px', borderRadius: 999, fontSize: 13.5, fontWeight: 650, whiteSpace: 'nowrap', flexShrink: 0, cursor: 'pointer',
      border: '1.5px solid ' + (active ? c : 'transparent'), background: active ? c + '2B' : 'var(--caja2)', color: active ? '#FFFFFF' : 'var(--muted)',
      ...style,
    }}>{children}</button>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  const bg = toast.kind === 'pr' ? '#5EE6A5' : toast.kind === 'warn' ? '#F5B54A' : '#F4F8F6';
  const accion = toast.accion;
  return (
    <div role="status" style={{
      position: 'fixed', bottom: 'calc(88px + var(--safe-bottom))', left: '50%', transform: 'translateX(-50%)', zIndex: 130,
      background: bg, color: '#06201B', fontWeight: 650, fontSize: 14, lineHeight: 1.35, width: 'max-content',
      padding: accion ? '8px 8px 8px 16px' : '12px 18px', borderRadius: 16, boxShadow: '0 12px 34px rgba(0,0,0,0.5)', maxWidth: 'min(400px, calc(100% - 32px))', boxSizing: 'border-box', textAlign: accion ? 'left' : 'center',
      display: accion ? 'flex' : 'block', alignItems: 'center', gap: 10,
    }} className="font-body">
      <span>{toast.msg}</span>
      {accion && (
        <button onClick={accion.fn} className="font-body" style={{ flexShrink: 0, background: '#06201B', color: '#F4F8F6', border: 0, borderRadius: 11, padding: '9px 12px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>{accion.label}</button>
      )}
    </div>
  );
}

// Campo numérico que acepta coma o punto decimal en cualquier teclado ("102,5").
// Es un campo de texto con teclado numérico (inputMode decimal) en lugar de un campo de tipo número,
// porque el de tipo número devuelve vacío con la coma en algunos teclados y navegadores y el valor se borraba.
// Mientras escribes se respeta lo que llevas ("7," no se pierde); al salir del campo se muestra con formato.
export function NumInput({ value, onChange, placeholder, className, style, title, onBlur: alSalir }) {
  const [txt, setTxt] = useState(formatDecimal(value));
  const focused = useRef(false);
  useEffect(() => {
    const cur = parseDecimal(txt);
    if (!focused.current || (cur !== undefined && cur !== value)) setTxt(formatDecimal(value));
  }, [value]);
  return (
    <input type="text" inputMode="decimal" autoComplete="off" spellCheck={false} placeholder={placeholder} title={title}
      value={txt}
      onFocus={() => { focused.current = true; }}
      onBlur={() => { focused.current = false; setTxt(formatDecimal(value)); if (alSalir) alSalir(); }}
      onChange={(e) => {
        const t = e.target.value;
        if (t.trim() !== '' && !/^\d*[.,]?\d*$/.test(t.trim())) return; // ignora letras y símbolos
        setTxt(t);
        const v = parseDecimal(t);
        if (v !== undefined && v !== value) onChange(v);
      }}
      className={className} style={style} />
  );
}

// Azul = repeticiones de esta serie ya confirmadas hoy
export const ESTILO_AZUL = { color: 'var(--ac-claro)', background: 'rgba(var(--ac-rgb),0.17)', borderColor: 'transparent' };

export function NumField({ value, onChange, placeholder, w = 56, forceEditable, azul = false, onBlur, plano = false }) {
  const { state } = useGym();
  const editable = forceEditable || state.meta.editMode;
  if (!editable) {
    return <span className="font-body" style={{ width: w, display: 'inline-block', textAlign: 'center', color: T.text, fontWeight: 700, fontSize: 14, padding: '7px 6px' }}>{nz(value) === null ? '—' : formatDecimal(value)}</span>;
  }
  return (
    <NumInput placeholder={placeholder} value={value} onChange={onChange} onBlur={onBlur}
      className="font-body inp" style={plano
        ? { width: w, minWidth: 0, flex: 1, height: 52, fontWeight: 750, fontSize: 22, padding: 0, textAlign: 'center', background: 'transparent', border: 0, boxShadow: 'none', color: azul ? 'var(--ac-claro)' : '#FFFFFF' }
        : { width: w, fontWeight: 700, padding: '8px 4px', textAlign: 'center', ...(azul ? ESTILO_AZUL : {}) }} />
  );
}

// Texto libre: admite espacios, saltos de línea y textos largos
export function TextField({ value, onChange, placeholder, multiline, forceEditable, rows }) {
  const { state } = useGym();
  const editable = forceEditable || state.meta.editMode;
  if (!editable) {
    return <div className="font-body" style={{ color: value ? T.text : T.dim, fontSize: 13, padding: '8px 2px', fontStyle: value ? 'normal' : 'italic', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{value || placeholder || '—'}</div>;
  }
  if (multiline) {
    const text = value || '';
    const autoRows = rows || Math.max(3, Math.min(10, text.split('\n').length + Math.floor(text.length / 40)));
    return <textarea value={text} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} rows={autoRows} className="font-body inp" style={{ resize: 'vertical', fontSize: 13, lineHeight: 1.5 }} />;
  }
  return <input type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="font-body inp" style={{ fontSize: 13 }} />;
}

export function SectionTitle({ emoji, children, style, accion }) {
  const icono = ICONO_DE_EMOJI[emoji];
  return (
    <div className="font-display" style={{ color: T.text, fontSize: 19, fontWeight: 750, letterSpacing: '-0.015em', display: 'flex', alignItems: 'center', gap: 9, margin: '22px 0 10px', ...style }}>
      {emoji && <span style={{ color: T.cyan, display: 'inline-flex' }}>{icono ? <Icono n={icono} size={21} /> : emoji}</span>}
      <span style={{ flex: 1 }}>{children}</span>
      {accion}
    </div>
  );
}

export function Card({ children, style, testid }) {
  return <div className="card" style={style} data-testid={testid}>{children}</div>;
}

export function Label({ children, style }) {
  return <div className="font-body lbl" style={style}>{children}</div>;
}

// Botón de editar / bloquear (el modo edición es global: sirve para todas las pestañas)
// El candado está en la cabecera (🔒/🔓). Bloqueado no ocupa nada; en modo edición se ve un aviso fino
// que también sirve para bloquear, y en la rutina el botón de rellenar objetivos.
export function EditLockBar({ showFill }) {
  const { state, toggleEditMode, rellenarObjetivosFaltantes } = useGym();
  if (!state.meta.editMode) return null;
  return (
    <div style={{ marginBottom: 12 }}>
      <button onClick={toggleEditMode} data-testid="aviso-edicion" className="font-body" style={{
        width: '100%', background: 'rgba(245,181,74,0.16)', color: '#FCD34D', border: 0,
        borderRadius: 14, padding: '12px 14px', fontWeight: 700, fontSize: 14, cursor: 'pointer',
      }}>
        🔓 Modo edición · toca aquí o en 🔓 para bloquear
      </button>
      {showFill && (
        <button onClick={rellenarObjetivosFaltantes} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 8, padding: '9px', fontSize: 13.5 }}>
          🧮 Rellenar objetivos que faltan (+12,5%)
        </button>
      )}
    </div>
  );
}

export function MiniBtn({ onClick, disabled, children, title, style }) {
  return <button title={title} disabled={disabled} onClick={onClick} className="font-body mini" style={style}>{children}</button>;
}

/* =========================================================================
   VENTANAS, CONFIRMACIÓN Y DESLIZAR
   ========================================================================= */

// Ventana a pantalla completa (dentro de la app, sin usar window.open ni alert)
// El botón Atrás de Android (o Escape en el PC) cierra la ventana en vez de salir de la app
export function Modal({ title, onClose, children, wide }) {
  useBackHandler(true, onClose);
  return ReactDOM.createPortal(
    <div className="font-body" style={{ position: 'fixed', inset: 0, zIndex: 95, background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: 'calc(14px + var(--safe-top)) 16px 8px', flexShrink: 0 }}>
        <div className="font-display" style={{ color: T.text, fontSize: 23, fontWeight: 750, lineHeight: 1.15, letterSpacing: '-0.02em', minWidth: 0 }}>{title}</div>
        <button onClick={onClose} className="font-body btn btn-ghost" style={{ padding: '8px 14px', flexShrink: 0, borderRadius: 999 }}>✕ Cerrar</button>
      </div>
      <div className="gt-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', padding: '4px 16px calc(30px + var(--safe-bottom) + var(--kb-pad, 0px))', maxWidth: wide ? 'none' : 460, width: '100%', boxSizing: 'border-box', margin: '0 auto' }}>{children}</div>
    </div>,
    document.body
  );
}

export function ConfirmDialog({ dlg, onClose }) {
  if (!dlg) return null;
  return <ConfirmDialogAbierto dlg={dlg} onClose={onClose} />;
}

function ConfirmDialogAbierto({ dlg, onClose }) {
  useBackHandler(true, onClose);
  return (
    <div onClick={onClose} style={{ position: 'absolute', inset: 0, zIndex: 120, background: 'rgba(7,14,13,0.8)', WebkitBackdropFilter: 'blur(4px)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div onClick={(e) => e.stopPropagation()} className="card" style={{ maxWidth: 360, width: '100%', padding: 20, textAlign: 'center', borderColor: dlg.danger === false ? 'rgba(var(--ac-rgb),0.4)' : 'rgba(251,113,133,0.35)', background: 'var(--caja)' }}>
        <div className="font-display" style={{ color: T.text, fontSize: 22, fontWeight: 700, marginBottom: 8 }}>{dlg.title || '¿Confirmar?'}</div>
        {dlg.text && <p className="font-body" style={{ color: '#D5E2DE', fontSize: 13, lineHeight: 1.5, margin: '0 0 18px', whiteSpace: 'pre-wrap' }}>{dlg.text}</p>}
        <div style={{ display: 'flex', gap: 8 }}>
          <button onClick={onClose} className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13 }}>Cancelar</button>
          <button onClick={() => { const fn = dlg.onConfirm; onClose(); if (fn) fn(); }} className="font-body btn"
            style={{ flex: 1, background: dlg.danger === false ? 'var(--ac)' : '#FF9C8A', color: '#06201B' }}>{dlg.confirmLabel || 'Confirmar'}</button>
        </div>
      </div>
    </div>
  );
}

// Devuelve manejadores táctiles: deslizar a la izquierda / derecha (con umbral para no confundirlo con el scroll vertical)
export function useSwipe(onLeft, onRight) {
  const st = useRef(null);
  return {
    onTouchStart: (e) => { const t = e.touches[0]; st.current = { x: t.clientX, y: t.clientY }; },
    onTouchEnd: (e) => {
      if (!st.current) return;
      const t = e.changedTouches[0];
      const dx = t.clientX - st.current.x, dy = t.clientY - st.current.y;
      st.current = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.6) { if (dx < 0) onLeft(); else onRight(); }
    },
  };
}

export function LabeledNum({ label, value, onChange, placeholder, suffix }) {
  return (
    <div style={{ flex: 1, minWidth: 0 }}>
      <Label>{label}</Label>
      <div style={{ position: 'relative' }}>
        <NumInput value={value} placeholder={placeholder} onChange={onChange} className="font-body inp" style={{ fontWeight: 700, paddingRight: suffix ? 38 : 10 }} />
        {suffix && <span className="font-body" style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', color: T.dim, fontSize: 13 }}>{suffix}</span>}
      </div>
    </div>
  );
}

export function SupRow({ label, value, highlight }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, padding: '8px 0', borderTop: '1px solid var(--line)' }}>
      <span className="font-body" style={{ color: T.muted, fontSize: 13 }}>{label}</span>
      <span className="font-body" style={{ color: highlight ? '#FCD34D' : T.text, fontWeight: 700, fontSize: 13.5, textAlign: 'right' }}>{value}</span>
    </div>
  );
}

// Barra de progreso simple
export function Bar({ pct, color, height }) {
  return (
    <div style={{ height: height || 10, borderRadius: 999, background: 'var(--caja2)', overflow: 'hidden' }}>
      <div style={{ height: '100%', width: Math.max(0, Math.min(100, pct)) + '%', borderRadius: 999, background: color, transition: 'width .3s' }} />
    </div>
  );
}

// Anillo de progreso. children va en el centro.
export function Anillo({ pct, size = 92, grosor = 9, color, fondo = 'var(--caja2)', children }) {
  const r = (size - grosor) / 2, largo = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(100, pct || 0)) / 100;
  return (
    <div style={{ position: 'relative', width: size, height: size, flexShrink: 0 }}>
      <svg width={size} height={size} viewBox={'0 0 ' + size + ' ' + size} aria-hidden="true" style={{ display: 'block', transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: fondo }} strokeWidth={grosor} />
        {p > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" style={{ stroke: color || 'var(--ac)', transition: 'stroke-dashoffset .4s' }} strokeWidth={grosor} strokeLinecap="round" strokeDasharray={largo} strokeDashoffset={largo * (1 - p)} />}
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>{children}</div>
    </div>
  );
}

// Estilo de las "pastillas" de información (récord, objetivo…) con el color que se le pase
export function chipStyle(color) {
  return { fontSize: 13, fontWeight: 600, color: '#FFFFFF', background: color + '26', borderRadius: 999, padding: '4px 10px' };
}

// Estilo de etiqueta con el color de acento del tema (función: el tema puede cambiar)
export function chipAcento() { return chipStyle(T.cyan); }

export function Stepper({ value, onChange, min, max, step, suffix }) {
  const st = step || 1;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
      <MiniBtn disabled={value <= min} onClick={() => onChange(Math.max(min, Math.round((value - st) * 100) / 100))}>−</MiniBtn>
      <span className="font-display" style={{ color: T.text, fontSize: 22, fontWeight: 700, minWidth: 64, textAlign: 'center' }}>{fmt(value, 2)}{suffix ? ' ' + suffix : ''}</span>
      <MiniBtn disabled={value >= max} onClick={() => onChange(Math.min(max, Math.round((value + st) * 100) / 100))}>+</MiniBtn>
    </div>
  );
}

export function MacroLine({ t, small }) {
  return (
    <span className="font-body" style={{ fontSize: small ? 11 : 12, color: T.muted }}>
      <b style={{ color: T.text }}>{Math.round(num(t.kcal)) + ' kcal'}</b>{' · P ' + fmt(num(t.p), 0) + ' · C ' + fmt(num(t.c), 0) + ' · G ' + fmt(num(t.g), 0)}
    </span>
  );
}

/* ---------- Check de opciones ---------- */

export function CheckRow({ on, onClick, children }) {
  return (
    <div onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0', cursor: 'pointer' }}>
      <span style={{ width: 22, height: 22, borderRadius: 7, border: '2px solid ' + (on ? T.cyan : 'var(--line2)'), background: on ? T.cyan : 'transparent', color: '#06201B', fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>{on ? '✓' : ''}</span>
      <span className="font-body" style={{ color: T.text, fontSize: 13 }}>{children}</span>
    </div>
  );
}

// Selector de descanso en minutos y segundos (30 s, 1 minuto, 1 minuto y medio…)
export function DescansoPicker({ value, onChange }) {
  const v = Number(value) || 90;
  const opciones = OPCIONES_DESCANSO.some((o) => o.valor === v) ? OPCIONES_DESCANSO : OPCIONES_DESCANSO.concat([{ valor: v, texto: textoDescanso(v) }]).sort((a, b) => a.valor - b.valor);
  return (
    <select className="inp" value={v} onChange={(e) => onChange(Number(e.target.value))} aria-label="Descanso entre series">
      {opciones.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>)}
    </select>
  );
}


/* Selector de apartados dentro de una pestaña (Entreno: Rutina · Cardio · Movilidad; Comida: Hoy · Semana…) */
export function Segmentos({ opciones, valor, onChange, testid }) {
  return (
    <div role="tablist" data-testid={testid} style={{ display: 'flex', gap: 2, background: 'var(--caja)', borderRadius: 16, padding: 4, marginBottom: 14, overflowX: 'auto' }}>
      {opciones.map(([k, label]) => {
        const on = k === valor;
        return (
          <button key={k} type="button" role="tab" aria-selected={on} onClick={() => onChange(k)} className="font-body" style={{
            flex: '1 1 auto', border: 0, borderRadius: 12, padding: '11px 7px', fontWeight: 700, fontSize: 13.5, cursor: 'pointer', whiteSpace: 'nowrap',
            background: on ? 'var(--ac)' : 'transparent', color: on ? '#06201B' : T.muted, transition: 'background .15s',
          }}>{label}</button>
        );
      })}
    </div>
  );
}
