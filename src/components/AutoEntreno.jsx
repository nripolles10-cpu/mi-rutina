import React, { useEffect, useMemo, useState } from 'react';
import { Card, CheckRow, Label, useGym } from './ui.jsx';
import { Icono } from './Icono.jsx';
import { T } from '../data/theme.js';
import { Native } from '../native/index.js';
import { addDays, fmt, fmtDateLong, fromYmd, ymd } from '../utils/format.js';
import { DIAS_CORTOS, DIAS_LARGOS } from '../utils/cardio.js';
import { autoDe, deducirSemana, idsDelDia, porRevisar, registroDe } from '../utils/auto.js';
import { comidaAutoDe, comidasPorRevisar } from '../utils/comidaAuto.js';
import { aplicarSugerencia, indicePrincipal, pesoReps, sugerenciaProgresion } from '../utils/progresion.js';

/* =========================================================================
   Lo que la app hace sola con el entreno: días de la semana, entrenos apuntados y pesos que toca cambiar
   ========================================================================= */

export const mayus = (t) => (t ? t.charAt(0).toUpperCase() + t.slice(1) : t);

export function asignarSemana(prev, dayId, k) {
  const hoyK = ymd(new Date());
  return { ...prev, days: prev.days.map((d) => (d.id === dayId
    ? (d.semana === k ? { ...d, semana: null, semanaDesde: null } : { ...d, semana: k, semanaDesde: hoyK })
    : d.semana === k ? { ...d, semana: null, semanaDesde: null } : d)) };
}

export function BotonesSemana({ day }) {
  const { commit } = useGym();
  return (
    <div data-asignar style={{ display: 'flex', gap: 5, marginTop: 10 }}>
      {DIAS_CORTOS.map((l, k) => {
        const on = day.semana === k + 1;
        return (
          <button key={l} type="button" onClick={() => commit((prev) => asignarSemana(prev, day.id, k + 1))} aria-pressed={on} aria-label={'Asignar ' + DIAS_LARGOS[k]} className="font-body"
            style={{ flex: 1, minWidth: 0, height: 40, borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: 13.5, border: 0, background: on ? 'var(--ac)' : 'var(--caja2)', color: on ? '#06201B' : 'var(--muted)' }}>{l}</button>
        );
      })}
    </div>
  );
}

// Si aún no has dicho qué día haces cada entreno, se deduce de tu historial y se aplica con un toque
export function ProponerSemana() {
  const { state, commitDeshacible } = useGym();
  const [aMano, setAMano] = useState(false);
  const prop = useMemo(() => deducirSemana(state, new Date()), [state.exercises, state.entrenosHechos, state.days]);
  const dias = state.days || [];
  if (!dias.length || (dias.some((d) => d.semana) && !aMano)) return null;
  const claros = dias.filter((d) => prop[d.id]).sort((a, b) => prop[a.id] - prop[b.id]);
  const aplicar = () => commitDeshacible((prev) => {
    const hoyK = ymd(new Date());
    return { ...prev, days: prev.days.map((d) => (prop[d.id] ? { ...d, semana: prop[d.id], semanaDesde: hoyK } : d)) };
  }, 'Semana guardada ✓');
  return (
    <Card testid="proponer-semana" style={{ marginBottom: 12 }}>
      <div style={{ fontWeight: 750, fontSize: 18, letterSpacing: '-0.01em' }}>{claros.length && !aMano ? '¿Esta es tu semana?' : '¿Qué día haces cada entreno?'}</div>
      <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, marginTop: 4 }}>{claros.length && !aMano ? 'Lo he sacado de tu historial. Con esto sé qué toca hoy y te lo apunto solo.' : 'Con esto sé qué toca hoy y te lo apunto solo. Lo que no tenga día fijo, déjalo sin marcar.'}</div>
      {claros.length > 0 && !aMano ? (
        <>
          <div style={{ marginTop: 10 }}>
            {claros.map((d) => (
              <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, padding: '10px 0', borderTop: '1px solid var(--line)', fontSize: 15 }}>
                <span style={{ color: T.muted }}>{mayus(DIAS_LARGOS[prop[d.id] - 1])}</span><b style={{ fontWeight: 650, textAlign: 'right' }}>{d.label}</b>
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button onClick={() => setAMano(true)} className="btn btn-ghost" style={{ flex: 1 }}>Cambiar</button>
            <button onClick={aplicar} className="btn btn-primary" style={{ flex: 2 }}>Sí, es esta</button>
          </div>
        </>
      ) : (
        <>
          {dias.map((d) => <div key={d.id} style={{ marginTop: 14 }}><div style={{ fontWeight: 650, fontSize: 15 }}>{d.label}</div><BotonesSemana day={d} /></div>)}
          {aMano && <button onClick={() => setAMano(false)} className="btn btn-primary" style={{ width: '100%', marginTop: 14 }}>Listo</button>}
        </>
      )}
    </Card>
  );
}

