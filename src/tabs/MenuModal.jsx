import React, { useState } from 'react';
import { Chip, Label, MiniBtn, Modal, useGym } from '../components/ui.jsx';
import { FijarModal } from '../components/Fijar.jsx';
import { FotoReceta } from '../components/Herramientas.jsx';
import { PickRecetaModal } from './ComidaTab.jsx';
import { DIAS_SEMANA, MOMENTOS } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { fmtDateLong, fromYmd, ymd } from '../utils/format.js';
import { effNutri } from '../utils/health.js';
import { aplicarSemana, celda, guardarSemana, hayMenu, inicioDeCiclo, menuDe, otraSemana, platosFijos, proximoCambio, textoDias } from '../utils/menu.js';

const momentoTexto = (id) => { const m = MOMENTOS.find((x) => x[0] === id); return m ? m[1].replace(/^\S+\s/, '') : id; };
const titulo = { margin: '26px 0 10px', fontSize: 19, fontWeight: 750, letterSpacing: '-0.015em' };

// Las primeras fotos de una semana guardada, para reconocerla de un vistazo
function FotosSemana({ plan }) {
  const { state } = useGym();
  const vistos = [];
  [0, 1, 2, 3, 4, 5, 6].forEach((d) => ['comida', 'cena', 'desayuno', 'snack'].forEach((m) => celda(plan, d, m).forEach((it) => {
    const r = state.comida.recetas.find((x) => x.id === it.recetaId);
    if (r && !vistos.includes(r)) vistos.push(r);
  })));
  return <div className="carril" style={{ gap: 6 }}>{vistos.slice(0, 12).map((r) => <FotoReceta key={r.id} receta={r} size={58} radio={15} />)}</div>;
}

