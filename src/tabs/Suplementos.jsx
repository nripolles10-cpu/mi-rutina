import React, { useState } from 'react';
import { Banner, Bar, BotonHecho, Card, Chip, EditLockBar, Label, MiniBtn, Miniatura, SupRow, TextField, useGym } from '../components/ui.jsx';
import { Foto } from '../components/Foto.jsx';
import { Icono } from '../components/Icono.jsx';
import { T } from '../data/theme.js';
import { IMG_PORTADAS, imagenSuplemento } from '../data/imagenes.js';
import { DIAS_CORTOS, diaDeLaSemana } from '../utils/cardio.js';
import { addDays, uid, ymd } from '../utils/format.js';
import { CUANDO_SUP, alternarTodos, alternarTomado, cuandoDe, dosisDe, rachaSup, resumenSup, suplementosDe, tomadosEl } from '../utils/panel.js';

/* =========================================================================
   SUPLEMENTOS: qué tomas, cuánto, y el check de cada día
   ========================================================================= */

// Los últimos siete días de un suplemento
function SieteDias({ id }) {
  const { state } = useGym();
  const hoy = new Date();
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, margin: '12px 0 4px' }}>
      {[6, 5, 4, 3, 2, 1, 0].map((n) => {
        const d = addDays(hoy, -n);
        const si = tomadosEl(state, ymd(d)).includes(id);
        const tocaba = suplementosDe(state, ymd(d)).some((s) => s.id === id);
        return (
          <div key={n} style={{ textAlign: 'center' }}>
            <span style={{ width: 30, height: 30, borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: si ? '#5EE6A5' : tocaba ? 'var(--caja2)' : 'transparent', color: '#06201B' }}>{si ? <Icono n="check" size={16} grosor={2.8} /> : null}</span>
            <span style={{ display: 'block', fontSize: 13, marginTop: 3, fontWeight: 650, color: n === 0 ? T.text : T.dim }}>{n === 0 ? 'Hoy' : DIAS_CORTOS[diaDeLaSemana(d) - 1]}</span>
          </div>
        );
      })}
    </div>
  );
}

