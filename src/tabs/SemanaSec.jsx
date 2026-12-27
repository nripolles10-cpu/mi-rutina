import React, { useState } from 'react';
import { Card, MiniBtn, Segmentos, useGym } from '../components/ui.jsx';
import { FijarModal } from '../components/Fijar.jsx';
import { FotoReceta } from '../components/Herramientas.jsx';
import { Icono } from '../components/Icono.jsx';
import { PickRecetaModal, RecetaDetalle, TituloMomento } from './ComidaTab.jsx';
import { MenuModal } from './MenuModal.jsx';
import { DIAS_SEMANA, MOMENTOS } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { recTotals } from '../utils/comida.js';
import { compraPorPasillos, rellenarSemana } from '../utils/compra.js';
import { fmt, fmtDateLong, fromYmd, uid, ymd } from '../utils/format.js';
import { effNutri } from '../utils/health.js';
import { menuDe, platosFijos, proximoCambio } from '../utils/menu.js';

/* =========================================================================
   MENÚ DE LA SEMANA: lo que pones aquí es lo que sale en la compra
   ========================================================================= */

const accion = { border: 0, background: 'var(--caja2)', borderRadius: 13, minHeight: 42, flex: 1, fontFamily: 'inherit', fontWeight: 650, fontSize: 14, color: T.text, cursor: 'pointer' };

