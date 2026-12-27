import React, { useState } from 'react';
import { FotoMini, FotoReceta, FotoRecetaCabecera, RecetasEnCasa, SugerenciasFaltan, useImagenReceta } from '../components/Herramientas.jsx';
import { Foto, LupaFoto } from '../components/Foto.jsx';
import { Icono } from '../components/Icono.jsx';
import { CompraSec } from './CompraSec.jsx';
import { rellenarSemana } from '../utils/compra.js';
import { Anillo, Bar, Card, Chip, EditLockBar, Label, LabeledNum, MacroLine, MiniBtn, Modal, NumInput, Segmentos, Stepper, SupRow, useGym } from '../components/ui.jsx';
import { NutricionCard } from './ExtrasTab.jsx';
import { DIAS_SEMANA, MOMENTOS, OBJETIVOS, TIPO_RECETA, tipoRecetaLabel } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { Native } from '../native/index.js';
import { toastResult } from '../utils/clipboard.js';
import { macrosFromIngredientes, qtyText, recKcal, recTotals, scaleQty, toggleFavorita } from '../utils/comida.js';
import { addDays, clone, fmt, fmtDateLong, fromYmd, num, stripAcc, uid, ymd } from '../utils/format.js';
import { imagenMomento } from '../data/imagenes.js';
import { effNutri, entryTotals, kcalOfMacros } from '../utils/health.js';

// Desayuno, comida, cena o snack: con su imagen si la hay y, si no, con su emoji
function TituloMomento({ m }) {
  const img = imagenMomento(m[0]);
  return (
    <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 15.5, display: 'flex', alignItems: 'center', gap: 10 }}>
      {img && <Foto src={img} titulo={m[1].replace(/^\S+\s/, '')} style={{ width: 44, height: 44, borderRadius: 14 }} />}
      {img ? m[1].replace(/^\S+\s/, '') : m[1]}
    </div>
  );
}

/* ---------- Elegir receta (para diario y plan) ---------- */

// Texto de la lista de la compra para copiar o compartir (una línea por ingrediente)
export function textoListaCompra(items) {
  return '🛒 Lista de la compra\n' + items.map((x) => '• ' + x.nombre + (x.q ? ' — ' + fmt(x.q, 1) + ' ' + (x.u || '') : x.u ? ' — ' + x.u : '')).join('\n');
}

// Ingredientes de una receta (con las raciones elegidas) para copiar
export function textoIngredientes(receta, rac) {
  return receta.nombre + ' (' + fmt(rac, 2) + ' ' + (rac === 1 ? 'ración' : 'raciones') + ')\n' + receta.ingredientes.map((x) => '• ' + x.n + (x.q !== null && x.q !== undefined ? ' — ' + qtyText(scaleQty(x.q, rac), x.u) : x.u ? ' — ' + x.u : '')).join('\n');
}

export function PickRecetaModal({ titulo, tipoInicial, onPick, onClose }) {
  const { state } = useGym();
  const [q, setQ] = useState('');
  const [tipo, setTipo] = useState(tipoInicial || 'todos');
  const [sel, setSel] = useState(null);
  const [rac, setRac] = useState(1);
  const lista = state.comida.recetas.filter((r) => (tipo === 'todos' || r.tipo === tipo) && stripAcc(r.nombre).toLowerCase().indexOf(stripAcc(q).toLowerCase()) !== -1);
  return (
    <Modal title={titulo} onClose={onClose}>
      {!sel ? (
        <div>
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar receta…" className="font-body inp" style={{ marginBottom: 10 }} />
          <div className="gt-scroll" style={{ display: 'flex', gap: 6, overflowX: 'auto', marginBottom: 12 }}>
            <Chip active={tipo === 'todos'} onClick={() => setTipo('todos')}>Todas</Chip>
            {TIPO_RECETA.map((t) => <Chip key={t[0]} active={tipo === t[0]} onClick={() => setTipo(t[0])}>{t[1]}</Chip>)}
          </div>
          {lista.length === 0 && <div className="font-body" style={{ color: T.dim, fontSize: 13, textAlign: 'center', padding: 20 }}>No hay recetas con ese filtro.</div>}
          {lista.map((r) => (
            <div key={r.id} onClick={() => { setSel(r); setRac(1); }} className="card" style={{ marginBottom: 8, padding: 10, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 12 }}>
              <FotoReceta receta={r} size={54} radio={15} />
              <div style={{ minWidth: 0 }}>
                <div className="font-body" style={{ color: T.text, fontWeight: 650, fontSize: 15, lineHeight: 1.25 }}>{r.nombre}</div>
                <MacroLine t={recTotals(r, 1)} small />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card>
          <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 15, marginBottom: 6 }}>{sel.nombre}</div>
          <Label style={{ marginTop: 8 }}>Raciones</Label>
          <Stepper value={rac} onChange={setRac} min={0.5} max={10} step={0.5} />
          <div style={{ marginTop: 10 }}><MacroLine t={recTotals(sel, rac)} /></div>
          <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13, margin: '14px 0 4px' }}>Ingredientes para {fmt(rac, 2)} {rac === 1 ? 'ración' : 'raciones'}</div>
          {sel.ingredientes.map((x, i) => <SupRow key={i} label={x.n} value={qtyText(scaleQty(x.q, rac), x.u)} />)}
          <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13, margin: '14px 0 6px' }}>Cómo prepararla</div>
          {sel.pasos.map((p, i) => <div key={i} className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.55, marginBottom: 6, textAlign: 'left' }}><b style={{ color: T.cyan }}>{i + 1}.</b> {p}</div>)}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <button onClick={() => setSel(null)} className="font-body btn btn-ghost" style={{ flex: 1 }}>Atrás</button>
            <button onClick={() => { onPick(sel, rac); onClose(); }} className="font-body btn btn-primary" style={{ flex: 2 }}>Añadir</button>
          </div>
        </Card>
      )}
    </Modal>
  );
}

/* ---------- Diario ---------- */