/* ---------- Entrenos apuntados solos ---------- */
export function EntrenosApuntados() {
  const { state, noHeIdo, noLoComi, verApuntados } = useGym();
  const lista = porRevisar(state);
  const menu = comidasPorRevisar(state, new Date());
  if (!lista.length && !menu.length) return null;
  const ayer = ymd(addDays(new Date(), -1)), hoy = ymd(new Date());
  const cuando = (k) => (k === hoy ? 'Hoy' : k === ayer ? 'Ayer' : mayus(fmtDateLong(fromYmd(k).toISOString())));
  return (
    <Card testid="apuntados" style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontWeight: 750, fontSize: 17 }}><span style={{ color: '#5EE6A5' }}><Icono n="check" size={20} grosor={2.4} /></span>Lo he apuntado por ti</div>
      {lista.map((x) => (
        <div key={x.fecha} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px solid var(--line)', marginTop: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 650, fontSize: 15 }}>{x.day ? x.day.label : 'Entreno'}</div>
            <div style={{ color: T.muted, fontSize: 13.5 }}>{cuando(x.fecha)}, con tus pesos</div>
          </div>
          <button onClick={() => noHeIdo(x.fecha)} className="btn btn-ghost" style={{ flexShrink: 0 }}>No fui</button>
        </div>
      ))}
      {menu.map((x) => (
        <div key={'menu_' + x.fecha} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 0', borderTop: '1px solid var(--line)', marginTop: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 650, fontSize: 15 }}>Menú de ayer</div>
            <div className="num" style={{ color: T.muted, fontSize: 13.5 }}>{x.comidas} {x.comidas === 1 ? 'plato' : 'platos'}, {fmt(x.kcal, 0)} kcal</div>
          </div>
          <button onClick={() => noLoComi(x.fecha)} className="btn btn-ghost" style={{ flexShrink: 0 }}>No lo comí</button>
        </div>
      ))}
      <button onClick={verApuntados} className="btn btn-primary" style={{ width: '100%', marginTop: 6 }}>Todo bien</button>
    </Card>
  );
}

/* ---------- Pesos que toca cambiar en un día ---------- */
export function cambiosDelDia(state, day, hoyK) {
  if (!day) return [];
  return idsDelDia(day, state.exercises).map((id) => {
    const ex = state.exercises[id];
    if (registroDe(ex, hoyK)) return null; // hoy ya está hecho: el cambio es para la próxima vez
    const s = sugerenciaProgresion(ex);
    if (s.peso === null) return null;
    return { id, ex, s, ahora: pesoReps(ex.currentSets[indicePrincipal(ex.currentSets)]).peso };
  }).filter(Boolean);
}