export function PlanSec({ onCompra }) {
  const { state, commit, commitDeshacible, showToast } = useGym();
  const { plan: obj } = effNutri(state);
  const [pick, setPick] = useState(null); // { momento, it } (it: el plato que se cambia)
  const [fijar, setFijar] = useState(null);
  const [opciones, setOpciones] = useState(false);
  const [i, setDia] = useState((new Date().getDay() + 6) % 7);
  const [det, setDet] = useState(null);
  const [todo, setTodo] = useState(false); // la semana entera de un vistazo
  const menu = menuDe(state.comida);
  const fijos = platosFijos(state.comida.plan).length;
  const prox = proximoCambio(menu, ymd(new Date()));
  const rec = (id) => state.comida.recetas.find((r) => r.id === id);
  const planDe = (st, d) => ({ desayuno: [], comida: [], cena: [], snack: [], ...(st.comida.plan[d] || {}) });
  const diaPlan = (d) => planDe(state, d);
  const totDia = (n) => { const d = diaPlan(n); let t = { kcal: 0, p: 0, c: 0, g: 0 }; MOMENTOS.forEach((m) => d[m[0]].forEach((it) => { const r = rec(it.recetaId); if (r) { const x = recTotals(r, it.raciones); t = { kcal: t.kcal + x.kcal, p: t.p + x.p, c: t.c + x.c, g: t.g + x.g }; } })); return t; };
  const cambiar = (dia, momento, fn) => commit((prev) => { const d = planDe(prev, dia); return { ...prev, comida: { ...prev.comida, plan: { ...prev.comida.plan, [dia]: { ...d, [momento]: fn(d[momento]) } } } }; });
  // El plato nuevo ocupa el sitio del otro; si aquel era fijo, este día deja de serlo
  const ponerEn = (momento, it, r, raciones) => cambiar(i, momento, (l) => (it ? l.map((x) => (x.id === it.id ? { id: x.id, recetaId: r.id, raciones } : x)) : l.concat([{ id: uid(), recetaId: r.id, raciones }])));
  const alAzar = (momento, it) => {
    const usadas = {};
    Object.values(state.comida.plan || {}).forEach((d) => Object.values(d || {}).forEach((l) => (l || []).forEach((x) => { usadas[x.recetaId] = true; })));
    const tipo = state.comida.recetas.filter((r) => r.tipo === momento && (!it || r.id !== it.recetaId));
    const cand = tipo.filter((r) => !usadas[r.id]).length ? tipo.filter((r) => !usadas[r.id]) : tipo;
    if (!cand.length) { showToast('No tienes más recetas de ' + momento, 'warn'); return; }
    ponerEn(momento, it, cand[Math.floor(Math.random() * cand.length)], it ? it.raciones : 1);
  };
  const aDiario = () => {
    const hoy = ymd(new Date()); const dd = diaPlan(i); const nuevos = [];
    MOMENTOS.forEach((m) => dd[m[0]].forEach((it) => { const r = rec(it.recetaId); if (r) nuevos.push({ id: uid(), momento: m[0], nombre: r.nombre, recetaId: r.id, raciones: it.raciones, por: recTotals(r, 1), ...recTotals(r, it.raciones) }); }));
    if (!nuevos.length) { showToast('Ese día no tiene comidas planificadas', 'warn'); return; }
    commitDeshacible((prev) => ({ ...prev, comida: { ...prev.comida, diario: { ...prev.comida.diario, [hoy]: (prev.comida.diario[hoy] || []).concat(nuevos) } } }), 'Añadido al diario de hoy ✓');
  };
  const vacios = DIAS_SEMANA.reduce((n, _, k) => n + MOMENTOS.filter((m) => !diaPlan(k)[m[0]].length).length, 0);
  const vacia = vacios === 28;
  const rellenar = () => {
    let n = 0;
    commitDeshacible((prev) => { const r = rellenarSemana(prev, obj.falta ? null : obj); n = r.puestos; return { ...prev, comida: { ...prev.comida, plan: r.plan } }; }, 'Menú listo ✓ La compra ya lo tiene en cuenta');
    if (!n) showToast('No he encontrado recetas para los huecos', 'warn');
  };
  const cerrarNuevo = (p) => ({ ...p, menu: { ...menuDe(p), nuevo: null } });
  const anterior = menu.nuevo && (state.comida.semanas || []).find((s) => s.id === menu.nuevo.anterior);
  const volver = () => commitDeshacible((prev) => ({ ...prev, comida: { ...cerrarNuevo(prev.comida), plan: anterior.plan } }), 'Has vuelto a tu menú de antes ✓');
  const d = diaPlan(i); const t = totDia(i);
  const hay = MOMENTOS.some((m) => d[m[0]].length);
  const compra = compraPorPasillos(state);
  const porComprar = compra.total - compra.hechos;

  return (
    <div>
      {menu.nuevo && !vacia && (
        <Card testid="menu-nuevo" style={{ marginBottom: 12, background: 'rgba(var(--ac-rgb),0.17)' }}>
          <div style={{ fontWeight: 750, fontSize: 17 }}>Tienes menú nuevo</div>
          <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, margin: '4px 0 12px' }}>He cambiado los platos que no eran fijos. La compra ya está al día.</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => commit((prev) => ({ ...prev, comida: cerrarNuevo(prev.comida) }))} className="btn btn-primary" style={{ flex: 1 }}>Me gusta</button>
            {anterior && <button onClick={volver} className="btn btn-ghost" style={{ flex: 1 }}>Volver al de antes</button>}
          </div>
        </Card>
      )}
      {vacia ? (
        <Card style={{ marginBottom: 14, background: 'rgba(var(--ac-rgb),0.17)' }}>
          <div style={{ fontWeight: 750, fontSize: 17 }}>Tu menú en un toque</div>
          <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, margin: '4px 0 12px' }}>Lo relleno con tus recetas{obj.falta ? '' : ', cerca de tus ' + fmt(obj.kcal, 0) + ' kcal'}. Después cambias lo que quieras.</div>
          <button onClick={rellenar} data-testid="rellenar-semana" className="btn btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icono n="varita" size={20} />Rellenar la semana</button>
        </Card>
      ) : null}
      <button type="button" data-testid="tu-menu" onClick={() => setOpciones(true)} className="tocable card" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', marginBottom: 14, boxSizing: 'border-box' }}>
        <span style={{ color: T.cyan, display: 'inline-flex' }}><Icono n="semana" size={24} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', color: T.text, fontWeight: 700, fontSize: 15.5, lineHeight: 1.25 }}>{prox ? 'Cambia el ' + fmtDateLong(fromYmd(prox).toISOString()).replace(',', '') : 'Se repite cada semana'}</span>
          <span style={{ display: 'block', color: T.muted, fontSize: 13.5, marginTop: 2 }}>{fijos ? fijos + (fijos === 1 ? ' plato fijo' : ' platos fijos') : 'Platos fijos y semanas guardadas'}</span>
        </span>
        <Icono n="chevron" size={18} />
      </button>
      {!vacia && <Segmentos opciones={[['dia', 'Día a día'], ['semana', 'Toda la semana']]} valor={todo ? 'semana' : 'dia'} onChange={(k) => setTodo(k === 'semana')} testid="menu-vista" />}
      {todo && !vacia && (
        <div data-testid="menu-entero" className="card" style={{ padding: '6px 14px 10px', marginBottom: 14 }}>
          <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: '34px repeat(4, 1fr)', gap: 8, color: T.dim, fontSize: 13, padding: '8px 0 2px' }}><span />{MOMENTOS.map((m) => <span key={m[0]} style={{ textAlign: 'center' }}>{m[1].replace(/^\S+\s/, '')}</span>)}</div>
          {DIAS_SEMANA.map((nombre, k) => (
            <button key={nombre} type="button" aria-label={'Ver ' + nombre} onClick={() => { setDia(k); setTodo(false); }} className="tocable" style={{ background: 'none', display: 'grid', gridTemplateColumns: '34px repeat(4, 1fr)', gap: 8, alignItems: 'center', padding: '7px 0', borderTop: k ? '1px solid var(--line)' : 0 }}>
              <span style={{ display: 'inline-flex', width: 30, height: 30, borderRadius: 10, alignItems: 'center', justifyContent: 'center', fontWeight: 750, fontSize: 15, background: k === (new Date().getDay() + 6) % 7 ? 'var(--ac)' : 'none', color: k === (new Date().getDay() + 6) % 7 ? '#06201B' : T.text }}>{'LMXJVSD'[k]}</span>
              {MOMENTOS.map((m) => {
                const it = diaPlan(k)[m[0]].find((x) => rec(x.recetaId));
                return <span key={m[0]} style={{ position: 'relative', aspectRatio: '1 / 1', borderRadius: 14, overflow: 'hidden', background: 'var(--caja2)', display: 'block' }}>{it && <FotoReceta receta={rec(it.recetaId)} llena size={62} />}</span>;
              })}
            </button>
          ))}
        </div>
      )}
      {!(todo && !vacia) && <>
      <div role="tablist" aria-label="Día de la semana" style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginBottom: 16 }}>
        {DIAS_SEMANA.map((nombre, k) => {
          const on = k === i; const n = MOMENTOS.filter((m) => diaPlan(k)[m[0]].length).length;
          return (
            <button key={nombre} role="tab" aria-selected={on} aria-label={nombre} onClick={() => setDia(k)} style={{ border: 0, borderRadius: 16, padding: '10px 0 9px', cursor: 'pointer', background: on ? 'var(--ac)' : 'var(--caja)', color: on ? '#06201B' : T.text, fontWeight: 700, fontSize: 16 }}>
              {'LMXJVSD'[k]}
              <span style={{ display: 'flex', justifyContent: 'center', gap: 2.5, marginTop: 6 }}>{MOMENTOS.map((m, j) => <span key={m[0]} style={{ width: 5, height: 5, borderRadius: 9, background: on ? '#06201B' : 'var(--ac)', opacity: j < n ? 1 : 0.25 }} />)}</span>
            </button>
          );
        })}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10, marginBottom: 10 }}>
        <h3 style={{ margin: 0, fontSize: 22, fontWeight: 780, letterSpacing: '-0.02em' }}>{DIAS_SEMANA[i]}</h3>
        {hay && <span className="num" style={{ color: T.muted, fontSize: 14 }}>{fmt(t.kcal, 0)}{obj.falta ? '' : ' de ' + fmt(obj.kcal, 0)} kcal, {fmt(t.p, 0)} g prot.</span>}
      </div>
      {MOMENTOS.map((m) => (
        <Card key={m[0]} testid={'menu-' + m[0]} style={{ marginBottom: 10, padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <TituloMomento m={m} />
            <MiniBtn title={'Añadir a ' + m[0]} onClick={() => setPick({ momento: m[0] })}>+</MiniBtn>
          </div>
          {d[m[0]].map((it) => {
            const r = rec(it.recetaId);
            return (
              <div key={it.id} style={{ marginTop: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  {r && <FotoReceta receta={r} size={78} radio={18} />}
                  <div onClick={() => r && setDet(r)} style={{ flex: 1, minWidth: 0, cursor: r ? 'pointer' : 'default' }}>
                    <div style={{ color: r ? T.text : T.dim, fontSize: 16, fontWeight: 650, lineHeight: 1.25 }}>{r ? r.nombre : 'Receta eliminada'}</div>
                    <div className="num" style={{ color: T.muted, fontSize: 13.5, marginTop: 3 }}>{r ? fmt(recTotals(r, it.raciones).kcal, 0) + ' kcal' : ''}{it.raciones !== 1 ? ', ' + fmt(it.raciones, 2) + ' raciones' : ''}</div>
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
                  {r && <button type="button" onClick={() => setPick({ momento: m[0], it })} aria-label={'Cambiar ' + r.nombre} style={accion}>Cambiar</button>}
                  {r && <button type="button" aria-pressed={!!it.fijo} aria-label={(it.fijo ? 'Es fijo: ' : 'Dejar fijo ') + r.nombre} onClick={() => setFijar({ receta: r, momento: m[0], raciones: it.raciones, dia: i })} style={{ ...accion, ...(it.fijo ? { background: 'rgba(var(--ac-rgb),0.2)', color: T.cyan } : {}) }}>{it.fijo ? 'Fijo' : 'Fijar'}</button>}
                  <button type="button" onClick={() => cambiar(i, m[0], (l) => l.filter((x) => x.id !== it.id))} aria-label={'Quitar ' + (r ? r.nombre : 'receta eliminada')} style={{ ...accion, color: T.muted }}>Quitar</button>
                </div>
              </div>
            );
          })}
        </Card>
      ))}
      </>}
      {!vacia && vacios > 0 && <button onClick={rellenar} data-testid="rellenar-semana" className="btn btn-ghost" style={{ width: '100%', marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icono n="varita" size={19} />{vacios === 1 ? 'Rellenar el hueco que queda' : 'Rellenar los ' + vacios + ' huecos de la semana'}</button>}
      {hay && !todo && <button onClick={aDiario} className="font-body btn btn-ghost" style={{ width: '100%', marginBottom: 8 }}>Pasar este día al diario de hoy</button>}
      {!vacia && onCompra && <button onClick={onCompra} className="btn btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icono n="carro" size={20} />{porComprar ? 'Ver la compra: ' + porComprar + (porComprar === 1 ? ' cosa' : ' cosas') : 'Ver la compra'}</button>}
      {pick && <PickRecetaModal titulo={DIAS_SEMANA[i] + ', ' + pick.momento} tipoInicial={pick.momento} racionesIniciales={pick.it && pick.it.raciones} boton={pick.it ? 'Cambiar por este' : undefined} onAzar={() => { alAzar(pick.momento, pick.it); setPick(null); }} onPick={(r, rac) => ponerEn(pick.momento, pick.it, r, rac)} onClose={() => setPick(null)} />}
      {det && <RecetaDetalle receta={det} onClose={() => setDet(null)} onEdit={null} />}
      {fijar && <FijarModal {...fijar} onClose={() => setFijar(null)} />}
      {opciones && <MenuModal onClose={() => setOpciones(false)} />}
    </div>
  );
}