export function AddManualModal({ momento, onAdd, onClose }) {
  const [nombre, setNombre] = useState('');
  const [p, setP] = useState(null), [c, setC] = useState(null), [g, setG] = useState(null), [kc, setKc] = useState(null);
  const kcalCalc = kcalOfMacros(p, c, g);
  const kcal = kc !== null ? kc : kcalCalc;
  return (
    <Modal title="Añadir comida a mano" onClose={onClose}>
      <Card>
        <Label>¿Qué has comido?</Label>
        <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="ej. Plátano" className="font-body inp" style={{ marginBottom: 12 }} />
        <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
          <LabeledNum label="Proteína" suffix="g" value={p} onChange={setP} />
          <LabeledNum label="Hidratos" suffix="g" value={c} onChange={setC} />
          <LabeledNum label="Grasas" suffix="g" value={g} onChange={setG} />
        </div>
        <LabeledNum label="Calorías (si lo dejas vacío se calculan)" suffix="kcal" value={kc} onChange={setKc} placeholder={String(kcalCalc)} />
        <button disabled={!nombre.trim() || !kcal} onClick={() => { onAdd({ nombre: nombre.trim(), kcal: kcal, p: num(p), c: num(c), g: num(g) }); onClose(); }} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 16 }}>Añadir</button>
      </Card>
    </Modal>
  );
}

export function DiarioSec({ fecha, setFecha }) {
  const { state, commit, askConfirm } = useGym();
  const lista = state.comida.diario[fecha] || [];
  const [addMomento, setAddMomento] = useState(null);
  const [manual, setManual] = useState(null);
  // Lo que tienes planificado para este día de la semana (Lunes = 0)
  const diaSemanaIdx = (fromYmd(fecha).getDay() + 6) % 7;
  const planDia = state.comida.plan[diaSemanaIdx] || {};
  const recetaDe = (id) => state.comida.recetas.find((r) => r.id === id);
  const yaApuntado = (momento, recetaId) => lista.some((e) => e.momento === momento && e.recetaId === recetaId);
  const apuntarPlan = (momento, it) => {
    const r = recetaDe(it.recetaId);
    if (!r) return;
    addEntry(momento, { nombre: r.nombre, recetaId: r.id, raciones: it.raciones, por: recTotals(r, 1), ...recTotals(r, it.raciones) });
  };
  const planPendiente = MOMENTOS.flatMap((m) => (planDia[m[0]] || []).filter((it) => recetaDe(it.recetaId) && !yaApuntado(m[0], it.recetaId)).map((it) => ({ momento: m[0], it })));
  const apuntarTodoPlan = () => { planPendiente.forEach(({ momento, it }) => apuntarPlan(momento, it)); };
  const hoy = ymd(new Date());

  const addEntry = (momento, e) => commit((prev) => ({ ...prev, comida: { ...prev.comida, diario: { ...prev.comida.diario, [fecha]: (prev.comida.diario[fecha] || []).concat([{ id: uid(), momento, ...e }]) } } }));
  const setRac = (id, r) => commit((prev) => ({ ...prev, comida: { ...prev.comida, diario: { ...prev.comida.diario, [fecha]: (prev.comida.diario[fecha] || []).map((e) => {
    if (e.id !== id || !e.por) return e;
    return { ...e, raciones: r, kcal: e.por.kcal * r, p: e.por.p * r, c: e.por.c * r, g: e.por.g * r };
  }) } } }), { key: 'dia:' + id });
  const { delFoto } = useGym();
  const del = (id) => {
    const ent = lista.find((e) => e.id === id);
    commit((prev) => ({ ...prev, comida: { ...prev.comida, diario: { ...prev.comida.diario, [fecha]: (prev.comida.diario[fecha] || []).filter((e) => e.id !== id) } } }));
    if (ent && ent.fotoId) {
      const usada = Object.keys(state.comida.diario).some((k) => (state.comida.diario[k] || []).some((e) => e.id !== id && e.fotoId === ent.fotoId));
      if (!usada) delFoto(ent.fotoId);
    }
  };


  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 12 }}>
        <MiniBtn onClick={() => setFecha(ymd(addDays(fromYmd(fecha), -1)))}>‹</MiniBtn>
        <span className="font-body mayus" style={{ color: T.text, fontWeight: 700, fontSize: 13, minWidth: 170, textAlign: 'center' }}>{fecha === hoy ? 'Hoy, ' : ''}{fmtDateLong(fromYmd(fecha).toISOString())}</span>
        <MiniBtn disabled={fecha >= hoy} onClick={() => setFecha(ymd(addDays(fromYmd(fecha), 1)))}>›</MiniBtn>
      </div>

      {planPendiente.length > 1 && (
        <button onClick={apuntarTodoPlan} data-testid="plan-todo" className="font-body btn btn-ghost" style={{ width: '100%', marginBottom: 10, fontSize: 13.5 }}>✓ Marcar todo el plan de {fecha === hoy ? 'hoy' : 'este día'} como comido ({planPendiente.length})</button>
      )}

      {MOMENTOS.map((m) => {
        const items = lista.filter((e) => e.momento === m[0]);
        const pendientes = (planDia[m[0]] || []).filter((it) => recetaDe(it.recetaId) && !yaApuntado(m[0], it.recetaId));
        return (
          <Card key={m[0]} style={{ marginBottom: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, marginBottom: items.length || pendientes.length ? 8 : 0 }}>
              <TituloMomento m={m} />
              <div style={{ display: 'flex', gap: 6 }}>
                <button onClick={() => setAddMomento(m[0])} className="font-body btn btn-ghost" style={{ padding: '6px 10px', fontSize: 13 }}>🍳 Receta</button>
                <button onClick={() => setManual(m[0])} className="font-body btn btn-ghost" style={{ padding: '6px 10px', fontSize: 13 }}>✍️ A mano</button>
              </div>
            </div>
            {pendientes.map((it) => {
              const r = recetaDe(it.recetaId);
              return (
                <div key={'plan_' + it.id} data-testid="plan-pendiente" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '8px 10px', borderRadius: 12, background: 'var(--caja2)', marginBottom: 6 }}>
                  <FotoReceta receta={r} size={46} radio={14} />
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="font-body" style={{ color: T.text, fontSize: 13, fontWeight: 600 }}>{r.nombre}{it.raciones !== 1 ? ' × ' + fmt(it.raciones, 2) : ''}</div>
                    <div className="font-body" style={{ color: T.dim, fontSize: 12.5 }}>Del plan · {Math.round(recTotals(r, it.raciones).kcal)} kcal</div>
                  </div>
                  <button onClick={() => apuntarPlan(m[0], it)} className="font-body btn" style={{ padding: '6px 12px', fontSize: 13, fontWeight: 700, border: '1.5px solid #5EE6A5', color: '#5EE6A5', background: 'transparent', flexShrink: 0 }}>Comido</button>
                </div>
              );
            })}
            {items.map((e) => (
              <div key={e.id} style={{ padding: '8px 0', borderTop: '1px solid var(--line)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                  {!e.fotoId && e.recetaId && recetaDe(e.recetaId) ? <FotoReceta receta={recetaDe(e.recetaId)} size={46} radio={14} /> : <FotoMini id={e.fotoId || null} size={46} />}
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="font-body" style={{ color: T.text, fontWeight: 600, fontSize: 13 }}>{e.nombre}{e.por ? ' × ' + fmt(e.raciones, 2) : ''}</div>
                    <MacroLine t={e} small />
                  </div>
                  <MiniBtn title="Quitar" onClick={() => del(e.id)}>✕</MiniBtn>
                </div>
                {e.por && (
                  <div style={{ marginTop: 6 }}><Stepper value={e.raciones} onChange={(r) => setRac(e.id, r)} min={0.5} max={10} step={0.5} suffix="rac." /></div>
                )}
              </div>
            ))}
          </Card>
        );
      })}
      <AguaRapida fecha={fecha} />
      <SugerenciasFaltan fecha={fecha} />
      {lista.length > 0 && (
        <button onClick={() => askConfirm({ title: '¿Vaciar el día?', text: 'Se quitarán todas las comidas de este día.', confirmLabel: 'Vaciar', onConfirm: () => commit((prev) => { const d = { ...prev.comida.diario }; delete d[fecha]; return { ...prev, comida: { ...prev.comida, diario: d } }; }) })} className="font-body btn btn-danger" style={{ width: '100%', fontSize: 13.5 }}>🗑️ Vaciar este día</button>
      )}
      {addMomento && <PickRecetaModal titulo={'Añadir al diario · ' + addMomento} tipoInicial={addMomento}
        onPick={(r, rac) => addEntry(addMomento, { nombre: r.nombre, recetaId: r.id, raciones: rac, por: recTotals(r, 1), ...recTotals(r, rac) })} onClose={() => setAddMomento(null)} />}
      {manual && <AddManualModal momento={manual} onAdd={(e) => addEntry(manual, e)} onClose={() => setManual(null)} />}
    </div>
  );
}

