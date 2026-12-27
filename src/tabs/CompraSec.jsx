import React, { useMemo, useState } from 'react';
import { Banner, Card, CheckRow, Chip, Label, MiniBtn, Miniatura, useGym } from '../components/ui.jsx';
import { Icono } from '../components/Icono.jsx';
import { IMG_OBJETOS, IMG_PORTADAS, imagenPasillo } from '../data/imagenes.js';
import { FotoReceta } from '../components/Herramientas.jsx';
import { Foto } from '../components/Foto.jsx';
import { MOMENTOS } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { Native } from '../native/index.js';
import { toastResult } from '../utils/clipboard.js';
import { PASILLOS, claveNombre, compraPorPasillos, leerExtra, marcarCompra, nombreCorto, textoCompra } from '../utils/compra.js';
import { celda, hayMenu } from '../utils/menu.js';
import { fmt, uid, ymd } from '../utils/format.js';
import { ElegirRecetasModal } from './ElegirRecetas.jsx';

/* =========================================================================
   LISTA DE LA COMPRA: ordenada por pasillos, con lo del menú, lo que quieres cocinar y lo que añades tú
   ========================================================================= */

export function CompraSec({ onSemana }) {
  const { state, commit, commitDeshacible, showToast } = useGym();
  const c = state.comida;
  const { grupos, total, hechos } = useMemo(() => compraPorPasillos(state), [state.comida]);
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState(null); // renglón con sus opciones a la vista
  const [eligiendo, setEligiendo] = useState(false);
  const faltan = total - hechos;
  const cocinar = (c.cocinar || []).map((x) => ({ ...x, r: c.recetas.find((r) => r.id === x.recetaId) })).filter((x) => x.r);
  const hayPlan = hayMenu(c.plan);
  const [mas, setMas] = useState(false);
  const [abiertos, setAbiertos] = useState({});
  const irAPasillo = (id) => { const e = document.getElementById('pasillo-' + id); if (e && e.scrollIntoView) e.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  // Los platos de la semana, sin repetir, para ver de dónde sale la lista
  const platos = useMemo(() => {
    const ids = [];
    if (c.compraPlan !== false) [0, 1, 2, 3, 4, 5, 6].forEach((d) => MOMENTOS.forEach((m) => celda(c.plan, d, m[0]).forEach((it) => { if (!ids.includes(it.recetaId)) ids.push(it.recetaId); })));
    return ids.map((id) => c.recetas.find((r) => r.id === id)).filter(Boolean);
  }, [c.plan, c.recetas, c.compraPlan]);
  const upd = (patch, op) => commit((prev) => ({ ...prev, comida: { ...prev.comida, ...(typeof patch === 'function' ? patch(prev.comida) : patch) } }), op);

  const marcar = (x) => {
    Native.vibrate(12);
    if (x.extra) upd((p) => ({ compraExtra: (p.compraExtra || []).map((e) => (e.id === x.id ? { ...e, hecho: !x.hecho } : e)), compraDesde: p.compraDesde || ymd(new Date()) }), { noUndo: true });
    else upd((p) => ({ compra: marcarCompra(p.compra, x, !x.hecho), compraDesde: p.compraDesde || ymd(new Date()) }), { noUndo: true });
  };
  const anadir = () => {
    const xs = texto.split(/[,;\n]/).map((t) => t.trim()).filter(Boolean).map(leerExtra).filter((e) => e.n);
    if (!xs.length) return;
    upd((p) => ({ compraExtra: (p.compraExtra || []).concat(xs.map((e) => ({ id: 'x_' + uid(), ...e, hecho: false }))) }));
    setTexto('');
  };
  const moverA = (x, pasillo) => { upd((p) => ({ pasillos: { ...(p.pasillos || {}), [claveNombre(x.nombre)]: pasillo } })); setAbierto(null); };
  const raciones = (id, d) => upd((p) => ({ cocinar: (p.cocinar || []).map((x) => (x.recetaId === id ? { ...x, raciones: Math.max(0.5, x.raciones + d) } : x)) }));

  const lista = () => textoCompra(grupos);
  const conAlgo = (fn) => async () => { if (!faltan) { showToast('No queda nada por comprar', 'warn'); return; } await fn(); };
  const copiar = conAlgo(async () => toastResult(showToast, await Native.copiar(lista()), 'Lista copiada ✓ Pégala en Notas, Keep o donde quieras', 'No se pudo copiar'));
  const compartir = conAlgo(async () => { if (!(await Native.share({ title: 'Lista de la compra', text: lista() }))) toastResult(showToast, await Native.copiar(lista()), 'Lista copiada ✓', 'No se pudo compartir'); });
  const nueva = () => commitDeshacible((prev) => ({ ...prev, comida: { ...prev.comida, compra: {}, compraDesde: null, cocinar: [], compraExtra: (prev.comida.compraExtra || []).filter((e) => !e.hecho) } }), 'Lista nueva ✓');

  return (
    <div data-testid="compra">
      {total > 0 && (
        <Banner src={IMG_PORTADAS.compra} alto={150} testid="compra-resumen">
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 10, marginBottom: 10 }}>
            <div>
              <div className="num" style={{ color: '#FFFFFF', fontWeight: 800, fontSize: 32, letterSpacing: '-0.03em', lineHeight: 1.05 }}>{faltan ? 'Te ' + (faltan === 1 ? 'falta ' : 'faltan ') + faltan : 'Compra terminada'}</div>
              <div className="num" style={{ color: 'rgba(255,255,255,0.86)', fontSize: 14, marginTop: 3 }}>{hechos ? hechos + ' de ' + total + ' en el carro' : 'Toca lo que cojas para tacharlo'}</div>
            </div>
          </div>
          <div style={{ height: 8, borderRadius: 999, background: 'rgba(255,255,255,0.22)', overflow: 'hidden' }}><div style={{ height: '100%', width: (hechos / total) * 100 + '%', borderRadius: 999, background: faltan ? 'var(--ac)' : '#5EE6A5', transition: 'width .3s' }} /></div>
          {!faltan && <button onClick={nueva} className="btn btn-primary" style={{ width: '100%', marginTop: 12 }}>Empezar una lista nueva</button>}
        </Banner>
      )}
      {grupos.length > 2 && (
        <div className="carril" data-testid="pasillos" style={{ gap: 10, marginBottom: 14, paddingTop: 6 }}>
          {grupos.map((g) => {
            const n = g.items.filter((x) => !x.hecho).length;
            return (
              <button key={g.id} type="button" onClick={() => irAPasillo(g.id)} aria-label={'Ir a ' + g.label + (n ? ', faltan ' + n : ', listo')} style={{ border: 0, background: 'none', padding: 0, width: 66, flexShrink: 0, cursor: 'pointer', fontFamily: 'inherit', color: n ? T.muted : T.dim }}>
                <span style={{ position: 'relative', display: 'block' }}>
                  <Miniatura src={imagenPasillo(g.id)} icono={g.id} color={g.color} size={66} radio={20} style={{ opacity: n ? 1 : 0.4 }} />
                  <span className="num" style={{ position: 'absolute', right: -3, top: -3, minWidth: 23, height: 23, boxSizing: 'border-box', padding: '0 6px', borderRadius: 999, background: n ? 'var(--ac)' : '#5EE6A5', color: '#06201B', fontWeight: 800, fontSize: 13, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 0 0 3px var(--bg)' }}>{n || <Icono n="check" size={13} grosor={3} />}</span>
                </span>
                <span style={{ display: 'block', fontSize: 13, lineHeight: 1.2, marginTop: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{g.label.split(/[ ,]/)[0]}</span>
              </button>
            );
          })}
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); anadir(); }} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Añadir: leche 2 L, papel…" aria-label="Añadir a la compra" className="inp" style={{ flex: 1, minWidth: 0, background: 'var(--caja)' }} />
        <button type="submit" disabled={!texto.trim()} aria-label="Añadir" className="btn btn-primary" style={{ width: 52, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icono n="sumar" grosor={2.4} /></button>
      </form>

      {!total && <div style={{ color: T.muted, fontSize: 14.5, textAlign: 'center', lineHeight: 1.5, padding: '10px 20px 20px' }}>{IMG_OBJETOS.bolsa && <img src={IMG_OBJETOS.bolsa} alt="" style={{ width: 132, height: 132, borderRadius: 28, display: 'block', margin: '0 auto 12px' }} />}{platos.length ? 'No hay nada que comprar.' : 'Pon platos en tu menú de la semana y sus ingredientes aparecen aquí.'}{!hayPlan && onSemana && <button onClick={onSemana} className="btn btn-primary" style={{ width: '100%', marginTop: 14 }}>Hacer el menú de la semana</button>}</div>}

      {grupos.map((g) => {
        const quedan = g.items.filter((x) => !x.hecho).length;
        const ver = quedan > 0 || abiertos[g.id]; // el pasillo terminado se recoge; tócalo para volver a verlo
        return (
          <section key={g.id} id={'pasillo-' + g.id} data-testid={'pasillo-' + g.id} className="card" style={{ marginBottom: 10, padding: ver ? '14px 14px 6px' : '10px 14px', scrollMarginTop: 84 }}>
            <div role={quedan ? undefined : 'button'} aria-expanded={quedan ? undefined : !!abiertos[g.id]} onClick={quedan ? undefined : () => setAbiertos({ ...abiertos, [g.id]: !abiertos[g.id] })} style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: ver ? 6 : 0, cursor: quedan ? 'default' : 'pointer' }}>
              {quedan && imagenPasillo(g.id)
                ? <Foto src={imagenPasillo(g.id)} titulo={g.label} style={{ width: 56, height: 56, borderRadius: 17, flexShrink: 0 }} />
                : <span style={{ width: quedan ? 56 : 40, height: quedan ? 56 : 40, borderRadius: quedan ? 17 : 13, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: g.color, background: g.color + '22', flexShrink: 0 }}><Icono n={quedan ? g.id : 'check'} size={26} /></span>}
              <h3 style={{ margin: 0, flex: 1, fontSize: 17, fontWeight: 750, letterSpacing: '-0.01em' }}>{g.label}</h3>
              <span className="num" style={{ color: quedan ? T.muted : '#5EE6A5', fontSize: 14, fontWeight: 650 }}>{quedan || 'Listo'}</span>
            </div>
            {ver && g.items.map((x) => (
              <div key={x.id} style={{ borderTop: '1px solid var(--line)' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <button type="button" role="checkbox" aria-checked={x.hecho} onClick={() => marcar(x)} className="tocable" style={{ background: 'none', display: 'flex', alignItems: 'center', gap: 12, padding: '12px 0', flex: 1, minWidth: 0 }}>
                    <span style={{ flex: 1, minWidth: 0, fontSize: 15.5, fontWeight: 600, lineHeight: 1.3, color: x.hecho ? T.dim : T.text, textDecoration: x.hecho ? 'line-through' : 'none' }}>{nombreCorto(x.nombre)}{x.resto && <span style={{ display: 'block', color: T.muted, fontSize: 13, fontWeight: 500 }}>Has cambiado el menú y falta esto más</span>}</span>
                    <span className="num" style={{ color: x.hecho ? T.dim : T.muted, fontSize: 14, fontWeight: 600, textAlign: 'right', maxWidth: '42%' }}>{x.cantidad}</span>
                  </button>
                  <button type="button" onClick={() => setAbierto(abierto === x.id ? null : x.id)} aria-expanded={abierto === x.id} aria-label={'Opciones de ' + nombreCorto(x.nombre)} style={{ width: 36, height: 48, marginRight: -8, border: 0, background: 'none', color: 'var(--dim)', cursor: 'pointer', fontSize: 20, lineHeight: 1 }}>⋮</button>
                </div>
                {abierto === x.id && (
                  <div style={{ paddingBottom: 14 }}>
                    {x.recetas.length > 0 && <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, marginBottom: 10 }}>Para: {x.recetas.join(', ')}</div>}
                    <Label>Va en el pasillo de</Label>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{PASILLOS.map((p) => <Chip key={p.id} active={x.pasillo === p.id} accent={p.color} onClick={() => moverA(x, p.id)} style={{ padding: '7px 11px', fontSize: 13 }}>{p.label}</Chip>)}</div>
                    {x.extra && <button onClick={() => { upd((p) => ({ compraExtra: p.compraExtra.filter((e) => e.id !== x.id) })); setAbierto(null); }} className="btn btn-danger" style={{ width: '100%', marginTop: 12 }}>Quitar de la lista</button>}
                  </div>
                )}
              </div>
            ))}
          </section>
        );
      })}

      {platos.length > 0 && (
        <Card style={{ margin: '4px 0 10px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div style={{ fontWeight: 750, fontSize: 17 }}>De tu menú de la semana</div>
            {onSemana && <button onClick={onSemana} className="btn btn-ghost" style={{ padding: '9px 14px' }}>Ver menú</button>}
          </div>
          <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, margin: '4px 0 10px' }}>Si cambias un plato, la lista cambia sola.</div>
          <div className="gt-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto' }}>{platos.map((r) => <FotoReceta key={r.id} receta={r} size={58} radio={16} />)}</div>
        </Card>
      )}
      <Card style={{ margin: '4px 0 14px' }} testid="quiero-cocinar">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
          <div style={{ fontWeight: 750, fontSize: 17 }}>Quiero cocinar algo más</div>
          <button onClick={() => setEligiendo(true)} className="btn btn-ghost" style={{ padding: '9px 14px' }}>Elegir recetas</button>
        </div>
        {!cocinar.length && <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, marginTop: 6 }}>Platos sueltos que no están en tu menú. Sus ingredientes se suman a la lista.</div>}
        {cocinar.map((x) => (
          <div key={x.recetaId} style={{ display: 'flex', alignItems: 'center', gap: 10, paddingTop: 12 }}>
            <FotoReceta receta={x.r} size={46} radio={14} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontWeight: 650, fontSize: 14.5, lineHeight: 1.25 }}>{x.r.nombre}</div>
              <div className="num" style={{ color: T.muted, fontSize: 13.5 }}>{fmt(x.raciones, 1)} {x.raciones === 1 ? 'ración' : 'raciones'}</div>
            </div>
            <MiniBtn title="Menos raciones" disabled={x.raciones <= 0.5} onClick={() => raciones(x.recetaId, x.raciones <= 1 ? -0.5 : -1)}>−</MiniBtn>
            <MiniBtn title="Más raciones" onClick={() => raciones(x.recetaId, x.raciones < 1 ? 0.5 : 1)}>+</MiniBtn>
            <MiniBtn title={'Quitar ' + x.r.nombre} onClick={() => upd((p) => ({ cocinar: p.cocinar.filter((y) => y.recetaId !== x.recetaId) }))}>✕</MiniBtn>
          </div>
        ))}
      </Card>

      {total > 0 && (
        <>
          <div style={{ display: 'flex', gap: 8, margin: '14px 0 8px' }}>
            <button onClick={copiar} className="btn btn-primary" style={{ flex: 1 }}>Copiar lista</button>
            <button onClick={compartir} className="btn btn-primary" style={{ flex: 1 }}>Compartir</button>
          </div>
          <button onClick={() => setMas(!mas)} aria-expanded={mas} className="btn btn-ghost" style={{ width: '100%', marginBottom: 8 }}>{mas ? 'Menos opciones' : 'Más opciones'}</button>
          {mas && (
            <div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => commitDeshacible((prev) => ({ ...prev, comida: { ...prev.comida, compra: {}, compraDesde: null, compraExtra: (prev.comida.compraExtra || []).map((e) => ({ ...e, hecho: false })) } }), 'Marcas quitadas ✓')} className="btn btn-ghost" style={{ flex: 1 }}>Limpiar marcas</button>
                <button onClick={async () => toastResult(showToast, await Native.saveFile('lista_compra.txt', lista(), 'text/plain;charset=utf-8'), 'Archivo preparado ✓', 'No se pudo guardar')} className="btn btn-ghost" style={{ flex: 1 }}>Guardar .txt</button>
              </div>
              {faltan > 0 && hechos > 0 && <button onClick={nueva} className="btn btn-ghost" style={{ width: '100%', marginTop: 8 }}>Empezar una lista nueva</button>}
              {hayPlan && <div style={{ marginTop: 8 }}><CheckRow on={c.compraPlan !== false} onClick={() => upd((p) => ({ compraPlan: p.compraPlan === false }))}>Contar el menú de la semana en la lista</CheckRow></div>}
            </div>
          )}
          <div style={{ color: T.dim, fontSize: 13.5, marginTop: 10, lineHeight: 1.5 }}>Se copia y comparte solo lo que te falta. A los 6 días de empezar a tachar, la lista vuelve a estar limpia sola.</div>
        </>
      )}
      {eligiendo && <ElegirRecetasModal onClose={() => setEligiendo(false)} />}
    </div>
  );
}