export function TocaSubir({ day, titulo }) {
  const { state, commitDeshacible } = useGym();
  const hoyK = ymd(new Date());
  const lista = useMemo(() => cambiosDelDia(state, day, hoyK), [state.exercises, day, hoyK]);
  if (!lista.length) return null;
  const poner = (xs) => commitDeshacible((prev) => {
    const exercises = { ...prev.exercises };
    xs.forEach((x) => { exercises[x.id] = { ...exercises[x.id], currentSets: aplicarSugerencia(exercises[x.id], x.s) }; });
    return { ...prev, exercises };
  }, xs.length === 1 ? xs[0].ex.name + ' a ' + fmt(xs[0].s.peso, 2) + ' kg ✓' : xs.length + ' pesos cambiados ✓');
  return (
    <Card testid="toca-subir" style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
        <div style={{ fontWeight: 750, fontSize: 18, letterSpacing: '-0.01em' }}>{titulo}</div>
        {lista.length > 1 && <button onClick={() => poner(lista)} className="font-body" style={{ background: 'none', border: 0, color: T.cyan, fontWeight: 700, fontSize: 14.5, cursor: 'pointer', padding: '8px 0', whiteSpace: 'nowrap' }}>Poner todos</button>}
      </div>
      {lista.map((x) => (
        <div key={x.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 0', borderTop: '1px solid var(--line)', marginTop: 4 }}>
          <span style={{ color: x.s.tipo === 'subir' ? '#5EE6A5' : '#F5B54A' }}><Icono n="subir" size={20} grosor={2.2} style={x.s.tipo === 'subir' ? undefined : { transform: 'rotate(180deg)' }} /></span>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 650, fontSize: 15, lineHeight: 1.3 }}>{x.ex.name}</div>
            <div className="num" style={{ color: T.muted, fontSize: 14, marginTop: 2 }}>{x.ahora !== null ? fmt(x.ahora, 2) + ' kg → ' : ''}<b style={{ color: '#FFFFFF' }}>{fmt(x.s.peso, 2) + ' kg'}</b>{x.s.rango ? ', ' + (x.s.rango.fijo ? x.s.rango.max : x.s.rango.min + '–' + Math.min(x.s.rango.max, x.s.rango.min + 2)) + ' reps' : ''}</div>
          </div>
          <button onClick={() => poner([x])} aria-label={'Poner ' + fmt(x.s.peso, 2) + ' kg en ' + x.ex.name} className="btn btn-ghost" style={{ flexShrink: 0 }}>Poner</button>
        </div>
      ))}
    </Card>
  );
}

/* ---------- Ajustes → Registro automático ---------- */
export function AutoAjustesCard() {
  const { state, setPreferencia, reprogramarAvisos } = useGym();
  const a = autoDe(state);
  const set = (patch) => setPreferencia({ auto: { ...a, ...patch } });
  const [permiso, setPermiso] = useState(null);
  const nativo = Native.isNative();
  useEffect(() => { if (nativo) Native.notificationStatus().then((r) => setPermiso(r.permiso)); }, [nativo]);
  const hoyK = ymd(new Date());
  const pausado = a.pausaHasta && a.pausaHasta >= hoyK;
  return (
    <Card style={{ marginBottom: 18 }} testid="auto-ajustes">
      <CheckRow on={a.activo} onClick={() => set({ activo: !a.activo, desde: hoyK })}>Guardar el entreno solo</CheckRow>
      <div style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.5, margin: '2px 0 8px' }}>En cuanto toques pesos o repeticiones, el entreno de hoy se guarda sin pulsar nada. Si lo quitas, vuelven los botones de guardar.</div>
      {a.activo && (
        <>
          <CheckRow on={a.sinTocar} onClick={() => set({ sinTocar: !a.sinTocar, desde: hoyK })}>Apuntar también los días que no toque nada</CheckRow>
          <div style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.5, margin: '2px 0 8px' }}>Si ese día tocaba entrenar, a tu hora lo da por hecho con los pesos que tienes. Si no fuiste, lo quitas con un toque.</div>
          <CheckRow on={a.aviso} onClick={() => set({ aviso: !a.aviso })}>Preguntarme con una notificación</CheckRow>
          {(a.sinTocar || a.aviso) && (
            <div style={{ margin: '10px 0 12px' }}>
              <Label>A qué hora</Label>
              <input type="time" value={a.hora} aria-label="Hora del registro automático" onChange={(e) => { if (/^\d{2}:\d{2}$/.test(e.target.value)) set({ hora: e.target.value }); }} className="inp" style={{ maxWidth: 150 }} />
            </div>
          )}
          {nativo && a.aviso && permiso && permiso !== 'granted' && <button onClick={async () => { const ok = await Native.pedirPermisoAvisos(); setPermiso(ok ? 'granted' : 'denied'); if (ok) reprogramarAvisos(); }} className="btn btn-primary" style={{ width: '100%', marginBottom: 10 }}>Permitir las notificaciones</button>}
          {!nativo && a.aviso && <div style={{ color: T.dim, fontSize: 13, lineHeight: 1.5, marginBottom: 10 }}>La notificación solo llega en la app de Android.</div>}
          <button onClick={() => set({ pausaHasta: pausado ? null : ymd(addDays(new Date(), 7)) })} className="btn btn-ghost" style={{ width: '100%' }}>{pausado ? 'En pausa hasta el ' + fromYmd(a.pausaHasta).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) + '. Reanudar' : 'Estoy de vacaciones: pausar 7 días'}</button>
        </>
      )}
    </Card>
  );
}