/* ---------- Recetas ---------- */

export function RecetaEditor({ receta, onClose }) {
  const { commit } = useGym();
  const nueva = !receta;
  const [r, setR] = useState(() => receta ? clone(receta) : { id: 'r_' + uid(), nombre: '', tipo: 'comida', objetivos: ['mantenimiento'], p: 0, c: 0, g: 0, ingredientes: [{ n: '', q: null, u: 'g' }], pasos: [], propia: true });
  const [pasosTxt, setPasosTxt] = useState((r.pasos || []).join('\n'));
  const upd = (patch) => setR({ ...r, ...patch });
  const setIng = (i, patch) => upd({ ingredientes: r.ingredientes.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
  const toggleObj = (o) => upd({ objetivos: r.objetivos.indexOf(o) === -1 ? r.objetivos.concat([o]) : r.objetivos.filter((x) => x !== o) });
  const calc = macrosFromIngredientes(r.ingredientes);
  const conocidos = r.ingredientes.filter((x) => x.n.trim()).length - calc.desconocidos.length;
  const guardar = () => {
    const fin = { ...r, nombre: r.nombre.trim(), ingredientes: r.ingredientes.filter((x) => x.n.trim()), pasos: pasosTxt.split('\n').map((s) => s.trim()).filter(Boolean) };
    // Una receta de serie que modificas deja de garantizar que sus macros salen de las cantidades exactas
    if (!nueva && !fin.propia && JSON.stringify([fin.p, fin.c, fin.g, fin.ingredientes]) !== JSON.stringify([receta.p, receta.c, receta.g, receta.ingredientes])) fin.editada = true;
    commit((prev) => ({ ...prev, comida: { ...prev.comida, recetas: nueva ? prev.comida.recetas.concat([fin]) : prev.comida.recetas.map((x) => (x.id === fin.id ? fin : x)) } }));
    onClose();
  };
  return (
    <Modal title={nueva ? 'Nueva receta' : 'Editar receta'} onClose={onClose}>
      <Card>
        <Label>Nombre</Label>
        <input type="text" value={r.nombre} onChange={(e) => upd({ nombre: e.target.value })} className="font-body inp" style={{ marginBottom: 12 }} />
        <Label>Tipo</Label>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>{TIPO_RECETA.map((t) => <Chip key={t[0]} active={r.tipo === t[0]} onClick={() => upd({ tipo: t[0] })}>{t[1]}</Chip>)}</div>
        <Label>Objetivos para los que encaja</Label>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>{Object.keys(OBJETIVOS).map((o) => <Chip key={o} active={r.objetivos.indexOf(o) !== -1} accent={OBJETIVOS[o].color} onClick={() => toggleObj(o)}>{OBJETIVOS[o].label}</Chip>)}</div>
        <Label>Por ración</Label>
        <div style={{ display: 'flex', gap: 8, marginBottom: 6 }}>
          <LabeledNum label="Proteína" suffix="g" value={r.p} onChange={(v) => upd({ p: v === null ? 0 : v })} />
          <LabeledNum label="Hidratos" suffix="g" value={r.c} onChange={(v) => upd({ c: v === null ? 0 : v })} />
          <LabeledNum label="Grasas" suffix="g" value={r.g} onChange={(v) => upd({ g: v === null ? 0 : v })} />
        </div>
        <div className="font-body" style={{ color: T.muted, fontSize: 13, marginBottom: 8 }}>Calorías por ración (se calculan): <b style={{ color: T.text }}>{kcalOfMacros(r.p, r.c, r.g) + ' kcal'}</b></div>
        <button disabled={conocidos <= 0} onClick={() => upd({ p: calc.p, c: calc.c, g: calc.g })} className="font-body btn btn-ghost" style={{ width: '100%', padding: '8px', fontSize: 13, marginBottom: 6 }}>🧮 Calcular macros con los ingredientes</button>
        {calc.desconocidos.length > 0 && <div className="font-body" style={{ color: T.dim, fontSize: 12.5, lineHeight: 1.5, marginBottom: 12 }}>{'No están en la tabla de alimentos (no cuentan en el cálculo): ' + calc.desconocidos.join(', ') + '.'}</div>}
        {calc.desconocidos.length === 0 && <div style={{ marginBottom: 12 }} />}
        <Label>Ingredientes (cantidad por ración)</Label>
        {r.ingredientes.map((x, i) => (
          <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6, alignItems: 'center' }}>
            <input type="text" value={x.n} placeholder="Ingrediente" onChange={(e) => setIng(i, { n: e.target.value })} className="font-body inp" style={{ flex: 2, minWidth: 0, fontSize: 13.5, padding: '8px' }} />
            <NumInput value={x.q} placeholder="cant." onChange={(v) => setIng(i, { q: v })} className="font-body inp" style={{ flex: 1, minWidth: 0, fontSize: 13.5, padding: '8px' }} />
            <input type="text" value={x.u} placeholder="ud." onChange={(e) => setIng(i, { u: e.target.value })} className="font-body inp" style={{ flex: 0.8, minWidth: 0, fontSize: 13.5, padding: '8px' }} />
            <MiniBtn onClick={() => upd({ ingredientes: r.ingredientes.filter((_, k) => k !== i) })}>✕</MiniBtn>
          </div>
        ))}
        <button onClick={() => upd({ ingredientes: r.ingredientes.concat([{ n: '', q: null, u: 'g' }]) })} className="font-body btn btn-ghost" style={{ width: '100%', padding: '8px', fontSize: 13, marginBottom: 12 }}>➕ Añadir ingrediente</button>
        <Label>Pasos (uno por línea)</Label>
        <textarea value={pasosTxt} onChange={(e) => setPasosTxt(e.target.value)} rows={5} className="font-body inp" style={{ fontSize: 13, lineHeight: 1.5 }} />
        <button disabled={!r.nombre.trim()} onClick={guardar} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 16 }}>Guardar receta</button>
      </Card>
    </Modal>
  );
}