function FilaSuplemento({ s, toca }) {
  const { state, commit } = useGym();
  const [abierto, setAbierto] = useState(false);
  const hoyK = ymd(new Date());
  const tomado = tomadosEl(state, hoyK).includes(s.id);
  const dosis = dosisDe(s);
  const img = imagenSuplemento(s.nombre);
  const cuando = cuandoDe(s);
  return (
    <Card style={{ marginBottom: 10, padding: 10 }} testid={'sup-' + s.id}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        {img ? <Foto src={img} titulo={s.nombre} style={{ width: 62, height: 62, borderRadius: 17, flexShrink: 0 }} /> : <Miniatura icono="pastilla" color="#A78BFA" size={62} />}
        <button type="button" onClick={() => setAbierto(!abierto)} aria-expanded={abierto} className="tocable font-body" style={{ background: 'none', padding: '6px 0', flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', color: T.text, fontWeight: 700, fontSize: 16.5, lineHeight: 1.25 }}>{s.nombre}</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: T.muted, fontSize: 14, marginTop: 2 }}>
            <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{dosis || 'Sin dosis apuntada'}</span>
            <Icono n="abajo" size={14} style={{ flexShrink: 0, transform: abierto ? 'rotate(180deg)' : 'none' }} />
          </span>
        </button>
        {toca && <BotonHecho on={tomado} onClick={() => commit((p) => alternarTomado(p, s.id, hoyK))} etiqueta={(tomado ? 'Quitar la toma de ' : 'He tomado ') + s.nombre} testid={'tomado-' + s.id} />}
      </div>
      {abierto && (
        <div className="font-body" style={{ padding: '4px 4px 2px' }}>
          {cuando !== 'no' && <SieteDias id={s.id} />}
          {s.nota ? <p style={{ color: T.muted, fontSize: 14, lineHeight: 1.55, margin: '10px 0', whiteSpace: 'pre-wrap' }}>{s.nota}</p> : null}
          {s.filas.map((r) => <SupRow key={r.id} label={r.label} value={r.value} highlight={r.destacado} />)}
          <Label style={{ marginTop: 14 }}>Cuándo lo tomas</Label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {CUANDO_SUP.map(([k, t]) => <Chip key={k} active={cuando === k} onClick={() => commit((p) => ({ ...p, extras: { ...p.extras, suplementos: p.extras.suplementos.map((x) => (x.id === s.id ? { ...x, cuando: k } : x)) } }))}>{t}</Chip>)}
          </div>
        </div>
      )}
    </Card>
  );
}

const sub = { fontWeight: 700, fontSize: 15, color: 'var(--muted)', margin: '18px 0 9px' };

export function SuplementosTab() {
  const { state, commitDeshacible } = useGym();
  const editMode = state.meta.editMode;
  const sups = state.extras.suplementos;
  const hoyK = ymd(new Date());
  const r = resumenSup(state, hoyK);
  const racha = rachaSup(state, new Date());
  const deHoy = r.tocan.map((s) => s.id);
  const otroDia = sups.filter((s) => !deHoy.includes(s.id) && cuandoDe(s) !== 'no');
  const sinSeguir = sups.filter((s) => cuandoDe(s) === 'no');
  return (
    <div data-testid="pantalla-suplementos">
      <EditLockBar />
      {!editMode && sups.length > 0 && (
        <Banner src={IMG_PORTADAS.suplementos} alto={186} testid="sup-hoy">
          {r.total > 0 ? (
            <>
              <div className="num" style={{ color: '#FFFFFF', fontWeight: 780, fontSize: 30, letterSpacing: '-0.025em', lineHeight: 1.1 }}>{r.completo ? 'Todo tomado' : r.hechos + ' de ' + r.total + ' hoy'}</div>
              <div style={{ color: '#DCE8E4', fontSize: 14.5, margin: '4px 0 12px' }}>{racha > 1 ? racha + ' días seguidos sin saltarte ninguno' : r.completo ? 'Mañana empieza de cero' : 'Marca lo que ya hayas tomado'}</div>
              <Bar pct={(r.hechos / r.total) * 100} color="#5EE6A5" height={8} />
              <button onClick={() => commitDeshacible((p) => alternarTodos(p, hoyK), r.completo ? 'Quitadas las tomas de hoy' : 'Todo tomado ✓')} data-testid="sup-todos" className={'font-body btn ' + (r.completo ? 'btn-ghost' : 'btn-primary')} style={{ marginTop: 12, width: '100%' }}>{r.completo ? 'Desmarcar los de hoy' : 'He tomado todos'}</button>
            </>
          ) : <div style={{ color: '#FFFFFF', fontWeight: 750, fontSize: 22, lineHeight: 1.2 }}>Hoy no te toca ninguno</div>}
        </Banner>
      )}
      {editMode ? <EditarSuplementos /> : (
        <>
          {sups.length === 0 && <Card><p className="font-body" style={{ color: T.muted, fontSize: 14.5, textAlign: 'center', margin: 0, lineHeight: 1.5 }}>No tienes suplementos apuntados. Abre el candado de arriba para añadirlos.</p></Card>}
          {r.tocan.map((s) => <FilaSuplemento key={s.id} s={s} toca />)}
          {otroDia.length > 0 && <><div style={sub}>Los días de entreno</div>{otroDia.map((s) => <FilaSuplemento key={s.id} s={s} />)}</>}
          {sinSeguir.length > 0 && <><div style={sub}>Sin seguimiento</div>{sinSeguir.map((s) => <FilaSuplemento key={s.id} s={s} />)}</>}
        </>
      )}
    </div>
  );
}

// Con el candado abierto: nombre, nota y dosis de cada uno
function EditarSuplementos() {
  const { state, commit, askConfirm } = useGym();
  const sups = state.extras.suplementos;
  const setSups = (fn, key) => commit((prev) => ({ ...prev, extras: { ...prev.extras, suplementos: fn(prev.extras.suplementos) } }), key ? { key: key } : {});
  const patchSup = (id, patch, key) => setSups((arr) => arr.map((s) => (s.id === id ? { ...s, ...patch } : s)), key);
  const patchFila = (sid, fid, patch, key) => setSups((arr) => arr.map((s) => (s.id === sid ? { ...s, filas: s.filas.map((r) => (r.id === fid ? { ...r, ...patch } : r)) } : s)), key);
  return (
    <div style={{ marginBottom: 22 }}>
      {sups.map((s) => (
        <Card key={s.id} style={{ marginBottom: 14 }}>
          <Label>Nombre</Label>
          <TextField value={s.nombre} onChange={(v) => patchSup(s.id, { nombre: v }, 'sup:' + s.id + ':n')} placeholder="ej. Creatina" />
          <Label style={{ marginTop: 10 }}>Nota</Label>
          <TextField multiline value={s.nota} onChange={(v) => patchSup(s.id, { nota: v }, 'sup:' + s.id + ':nota')} placeholder="Texto libre (cuándo tomarlo, ciclos…)" rows={2} />
          {s.filas.map((r) => (
            <div key={r.id} style={{ display: 'flex', gap: 6, alignItems: 'center', marginTop: 8 }}>
              <input type="text" value={r.label} placeholder="Concepto" onChange={(e) => patchFila(s.id, r.id, { label: e.target.value }, 'sup:' + r.id + ':l')} className="font-body inp" style={{ flex: 1.2, minWidth: 0, fontSize: 13.5, padding: '8px' }} />
              <input type="text" value={r.value} placeholder="Dosis" onChange={(e) => patchFila(s.id, r.id, { value: e.target.value }, 'sup:' + r.id + ':v')} className="font-body inp" style={{ flex: 1, minWidth: 0, fontSize: 13.5, padding: '8px' }} />
              <MiniBtn title="Destacar" onClick={() => patchFila(s.id, r.id, { destacado: !r.destacado })} style={{ color: r.destacado ? '#FCD34D' : undefined }}><Icono n="estrella" size={18} relleno={r.destacado} /></MiniBtn>
              <MiniBtn title="Quitar fila" onClick={() => patchSup(s.id, { filas: s.filas.filter((x) => x.id !== r.id) })}><Icono n="cerrar" size={16} /></MiniBtn>
            </div>
          ))}
          <button onClick={() => patchSup(s.id, { filas: s.filas.concat([{ id: uid(), label: '', value: '', destacado: false }]) })} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 10, fontSize: 13.5 }}>Añadir fila</button>
          <button onClick={() => askConfirm({ title: '¿Quitar suplemento?', text: 'Se quitará "' + s.nombre + '".', confirmLabel: 'Quitar', onConfirm: () => setSups((arr) => arr.filter((x) => x.id !== s.id)) })} className="font-body btn btn-danger" style={{ width: '100%', marginTop: 8, fontSize: 13.5 }}>Quitar este suplemento</button>
        </Card>
      ))}
      <button onClick={() => setSups((arr) => arr.concat([{ id: 'sup_' + uid(), nombre: 'Nuevo suplemento', nota: '', filas: [{ id: uid(), label: 'Dosis', value: '', destacado: false }] }]))} className="font-body btn btn-ghost" style={{ width: '100%', padding: '13px', borderRadius: 14 }}>Añadir suplemento</button>
    </div>
  );
}
