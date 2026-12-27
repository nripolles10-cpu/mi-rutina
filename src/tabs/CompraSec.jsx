import React, { useMemo, useState } from 'react';
import { Bar, Card, CheckRow, Chip, Label, MiniBtn, useGym } from '../components/ui.jsx';
import { Icono } from '../components/Icono.jsx';
import { IMG_OBJETOS, imagenPasillo } from '../data/imagenes.js';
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
      {platos.length > 0 && (
        <div style={{ marginBottom: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, marginBottom: 8 }}>
            <span style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.35 }}>Para tu menú de la semana. Si cambias un plato, la lista cambia sola.</span>
            {onSemana && <button onClick={onSemana} className="btn btn-ghost" style={{ padding: '9px 13px', fontSize: 14, flexShrink: 0 }}>Ver menú</button>}
          </div>
          <div className="carril" style={{ gap: 8 }}>{platos.map((r) => <FotoReceta key={r.id} receta={r} size={62} radio={17} />)}</div>
        </div>
      )}
      {total > 0 && (
        <div style={{ marginBottom: 14 }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontWeight: 780, fontSize: 24, letterSpacing: '-0.02em' }}>{faltan ? 'Te ' + (faltan === 1 ? 'falta ' : 'faltan ') + faltan : 'Compra terminada'}</span>
            <span className="num" style={{ color: T.muted, fontSize: 14.5 }}>{hechos} de {total}</span>
          </div>
          <Bar pct={(hechos / total) * 100} color="var(--ac)" height={8} />
          {faltan > 0 && !hechos && <div style={{ color: T.muted, fontSize: 14, marginTop: 8 }}>Toca lo que ya hayas cogido para tacharlo.</div>}
          {!faltan && <button onClick={nueva} className="btn btn-primary" style={{ width: '100%', marginTop: 12 }}>Empezar una lista nueva</button>}
        </div>
      )}

      <form onSubmit={(e) => { e.preventDefault(); anadir(); }} style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <input type="text" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Añadir: leche 2 L, papel…" aria-label="Añadir a la compra" className="inp" style={{ flex: 1, minWidth: 0, background: 'var(--caja)' }} />
        <button type="submit" disabled={!texto.trim()} aria-label="Añadir" className="btn btn-primary" style={{ width: 52, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icono n="sumar" grosor={2.4} /></button>
      </form>

      {!total && <div style={{ color: T.muted, fontSize: 14.5, textAlign: 'center', lineHeight: 1.5, padding: '10px 20px 20px' }}>{IMG_OBJETOS.bolsa && <img src={IMG_OBJETOS.bolsa} alt="" style={{ width: 132, height: 132, borderRadius: 28, display: 'block', margin: '0 auto 12px' }} />}{platos.length ? 'No hay nada que comprar.' : 'Pon platos en tu menú de la semana y sus ingredientes aparecen aquí.'}{!hayPlan && onSemana && <button onClick={onSemana} className="btn btn-primary" style={{ width: '100%', marginTop: 14 }}>Hacer el menú de la semana</button>}</div>}

      {grupos.map((g) => {
        const quedan = g.items.filter((x) => !x.hecho).length;
        return (
          <section key={g.id} data-testid={'pasillo-' + g.id} className="card" style={{ marginBottom: 10, padding: '14px 14px 6px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 11, marginBottom: 6 }}>
              {quedan && imagenPasillo(g.id)
                ? <Foto src={imagenPasillo(g.id)} titulo={g.label} style={{ width: 56, height: 56, borderRadius: 17, flexShrink: 0 }} />
                : <span style={{ width: 56, height: 56, borderRadius: 17, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', color: g.color, background: g.color + '22', flexShrink: 0 }}><Icono n={quedan ? g.id : 'check'} size={26} /></span>}
              <h3 style={{ margin: 0, flex: 1, fontSize: 17, fontWeight: 750, letterSpacing: '-0.01em' }}>{g.label}</h3>
              <span className="num" style={{ color: quedan ? T.muted : '#5EE6A5', fontSize: 14, fontWeight: 650 }}>{quedan || 'Listo'}</span>
            </div>
            {g.items.map((x) => (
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
            <button onClick={copiar} className="btn btn-primary" style={{ flex: 1 }}>📋 Copiar lista</button>
            <button onClick={compartir} className="btn btn-primary" style={{ flex: 1 }}>📤 Compartir</button>
          </div>
          <button onClick={() => setMas(!mas)} aria-expanded={mas} className="btn btn-ghost" style={{ width: '100%', marginBottom: 8 }}>{mas ? 'Menos opciones' : 'Más opciones'}</button>
          {mas && (
            <div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => commitDeshacible((prev) => ({ ...prev, comida: { ...prev.comida, compra: {}, compraDesde: null, compraExtra: (prev.comida.compraExtra || []).map((e) => ({ ...e, hecho: false })) } }), 'Marcas quitadas ✓')} className="btn btn-ghost" style={{ flex: 1 }}>Limpiar marcas</button>
                <button onClick={async () => toastResult(showToast, await Native.saveFile('lista_compra.txt', lista(), 'text/plain;charset=utf-8'), 'Archivo preparado ✓', 'No se pudo guardar')} className="btn btn-ghost" style={{ flex: 1 }}>💾 Guardar .txt</button>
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