export function RecetaDetalle({ receta, onClose, onEdit }) {
  const { state, commit, askConfirm, showToast, delFoto } = useGym();
  const [rac, setRac] = useState(1);
  const [destino, setDestino] = useState(null); // 'diario' | 'plan'
  const [momento, setMomento] = useState(receta.tipo);
  const [fecha, setFecha] = useState(ymd(new Date()));
  const [dia, setDia] = useState(((new Date().getDay() + 6) % 7));
  const t = recTotals(receta, rac);

  const enCompra = (state.comida.cocinar || []).some((x) => x.recetaId === receta.id);
  const aCompra = () => {
    commit((prev) => ({ ...prev, comida: { ...prev.comida, cocinar: enCompra ? (prev.comida.cocinar || []).filter((x) => x.recetaId !== receta.id) : (prev.comida.cocinar || []).concat([{ recetaId: receta.id, raciones: rac }]) } }));
    showToast(enCompra ? 'Quitada de la compra' : 'Ingredientes en la compra ✓');
  };
  const aDiario = () => {
    commit((prev) => ({ ...prev, comida: { ...prev.comida, diario: { ...prev.comida.diario, [fecha]: (prev.comida.diario[fecha] || []).concat([{ id: uid(), momento, nombre: receta.nombre, recetaId: receta.id, raciones: rac, por: recTotals(receta, 1), ...t }]) } } }));
    showToast('Añadido al diario ✓'); setDestino(null);
  };
  const aPlan = () => {
    commit((prev) => {
      const plan = { ...prev.comida.plan };
      const d = { desayuno: [], comida: [], cena: [], snack: [], ...(plan[dia] || {}) };
      d[momento] = d[momento].concat([{ id: uid(), recetaId: receta.id, raciones: rac }]);
      plan[dia] = d;
      return { ...prev, comida: { ...prev.comida, plan } };
    });
    showToast('Añadido al planificador ✓'); setDestino(null);
  };

  return (
    <Modal title="Receta" onClose={onClose}>
      <FotoRecetaCabecera recetaId={receta.id} nombre={receta.nombre} />
      <Card style={{ marginBottom: 12 }}>
        <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 17 }}>{receta.nombre}</div>
        <div className="font-body" style={{ color: T.muted, fontSize: 13, margin: '4px 0 8px' }}>{tipoRecetaLabel(receta.tipo)} · {receta.objetivos.map((o) => OBJETIVOS[o] ? OBJETIVOS[o].label : o).join(', ') || 'sin objetivo'}</div>
        <Label>Raciones</Label>
        <Stepper value={rac} onChange={setRac} min={0.5} max={10} step={0.5} />
        <div style={{ marginTop: 10 }}><MacroLine t={t} /></div>
        <div className="font-body" style={{ color: T.dim, fontSize: 12.5, marginTop: 4 }}>Por ración: {recKcal(receta)} kcal · P {receta.p} · C {receta.c} · G {receta.g}</div>
      </Card>
      <Card style={{ marginBottom: 12 }}>
        <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13.5, marginBottom: 6 }}>Ingredientes</div>
        {receta.ingredientes.map((x, i) => <SupRow key={i} label={x.n} value={qtyText(scaleQty(x.q, rac), x.u)} />)}
        {receta.ingredientes.length > 0 && (
          <button onClick={async () => toastResult(showToast, await Native.copiar(textoIngredientes(receta, rac)), 'Ingredientes copiados ✓', 'No se pudo copiar')} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 8, fontSize: 13.5 }}>
            📋 Copiar ingredientes ({fmt(rac, 2)} {rac === 1 ? 'ración' : 'raciones'})
          </button>
        )}
        {!receta.propia && !receta.editada && <div className="font-body" style={{ color: T.dim, fontSize: 12.5, lineHeight: 1.5, marginTop: 6 }}>Las calorías y los macros están calculados con estas cantidades exactas ({fmt(rac, 2)} {rac === 1 ? 'ración' : 'raciones'}). Los pesos de arroz, pasta, avena y legumbres son en crudo o en seco.</div>}
        <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13.5, margin: '14px 0 6px' }}>Preparación</div>
        {receta.pasos.length === 0 && <div className="font-body" style={{ color: T.dim, fontSize: 13 }}>Sin pasos escritos.</div>}
        {receta.pasos.map((p, i) => <div key={i} className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.55, marginBottom: 6 }}><b style={{ color: T.cyan }}>{i + 1}.</b> {p}</div>)}
      </Card>

      {!destino ? (
        <div>
          <div style={{ display: 'flex', gap: 8, marginBottom: 8 }}>
            <button onClick={() => setDestino('diario')} className="font-body btn btn-primary" style={{ flex: 1 }}>📓 Al diario</button>
            <button onClick={() => setDestino('plan')} className="font-body btn btn-primary" style={{ flex: 1 }}>📅 Al planificador</button>
          </div>
          <button onClick={aCompra} className="font-body btn btn-ghost" style={{ width: '100%', marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icono n="carro" size={20} />{enCompra ? 'Ya está en la compra. Quitar' : 'Quiero cocinarla: a la compra'}</button>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => toggleFavorita(commit, receta.id)} className="font-body btn btn-ghost" style={{ flex: 1, color: (state.comida.favoritos || []).indexOf(receta.id) !== -1 ? '#F5B54A' : undefined }}>{(state.comida.favoritos || []).indexOf(receta.id) !== -1 ? '★ Favorita' : '☆ Favorita'}</button>
            {onEdit && <button onClick={onEdit} className="font-body btn btn-ghost" style={{ flex: 1 }}>✏️ Editar</button>}
            <button onClick={() => askConfirm({ title: '¿Borrar receta?', text: '"' + receta.nombre + '" se borrará de tus recetas.', confirmLabel: 'Borrar', onConfirm: () => { commit((prev) => ({ ...prev, comida: { ...prev.comida, recetas: prev.comida.recetas.filter((x) => x.id !== receta.id), favoritos: (prev.comida.favoritos || []).filter((x) => x !== receta.id) } })); delFoto('rec_' + receta.id); onClose(); } })} className="font-body btn btn-danger" style={{ flex: 1 }}>🗑️ Borrar</button>
          </div>
        </div>
      ) : (
        <Card>
          <Label>Momento</Label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>{MOMENTOS.map((m) => <Chip key={m[0]} active={momento === m[0]} onClick={() => setMomento(m[0])}>{m[1]}</Chip>)}</div>
          {destino === 'diario' ? (
            <>
              <Label>Día</Label>
              <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className="font-body inp" />
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}><button onClick={() => setDestino(null)} className="font-body btn btn-ghost" style={{ flex: 1 }}>Atrás</button><button onClick={aDiario} className="font-body btn btn-primary" style={{ flex: 2 }}>Añadir al diario</button></div>
            </>
          ) : (
            <>
              <Label>Día de la semana</Label>
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>{DIAS_SEMANA.map((d, i) => <Chip key={d} active={dia === i} onClick={() => setDia(i)} style={{ padding: '6px 10px', fontSize: 13 }}>{d.slice(0, 3)}</Chip>)}</div>
              <div style={{ display: 'flex', gap: 8, marginTop: 14 }}><button onClick={() => setDestino(null)} className="font-body btn btn-ghost" style={{ flex: 1 }}>Atrás</button><button onClick={aPlan} className="font-body btn btn-primary" style={{ flex: 2 }}>Añadir al planificador</button></div>
            </>
          )}
        </Card>
      )}
    </Modal>
  );
}