/* Tu menú: repetirlo o cambiarlo solo, platos fijos y semanas guardadas */
export function MenuModal({ onClose }) {
  const { state, commit, commitDeshacible, askConfirm, showToast } = useGym();
  const [fijar, setFijar] = useState(null); // { receta, momento }
  const [elegir, setElegir] = useState(false);
  const c = state.comida, menu = menuDe(c);
  const hoyK = ymd(new Date());
  const fijos = platosFijos(c.plan).map((x) => ({ ...x, r: c.recetas.find((r) => r.id === x.recetaId) })).filter((x) => x.r);
  const lleno = hayMenu(c.plan);
  const upd = (fn) => (prev) => ({ ...prev, comida: { ...prev.comida, ...fn(prev.comida, prev) } });
  const ponMenu = (patch) => commit(upd((p) => {
    const m = { ...menuDe(p), ...patch };
    return { menu: { ...m, ultimo: m.modo === 'cambiar' ? inicioDeCiclo(m.dia, hoyK) : null } };
  }));
  const guardar = () => {
    const g = guardarSemana(c, hoyK, false);
    commit(upd((p) => ({ semanas: guardarSemana(p, hoyK, false).semanas })));
    showToast(g.repetida ? 'Esta semana ya la tenías guardada' : 'Semana guardada ✓');
  };
  const poner = (s) => { commitDeshacible(upd((p) => ({ plan: aplicarSemana(p.plan, s.plan) })), 'Menú puesto ✓ La compra ya está al día'); onClose(); };
  const otra = () => {
    commitDeshacible(upd((p, prev) => { const { plan: obj } = effNutri(prev); return { plan: otraSemana(prev, obj.falta ? null : obj), semanas: guardarSemana(p, hoyK, true).semanas }; }), 'Platos nuevos ✓ La semana de antes está en «Semanas guardadas»');
    onClose();
  };
  const opcion = (modo, t, sub) => {
    const on = menu.modo === modo;
    return (
      <button type="button" role="radio" aria-checked={on} onClick={() => { if (!on) ponMenu({ modo }); }} className="tocable" style={{ display: 'block', borderRadius: 18, padding: '14px 16px', marginBottom: 8, background: on ? 'rgba(var(--ac-rgb),0.17)' : 'var(--caja)', boxShadow: on ? '0 0 0 2px var(--ac)' : 'none' }}>
        <span style={{ display: 'block', color: T.text, fontWeight: 700, fontSize: 16 }}>{t}</span>
        <span style={{ display: 'block', color: T.muted, fontSize: 14, lineHeight: 1.4, marginTop: 3 }}>{sub}</span>
      </button>
    );
  };
  return (
    <Modal title="Tu menú" onClose={onClose}>
      <h3 style={{ ...titulo, marginTop: 6 }}>Cuando acaba la semana</h3>
      <div role="radiogroup" aria-label="Cuando acaba la semana">
        {opcion('repetir', 'Repetir los mismos platos', 'Hasta que tú los cambies.')}
        {opcion('cambiar', 'Cambiar los platos', 'La app te propone otros. Los fijos se quedan.')}
      </div>
      {menu.modo === 'cambiar' && (
        <div style={{ padding: '8px 2px 0' }}>
          <Label>Cada</Label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>{[1, 2, 3, 4].map((n) => <Chip key={n} active={menu.cada === n} onClick={() => ponMenu({ cada: n })}>{n === 1 ? 'Semana' : n + ' semanas'}</Chip>)}</div>
          <Label>Qué día haces la compra</Label>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>{DIAS_SEMANA.map((n, d) => <button key={n} type="button" aria-label={'Cambiar en ' + n.toLowerCase()} aria-pressed={menu.dia === d} onClick={() => ponMenu({ dia: d })} style={{ border: 0, minHeight: 44, borderRadius: 14, cursor: 'pointer', fontWeight: 700, fontSize: 15.5, background: menu.dia === d ? 'var(--ac)' : 'var(--caja)', color: menu.dia === d ? '#06201B' : T.text }}>{'LMXJVSD'[d]}</button>)}</div>
          <div data-testid="proximo-cambio" style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, marginTop: 10 }}>Próximo cambio: {fmtDateLong(fromYmd(proximoCambio(menu, hoyK)).toISOString())}. Ese día verás el menú y la compra nuevos.</div>
        </div>
      )}

      <h3 style={titulo}>Platos fijos</h3>
      {!fijos.length && <div style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.45, marginBottom: 10 }}>Los que quieres siempre, como el mismo desayuno todos los días.</div>}
      {fijos.map((x) => (
        <div key={x.momento + x.recetaId} data-testid="plato-fijo" style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 10 }}>
          <FotoReceta receta={x.r} size={60} radio={16} />
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: T.text, fontWeight: 650, fontSize: 15, lineHeight: 1.25 }}>{x.r.nombre}</div>
            <div style={{ color: T.muted, fontSize: 13.5, marginTop: 2 }}>{momentoTexto(x.momento)}. {textoDias(x.dias)}</div>
          </div>
          <button onClick={() => setFijar({ receta: x.r, momento: x.momento })} aria-label={'Cambiar ' + x.r.nombre} className="btn btn-ghost" style={{ padding: '9px 13px', fontSize: 14 }}>Cambiar</button>
        </div>
      ))}
      <button onClick={() => setElegir(true)} className="btn btn-ghost" style={{ width: '100%' }}>Añadir un plato fijo</button>

      <h3 style={titulo}>Semanas guardadas</h3>
      <div style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.45, marginBottom: 10 }}>Guarda una semana que te haya gustado y vuelve a ponerla cuando quieras.</div>
      {lleno && <button onClick={guardar} className="btn btn-primary" style={{ width: '100%', marginBottom: 12 }}>Guardar esta semana</button>}
      {(c.semanas || []).map((s) => (
        <div key={s.id} data-testid="semana-guardada" className="card" style={{ padding: 14, marginBottom: 10 }}>
          <input type="text" value={s.nombre} aria-label="Nombre de la semana" onChange={(e) => { const v = e.target.value; commit(upd((p) => ({ semanas: p.semanas.map((x) => (x.id === s.id ? { ...x, nombre: v, auto: false } : x)) })), { key: 'semana:' + s.id }); }}
            style={{ width: '100%', boxSizing: 'border-box', border: 0, background: 'none', color: T.text, fontFamily: 'inherit', fontWeight: 700, fontSize: 16, padding: '0 0 10px', outlineOffset: 4 }} />
          <FotosSemana plan={s.plan} />
          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <button onClick={() => poner(s)} className="btn btn-primary" style={{ flex: 1 }}>Poner esta semana</button>
            <MiniBtn title={'Borrar ' + s.nombre} onClick={() => askConfirm({ title: '¿Borrar la semana guardada?', text: '«' + s.nombre + '». Tu menú de ahora no cambia.', confirmLabel: 'Borrar', onConfirm: () => commit(upd((p) => ({ semanas: p.semanas.filter((x) => x.id !== s.id) }))) })}>✕</MiniBtn>
          </div>
        </div>
      ))}

      {lleno && (
        <>
          <h3 style={titulo}>Ahora mismo</h3>
          <button onClick={otra} className="btn btn-ghost" style={{ width: '100%', marginBottom: 8 }}>Cambiar ya los platos que no son fijos</button>
          <button onClick={() => { commitDeshacible(upd((p) => ({ plan: aplicarSemana(p.plan, {}) })), 'Semana vaciada'); onClose(); }} className="btn btn-ghost" style={{ width: '100%', color: T.muted }}>{fijos.length ? 'Vaciar la semana, menos los fijos' : 'Vaciar la semana'}</button>
        </>
      )}
      {elegir && <PickRecetaModal titulo="¿Qué plato quieres siempre?" tipoInicial="desayuno" onPick={(r, rac) => setFijar({ receta: r, momento: r.tipo, raciones: rac })} boton="Elegir días" onClose={() => setElegir(false)} />}
      {fijar && <FijarModal {...fijar} onClose={() => setFijar(null)} />}
    </Modal>
  );
}