/* ---------- Ajustes → Menú apuntado solo ---------- */
export function ComidaAutoCard() {
  const { state, setPreferencia } = useGym();
  const a = comidaAutoDe(state);
  return (
    <Card style={{ marginBottom: 18 }} testid="comida-auto">
      <CheckRow on={a.activo} onClick={() => setPreferencia({ comidaAuto: { ...a, activo: !a.activo, desde: ymd(new Date()) } })}>Apuntar solo el menú del día</CheckRow>
      <div style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.5, marginTop: 2 }}>Al día siguiente, lo que tenías en el menú pasa a tu diario. Las comidas que ya hayas apuntado no se tocan, y si no lo comiste lo quitas con un toque.</div>
    </Card>
  );
}

/* ---------- Ajustes → Copia automática ---------- */
export function CopiaAutoCard() {
  const { state, setPreferencia, hacerCopiaAuto, showToast } = useGym();
  const [ocupado, setOcupado] = useState(false);
  const c = state.preferencias.copiaAuto || {};
  if (!Native.isNative()) return null;
  const ahora = async () => {
    setOcupado(true);
    try { const r = await hacerCopiaAuto(true); if (r) showToast(r.ok ? 'Copia guardada ✓' : 'No se pudo guardar la copia', r.ok ? undefined : 'warn'); } finally { setOcupado(false); }
  };
  const enDocumentos = (c.archivos || []).slice(-1)[0] && String((c.archivos || []).slice(-1)[0]).startsWith('DOCUMENTS');
  return (
    <Card style={{ marginBottom: 18 }}>
      <CheckRow on={c.activa !== false} onClick={() => setPreferencia({ copiaAuto: { ...c, activa: c.activa === false } })}>Copia de seguridad cada semana, sola</CheckRow>
      <div style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.5, margin: '4px 0 12px' }}>
        {c.ultima ? 'Última copia: ' + fmtDateLong(c.ultima) + '. ' : 'Todavía no hay ninguna. '}
        {c.ultima && (enDocumentos ? 'Está en Documentos, carpeta «Mi Rutina», y sigue ahí aunque desinstales la app.' : 'Está en la carpeta de la app.')} Se guardan las 4 últimas. Lleva todos tus datos y tus fotos.
      </div>
      {c.error && <div style={{ color: '#F5B54A', fontSize: 13.5, lineHeight: 1.5, marginBottom: 10 }}>La última copia automática no se pudo guardar. Haz una a mano más abajo, en «Compartir y copias».</div>}
      <button disabled={ocupado} onClick={ahora} className="btn btn-ghost" style={{ width: '100%' }}>Hacer una copia ahora</button>
    </Card>
  );
}