function TarjetaReceta({ r, onVer, fav, onFav }) {
  const t = recTotals(r, 1);
  const img = useImagenReceta(r.id);
  return (
    <div className="card" data-receta={r.id} role="button" tabIndex={0} onClick={onVer} onKeyDown={(e) => { if (e.key === 'Enter') onVer(); }} style={{ padding: 0, overflow: 'hidden', cursor: 'pointer', borderRadius: 20 }}>
      <div style={{ position: 'relative' }}>
        <FotoReceta receta={r} ancha />
        <LupaFoto src={img} titulo={r.nombre} style={{ top: 6, left: 6 }} />
        <button title="Favorita" aria-pressed={fav} aria-label={(fav ? 'Quitar de favoritas ' : 'Hacer favorita ') + r.nombre} onClick={(e) => { e.stopPropagation(); onFav(); }} style={{ position: 'absolute', top: 6, right: 6, width: 40, height: 40, borderRadius: 999, border: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(11,22,21,0.62)', color: fav ? '#F5B54A' : '#F4F8F6', fontSize: 19, padding: 0 }}>{fav ? '★' : '☆'}</button>
      </div>
      <div style={{ padding: '10px 12px 13px' }}>
        <div style={{ color: T.text, fontWeight: 650, fontSize: 14.5, lineHeight: 1.25 }}>{r.nombre}</div>
        <div className="num" style={{ color: T.muted, fontSize: 13.5, marginTop: 4 }}><b style={{ color: T.text, fontWeight: 650 }}>{fmt(t.kcal, 0)}</b> kcal, <b style={{ color: T.text, fontWeight: 650 }}>{fmt(t.p, 0)} g</b> prot.</div>
      </div>
    </div>
  );
}

export function RecetasSec() {
  const { state, commit } = useGym();
  const favs = state.comida.favoritos || [];
  const [obj, setObj] = useState('todos');
  const [tipo, setTipo] = useState('todos'); // todos | fav | mias | desayuno…
  const [q, setQ] = useState('');
  const [det, setDet] = useState(null);
  const [edit, setEdit] = useState(null); // null | 'nueva' | receta
  const [casa, setCasa] = useState(false);
  const [filtros, setFiltros] = useState(false);
  const lista = state.comida.recetas.filter((r) => (obj === 'todos' || r.objetivos.indexOf(obj) !== -1)
    && (tipo === 'todos' || (tipo === 'fav' ? favs.indexOf(r.id) !== -1 : tipo === 'mias' ? r.propia : r.tipo === tipo))
    && stripAcc(r.nombre).toLowerCase().indexOf(stripAcc(q).toLowerCase()) !== -1);
  const detR = det ? state.comida.recetas.find((r) => r.id === det) : null;
  const grupos = tipo === 'todos' ? TIPO_RECETA.map(([k, l]) => [k, l, lista.filter((r) => r.tipo === k)]).filter((g) => g[2].length) : [['', '', lista]];

  return (
    <div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
        <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar receta…" className="font-body inp" style={{ flex: 1, minWidth: 0, background: 'var(--caja)' }} />
        <button onClick={() => setEdit('nueva')} aria-label="Crear mi receta" className="btn btn-primary" style={{ width: 52, padding: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icono n="sumar" grosor={2.4} /></button>
      </div>
      <div className="carril" style={{ gap: 6, marginBottom: 10 }}>
        <Chip active={tipo === 'todos'} onClick={() => setTipo('todos')}>Todas</Chip>
        <Chip active={tipo === 'fav'} accent="#F5B54A" onClick={() => setTipo('fav')}>⭐ Favoritas</Chip>
        {TIPO_RECETA.map((t) => <Chip key={t[0]} active={tipo === t[0]} onClick={() => setTipo(t[0])}>{t[1]}</Chip>)}
        {state.comida.recetas.some((r) => r.propia) && <Chip active={tipo === 'mias'} onClick={() => setTipo('mias')}>Mías</Chip>}
      </div>
      <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
        <button onClick={() => setCasa(!casa)} aria-expanded={casa} className="font-body btn btn-ghost" style={{ flex: 1.4 }}>🥫 ¿Qué tengo en casa?</button>
        <button onClick={() => setFiltros(!filtros)} aria-expanded={filtros} className="font-body btn btn-ghost" style={{ flex: 1, color: obj !== 'todos' ? T.cyan : undefined }}>{obj !== 'todos' ? OBJETIVOS[obj].label : 'Objetivo'}</button>
      </div>
      {filtros && (
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
          <Chip active={obj === 'todos'} onClick={() => setObj('todos')}>Todos los objetivos</Chip>
          {Object.keys(OBJETIVOS).map((o) => <Chip key={o} active={obj === o} accent={OBJETIVOS[o].color} onClick={() => setObj(o)}>{OBJETIVOS[o].emoji} {OBJETIVOS[o].label}</Chip>)}
        </div>
      )}
      {casa && <RecetasEnCasa onVer={(id) => setDet(id)} />}
      {!lista.length && <div style={{ color: T.muted, fontSize: 14.5, textAlign: 'center', padding: 24 }}>No hay recetas con ese filtro.</div>}
      {grupos.map(([k, l, xs]) => (
        <section key={k} style={{ marginBottom: 20 }}>
          {l && <h3 style={{ margin: '0 0 10px', fontSize: 20, fontWeight: 750, letterSpacing: '-0.015em', display: 'flex', alignItems: 'baseline', gap: 8 }}>{l}<span className="num" style={{ color: T.dim, fontSize: 15, fontWeight: 600 }}>{xs.length}</span></h3>}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            {xs.map((r) => <TarjetaReceta key={r.id} r={r} onVer={() => setDet(r.id)} fav={favs.indexOf(r.id) !== -1} onFav={() => toggleFavorita(commit, r.id)} />)}
          </div>
        </section>
      ))}
      {detR && !edit && <RecetaDetalle receta={detR} onClose={() => setDet(null)} onEdit={() => setEdit(detR)} />}
      {edit && <RecetaEditor receta={edit === 'nueva' ? null : edit} onClose={() => setEdit(null)} />}
    </div>
  );
}

/* ---------- Menú de la semana ---------- */

export function PlanSec() {
  const { state, commit, commitDeshacible, showToast } = useGym();
  const { plan: obj } = effNutri(state);
  const [pick, setPick] = useState(null); // {dia, momento}
  const [i, setDia] = useState((new Date().getDay() + 6) % 7);
  const [det, setDet] = useState(null);
  const rec = (id) => state.comida.recetas.find((r) => r.id === id);
  const planDe = (st, d) => ({ desayuno: [], comida: [], cena: [], snack: [], ...(st.comida.plan[d] || {}) });
  const diaPlan = (d) => planDe(state, d);
  const totDia = (n) => { const d = diaPlan(n); let t = { kcal: 0, p: 0, c: 0, g: 0 }; MOMENTOS.forEach((m) => d[m[0]].forEach((it) => { const r = rec(it.recetaId); if (r) { const x = recTotals(r, it.raciones); t = { kcal: t.kcal + x.kcal, p: t.p + x.p, c: t.c + x.c, g: t.g + x.g }; } })); return t; };
  const cambiar = (dia, momento, fn) => commit((prev) => { const d = planDe(prev, dia); return { ...prev, comida: { ...prev.comida, plan: { ...prev.comida.plan, [dia]: { ...d, [momento]: fn(d[momento]) } } } }; });
  const otra = (momento, it) => {
    const usadas = {};
    Object.values(state.comida.plan || {}).forEach((d) => Object.values(d || {}).forEach((l) => (l || []).forEach((x) => { usadas[x.recetaId] = true; })));
    const tipo = state.comida.recetas.filter((r) => r.tipo === momento && r.id !== it.recetaId);
    const cand = tipo.filter((r) => !usadas[r.id]).length ? tipo.filter((r) => !usadas[r.id]) : tipo;
    if (!cand.length) { showToast('No tienes más recetas de ' + momento, 'warn'); return; }
    const r = cand[Math.floor(Math.random() * cand.length)];
    cambiar(i, momento, (l) => l.map((x) => (x.id === it.id ? { ...x, recetaId: r.id } : x)));
  };
  const aDiario = () => {
    const hoy = ymd(new Date()); const dd = diaPlan(i); const nuevos = [];
    MOMENTOS.forEach((m) => dd[m[0]].forEach((it) => { const r = rec(it.recetaId); if (r) nuevos.push({ id: uid(), momento: m[0], nombre: r.nombre, recetaId: r.id, raciones: it.raciones, por: recTotals(r, 1), ...recTotals(r, it.raciones) }); }));
    if (!nuevos.length) { showToast('Ese día no tiene comidas planificadas', 'warn'); return; }
    commitDeshacible((prev) => ({ ...prev, comida: { ...prev.comida, diario: { ...prev.comida.diario, [hoy]: (prev.comida.diario[hoy] || []).concat(nuevos) } } }), 'Añadido al diario de hoy ✓');
  };
  const vacios = DIAS_SEMANA.reduce((n, _, k) => n + MOMENTOS.filter((m) => !diaPlan(k)[m[0]].length).length, 0);
  const lleno = vacios < 28;
  const rellenar = () => {
    let n = 0;
    commitDeshacible((prev) => { const r = rellenarSemana(prev, obj.falta ? null : obj); n = r.puestos; return { ...prev, comida: { ...prev.comida, plan: r.plan } }; }, 'Menú listo ✓ La compra ya lo tiene en cuenta');
    if (!n) showToast('No he encontrado recetas para los huecos', 'warn');
  };
  const d = diaPlan(i); const t = totDia(i);
  const hay = MOMENTOS.some((m) => d[m[0]].length);

  return (
    <div>
      {vacios > 0 && (
        <Card style={{ marginBottom: 14, background: 'rgba(var(--ac-rgb),0.17)' }}>
          <div style={{ fontWeight: 750, fontSize: 17 }}>{lleno ? 'Quedan ' + vacios + ' huecos' : 'Tu menú en un toque'}</div>
          <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, margin: '4px 0 12px' }}>Lo relleno con tus recetas{obj.falta ? '' : ', cerca de tus ' + fmt(obj.kcal, 0) + ' kcal'}. Lo que ya hayas puesto no se toca.</div>
          <button onClick={rellenar} data-testid="rellenar-semana" className="btn btn-primary" style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}><Icono n="varita" size={20} />Rellenar la semana</button>
        </Card>
      )}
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
        <Card key={m[0]} style={{ marginBottom: 10, padding: 14 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <TituloMomento m={m} />
            <MiniBtn title={'Añadir a ' + m[0]} onClick={() => setPick({ dia: i, momento: m[0] })}>+</MiniBtn>
          </div>
          {d[m[0]].map((it) => {
            const r = rec(it.recetaId);
            return (
              <div key={it.id} style={{ display: 'flex', alignItems: 'center', gap: 11, marginTop: 10 }}>
                {r && <FotoReceta receta={r} size={56} radio={16} />}
                <div onClick={() => r && setDet(r)} style={{ flex: 1, minWidth: 0, cursor: r ? 'pointer' : 'default' }}>
                  <div style={{ color: r ? T.text : T.dim, fontSize: 15, fontWeight: 650, lineHeight: 1.25 }}>{r ? r.nombre : 'Receta eliminada'}</div>
                  <div className="num" style={{ color: T.muted, fontSize: 13.5, marginTop: 2 }}>{r ? fmt(recTotals(r, it.raciones).kcal, 0) + ' kcal' : ''}{it.raciones !== 1 ? ', ' + fmt(it.raciones, 2) + ' raciones' : ''}</div>
                </div>
                {r && <MiniBtn title="Cambiar por otra" onClick={() => otra(m[0], it)}><Icono n="varita" size={18} /></MiniBtn>}
                <MiniBtn title="Quitar" onClick={() => cambiar(i, m[0], (l) => l.filter((x) => x.id !== it.id))}>✕</MiniBtn>
              </div>
            );
          })}
        </Card>
      ))}
      {hay && <button onClick={aDiario} className="font-body btn btn-ghost" style={{ width: '100%', marginBottom: 8 }}>📓 Pasar este día al diario de hoy</button>}
      {lleno && <button onClick={() => commitDeshacible((prev) => ({ ...prev, comida: { ...prev.comida, plan: {} } }), 'Semana vaciada')} className="btn btn-ghost" style={{ width: '100%', color: T.muted }}>Vaciar la semana</button>}
      {pick && <PickRecetaModal titulo={DIAS_SEMANA[pick.dia] + ', ' + pick.momento} tipoInicial={pick.momento} onPick={(r, rac) => cambiar(pick.dia, pick.momento, (l) => l.concat([{ id: uid(), recetaId: r.id, raciones: rac }]))} onClose={() => setPick(null)} />}
      {det && <RecetaDetalle receta={det} onClose={() => setDet(null)} onEdit={null} />}
    </div>
  );
}

/* ---------- Agua (en litros; una botella de 1 L = 1) ---------- */

/* ---------- Agua: tocar la tarjeta suma una botella de 1 L ---------- */
export function sumarAgua({ state, commitDeshacible, fecha }) {
  const ag = state.comida.agua;
  const n = ag.dias[fecha] || 0;
  const v = Math.round((n + 1) * 100) / 100;
  commitDeshacible((prev) => ({ ...prev, comida: { ...prev.comida, agua: { ...prev.comida.agua, dias: { ...prev.comida.agua.dias, [fecha]: v } } } }), '💧 +1 botella · ' + fmt(v, 2) + ' de ' + fmt(ag.objetivo, 2) + ' L' + (v >= ag.objetivo && n < ag.objetivo ? ' · ¡objetivo cumplido!' : ''));
  Native.vibrate(20);
}

export function AguaRapida({ fecha }) {
  const { state, commit, commitDeshacible } = useGym();
  const ag = state.comida.agua;
  const editMode = state.meta.editMode;
  const hoy = ymd(new Date());
  const n = ag.dias[fecha] || 0;
  const r2 = (v) => Math.round(v * 100) / 100;
  const set = (v) => commit((prev) => ({ ...prev, comida: { ...prev.comida, agua: { ...prev.comida.agua, dias: { ...prev.comida.agua.dias, [fecha]: Math.max(0, r2(v)) } } } }), { key: 'agua:' + fecha });
  const meta = (v) => commit((prev) => ({ ...prev, comida: { ...prev.comida, agua: { ...prev.comida.agua, objetivo: v } } }), { key: 'agua:meta' });
  const cumplido = n >= ag.objetivo;
  const botellas = Math.min(12, Math.max(Math.ceil(ag.objetivo), Math.ceil(n)));
  const sumar = (e) => {
    if (e && e.target.closest && e.target.closest('[data-agua-ajustes]')) return;
    sumarAgua({ state, commitDeshacible, fecha });
  };
  const ult = [];
  for (let i = 6; i >= 0; i--) { const k = ymd(addDays(new Date(), -i)); ult.push({ k, v: ag.dias[k] || 0 }); }
  const maxV = Math.max(ag.objetivo, ...ult.map((u) => u.v), 1);
  return (
    <div data-testid="agua" role="button" tabIndex={0} onClick={sumar} onKeyDown={(e) => { if (e.key === 'Enter') sumar(e); }} className="card"
      style={{ marginBottom: 10, padding: 14, cursor: 'pointer', userSelect: 'none', borderColor: cumplido ? 'rgba(94,230,165,0.6)' : undefined }}>
      <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 14.5 }}>
        💧 Agua · <span data-testid="agua-total" style={{ color: cumplido ? '#5EE6A5' : T.text }}>{fmt(n, 2)} de {fmt(ag.objetivo, 2)} L{cumplido ? ' ✓' : ''}</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, margin: '10px 0 8px' }}>
        {Array.from({ length: botellas }).map((_, i) => {
          const nivel = Math.max(0, Math.min(1, n - i));
          return (
            <span key={i} style={{ position: 'relative', width: 24, height: 36, borderRadius: '7px 7px 8px 8px', overflow: 'hidden', border: '1.5px solid rgba(56,189,248,0.85)', background: 'var(--caja2)' }}>
              <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: nivel * 100 + '%', background: 'linear-gradient(180deg, rgba(var(--ac-rgb),0.6), rgba(56,189,248,0.95))' }} />
            </span>
          );
        })}
      </div>
      <div className="font-body" style={{ color: T.muted, fontSize: 13 }}>
        {cumplido ? '¡Objetivo cumplido! Toca para sumar otra botella de 1 L' : 'Toca para sumar una botella de 1 L · te faltan ' + fmt(Math.max(0, r2(ag.objetivo - n)), 2) + ' L'}
        {fecha !== hoy ? ' (día ' + fecha.split('-').reverse().slice(0, 2).join('/') + ')' : ''}
      </div>
      {editMode && (
        <div data-agua-ajustes onClick={(e) => e.stopPropagation()} style={{ marginTop: 12, paddingTop: 12, borderTop: '1px dashed rgba(245,181,74,0.6)', cursor: 'default' }}>
          <Label>Botellas al día (1 L cada una)</Label>
          <Stepper value={ag.objetivo} onChange={meta} min={1} max={10} step={0.5} suffix="L" />
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button disabled={n <= 0} onClick={() => set(n - 1)} data-testid="agua-quitar" className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13.5 }}>Quitar una botella</button>
            <button disabled={n <= 0} onClick={() => set(n - 0.5)} className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13.5 }}>➖ 0,5 L</button>
            <button onClick={() => set(n + 0.5)} className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13.5 }}>➕ 0,5 L</button>
          </div>
          <div style={{ marginTop: 10 }}>
            <LabeledNum label="Corregir el total (litros, por ejemplo 2,5)" suffix="L" value={n} onChange={(v) => set(v === null ? 0 : v)} />
          </div>
          <div style={{ marginTop: 12 }}>
            <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13, marginBottom: 10 }}>Últimos 7 días (litros)</div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 96 }}>
              {ult.map((u) => (
                <div key={u.k} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                  <div className="font-body" style={{ color: T.dim, fontSize: 12, marginBottom: 2 }}>{u.v ? fmt(u.v, 1) : ''}</div>
                  <div style={{ width: '100%', height: Math.max(3, (u.v / maxV) * 60) + 'px', borderRadius: 6, background: u.v >= ag.objetivo ? '#5EE6A5' : u.v ? 'linear-gradient(180deg, #22D3EE, #818CF8)' : 'var(--caja2)' }} />
                  <div className="font-body" style={{ color: T.dim, fontSize: 12, marginTop: 3 }}>{DIAS_SEMANA[(fromYmd(u.k).getDay() + 6) % 7].slice(0, 1)}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Macros del día: siempre arriba en Comida ---------- */
export function MacrosDia({ fecha, onAjustar }) {
  const { state } = useGym();
  const { plan, obj } = effNutri(state);
  const tot = entryTotals(state.comida.diario[fecha] || []);
  const hoy = ymd(new Date());
  const filas = plan.falta ? [] : [
    ['🔥 Calorías', tot.kcal, plan.kcal, 'kcal', '#F4F8F6'], ['🥩 Proteína', tot.p, plan.protG, 'g', '#22D3EE'], ['🍚 Hidratos', tot.c, plan.carbG, 'g', '#5EE6A5'], ['🥑 Grasas', tot.g, plan.fatG, 'g', '#F472B6'],
  ];
  return (
    <Card testid="macros-dia" style={{ marginBottom: 12 }}>
      {plan.falta ? (
        <div className="font-body" style={{ color: '#FDE68A', fontSize: 13.5, lineHeight: 1.5 }}>
          Rellena <b>Mi objetivo</b> para ver cuánto te queda de calorías y macros. {fecha === hoy ? 'Hoy llevas' : 'Ese día llevaste'} {Math.round(tot.kcal)} kcal.
        </div>
      ) : (
        <>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
            <Anillo pct={plan.kcal > 0 ? (tot.kcal / plan.kcal) * 100 : 0} size={116} grosor={12} color={tot.kcal > plan.kcal ? '#FF8A7A' : 'var(--ac)'}>
              <span style={{ textAlign: 'center', lineHeight: 1.1 }}>
                <b className="num" style={{ display: 'block', fontSize: 25, fontWeight: 780, letterSpacing: '-0.02em' }}>{fmt(Math.abs(plan.kcal - tot.kcal), 0)}</b>
                <span style={{ color: T.muted, fontSize: 13 }}>{tot.kcal > plan.kcal ? 'te pasas' : 'te quedan'}</span>
              </span>
            </Anillo>
            <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {filas.slice(1).map((f) => (
                <div key={f[0]}>
                  <div className="num" style={{ display: 'flex', justifyContent: 'space-between', gap: 8, fontSize: 14, marginBottom: 5 }}>
                    <span style={{ color: T.muted }}>{f[0].replace(/^\S+\s/, '')}</span><span style={{ color: T.muted }}><b style={{ color: T.text }}>{fmt(f[1], 0)}</b> / {fmt(f[2], 0)} g</span>
                  </div>
                  <Bar pct={f[2] > 0 ? (f[1] / f[2]) * 100 : 0} color={f[4]} height={7} />
                </div>
              ))}
            </div>
          </div>
        </>
      )}
      <div className="font-body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 13.5 }}>
        <span style={{ color: T.muted }}>{plan.falta ? 'Sin objetivo todavía' : fmt(tot.kcal, 0) + ' de ' + fmt(plan.kcal, 0) + ' kcal, ' + obj.label.toLowerCase()}</span>
        <button onClick={onAjustar} data-testid="macros-ajustar" className="font-body" style={{ background: 'transparent', border: 0, color: T.cyan, fontWeight: 700, fontSize: 14, cursor: 'pointer', padding: '6px 0' }}>Ajustar</button>
      </div>
    </Card>
  );
}

/* ---------- Pestaña ---------- */

export const SECCIONES_COMIDA = [['hoy', 'Hoy'], ['semana', 'Semana'], ['compra', 'Compra'], ['recetas', 'Recetas'], ['objetivo', 'Objetivo']];

export function ComidaTab() {
  const { state, commit } = useGym();
  const sec = SECCIONES_COMIDA.some((x) => x[0] === state.meta.comidaSec) ? state.meta.comidaSec : 'hoy';
  const setSec = (k) => commit((prev) => ({ ...prev, meta: { ...prev.meta, comidaSec: k } }));
  const [fecha, setFecha] = useState(ymd(new Date()));
  return (
    <div>
      <EditLockBar />
      <Segmentos opciones={SECCIONES_COMIDA} valor={sec} onChange={setSec} testid="comida-secciones" />
      {(sec === 'hoy' || sec === 'objetivo') && <MacrosDia fecha={fecha} onAjustar={() => setSec('objetivo')} />}
      {sec === 'hoy' && <DiarioSec fecha={fecha} setFecha={setFecha} />}
      {sec === 'semana' && <PlanSec />}
      {sec === 'compra' && <CompraSec />}
      {sec === 'recetas' && <RecetasSec />}
      {sec === 'objetivo' && (
        <>
          <div className="font-body" style={{ color: T.muted, fontSize: 13.5, marginBottom: 10, lineHeight: 1.5 }}>Cambia tu objetivo y tus datos: las calorías y macros de arriba se ajustan solas.</div>
          <NutricionCard />
        </>
      )}
    </div>
  );
}
