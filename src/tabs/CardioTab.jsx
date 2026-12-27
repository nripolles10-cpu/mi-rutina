import React, { useState } from 'react';
import { portadaCardio } from '../data/imagenes.js';
import { Foto } from '../components/Foto.jsx';
import { Card, Label, TextField, useGym } from '../components/ui.jsx';
import { CardioPresetsModal } from '../components/Herramientas.jsx';
import { Icono } from '../components/Icono.jsx';
import { T } from '../data/theme.js';
import { fromYmd, ymd } from '../utils/format.js';
import { Native } from '../native/index.js';
import { alternarHoy, DIAS_CORTOS, DIAS_LARGOS, diasDe, fechasSemana, hechoHoy, hechosDe, modoDe, previstosDe, semanaDe, tocaHoy, toggleDia, vecesDe } from '../utils/cardio.js';

const opcion = (on) => ({
  flex: 1, minWidth: 0, minHeight: 46, borderRadius: 14, cursor: 'pointer', fontWeight: 700, fontSize: 14.5, padding: '6px 8px', lineHeight: 1.25,
  border: 0, background: on ? 'var(--ac)' : 'var(--caja2)', color: on ? '#06201B' : 'var(--muted)',
});

// Elegir cómo se lleva el cardio: días concretos de la semana o cuántos días a la semana
export function ModoCardio({ c, onChange }) {
  const modo = modoDe(c);
  const veces = vecesDe(c);
  return (
    <div>
      <Label>¿Cómo lo quieres llevar?</Label>
      <div style={{ display: 'flex', gap: 6, marginBottom: 10 }}>
        <button type="button" className="font-body" aria-pressed={modo === 'dias'} onClick={() => onChange({ modo: 'dias' })} style={opcion(modo === 'dias')}>Días concretos</button>
        <button type="button" className="font-body" aria-pressed={modo === 'veces'} onClick={() => onChange({ modo: 'veces', veces: veces || 3 })} style={opcion(modo === 'veces')}>Cuántos días a la semana</button>
      </div>
      {modo === 'dias' ? (
        <DiasCardio c={c} onChange={(dias) => onChange({ dias })} />
      ) : (
        <div>
          <Label>¿Cuántos días a la semana?</Label>
          <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
            {[1, 2, 3, 4, 5, 6, 7].map((n) => (
              <button key={n} type="button" onClick={() => onChange({ modo: 'veces', veces: n })} aria-pressed={n === veces} aria-label={n + (n === 1 ? ' día' : ' días') + ' a la semana'} className="font-body num" style={opcion(n === veces)}>{n}</button>
            ))}
          </div>
          <div className="font-body" style={{ color: T.muted, fontSize: 14 }}>{veces ? veces + (veces === 1 ? ' día' : ' días') + ' a la semana, el día que te venga bien.' : 'Elige cuántos días a la semana.'}</div>
        </div>
      )}
    </div>
  );
}

function DiasCardio({ c, onChange }) {
  const dias = diasDe(c);
  return (
    <div>
      <Label>¿Qué días lo haces?</Label>
      <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
        {DIAS_CORTOS.map((letra, i) => {
          const dia = i + 1;
          const on = dias.indexOf(dia) !== -1;
          return (
            <button key={dia} type="button" onClick={() => onChange(toggleDia(c, dia))} aria-pressed={on} aria-label={DIAS_LARGOS[i]} className="font-body" style={opcion(on)}>{letra}</button>
          );
        })}
      </div>
      <div className="font-body" style={{ color: T.muted, fontSize: 14 }}>{dias.length ? dias.length + ' días a la semana' : 'Elige los días; así llevas la cuenta.'}</div>
    </div>
  );
}

// Los siete días de esta semana: hechos, los que tocan y los que quedan. Un día pasado se marca tocándolo
function TiraSemana({ c, hoy, onChange }) {
  const hoyK = ymd(hoy);
  const hechos = hechosDe(c);
  const toca = modoDe(c) === 'dias' ? diasDe(c) : [];
  return (
    <div data-testid="tira-cardio" style={{ display: 'flex', gap: 4, margin: '12px 0 14px' }}>
      {fechasSemana(hoy).map((k, i) => {
        const on = hechos.indexOf(k) !== -1, futuro = k > hoyK, esHoy = k === hoyK;
        return (
          <button key={k} type="button" disabled={futuro} aria-pressed={on} aria-label={DIAS_LARGOS[i] + (on ? ', hecho' : '')} onClick={() => onChange({ hechos: alternarHoy(c, fromYmd(k)) })} className="font-body"
            style={{ flex: 1, minWidth: 0, padding: 0, border: 0, background: 'none', cursor: futuro ? 'default' : 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
            <span style={{ width: '100%', maxWidth: 40, aspectRatio: '1', borderRadius: 13, display: 'flex', alignItems: 'center', justifyContent: 'center', boxSizing: 'border-box',
              background: on ? '#5EE6A5' : 'var(--caja2)', color: '#06201B', boxShadow: !on && esHoy ? 'inset 0 0 0 2px var(--ac)' : 'none' }}>
              {on ? <Icono n="check" size={19} grosor={3} /> : toca.indexOf(i + 1) !== -1 ? <span style={{ width: 8, height: 8, borderRadius: 9, background: 'var(--ac)' }} /> : null}
            </span>
            <span style={{ fontSize: 13, fontWeight: esHoy ? 750 : 600, color: esHoy ? 'var(--ac)' : 'var(--muted)' }}>{DIAS_CORTOS[i]}</span>
          </button>
        );
      })}
    </div>
  );
}

// que: 'cardio' o 'movilidad' (solo cambia el texto)
export function Cumplir({ c, onChange, showToast, que = 'cardio' }) {
  const hoy = new Date();
  const toca = tocaHoy(c, hoy);
  const hecho = hechoHoy(c, hoy);
  const sem = semanaDe(c, hoy);
  const marcar = () => {
    onChange({ hechos: alternarHoy(c, hoy) });
    if (!hecho) { Native.vibrate(40); showToast(sem.hechas + 1 >= sem.previstos ? '¡Semana de ' + que + ' cumplida!' : (que === 'cardio' ? 'Cardio de hoy hecho ✓' : 'Movilidad de hoy hecha ✓'), 'pr'); }
  };
  if (!sem.previstos) return null;
  return (
    <div style={{ marginTop: 14 }}>
      <div className="font-body num" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', color: T.text, fontSize: 15.5, fontWeight: 700 }}>
        <span>Esta semana</span>
        <span style={{ color: sem.cumplida ? '#5EE6A5' : 'var(--ac)' }}>{sem.hechas} de {sem.previstos}{sem.cumplida ? ', cumplida' : ''}</span>
      </div>
      <TiraSemana c={c} hoy={hoy} onChange={onChange} />
      <button onClick={marcar} className={'font-body btn ' + (hecho ? 'btn-ghost' : 'btn-primary')} style={{ width: '100%', minHeight: 50, color: hecho ? '#5EE6A5' : undefined }} aria-pressed={hecho}>
        <Icono n="check" size={20} grosor={2.6} />{hecho ? 'Hecho hoy' : 'He hecho ' + (que === 'cardio' ? 'el cardio' : 'la movilidad') + ' de hoy'}
      </button>
      {!toca && !hecho && <div className="font-body" style={{ color: T.muted, fontSize: 13.5, textAlign: 'center', marginTop: 8 }}>Hoy no te tocaba, pero cuenta igual.</div>}
    </div>
  );
}

const BotonEditar = ({ on, onClick, testid }) => (
  <button type="button" onClick={onClick} data-testid={testid} aria-expanded={on} className="font-body btn btn-ghost" style={{ padding: '8px 14px', fontSize: 14, flexShrink: 0 }}>{on ? 'Listo' : <><Icono n="editar" size={17} />Editar</>}</button>
);
export { BotonEditar };

// Una tarjeta de cardio: por defecto solo nombre, descripción y cumplimiento de la semana.
// Al pulsar "Editar" aparecen los días, la frecuencia y el resto de ajustes.
function CardioItem({ c, editMode, updateCardio, askConfirm, removeCardio, showToast }) {
  const [editando, setEditando] = useState(false);
  const foto = portadaCardio(c.name);
  return (
    <Card style={{ marginBottom: 12 }}>
      {foto && (
        <div style={{ position: 'relative', margin: '-16px -16px 14px', overflow: 'hidden' }}>
          <Foto src={foto} titulo={c.name} style={{ width: '100%', height: 170, display: 'block', borderRadius: 0 }} />
          <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', background: 'linear-gradient(180deg, rgba(20,34,32,0) 40%, rgba(20,34,32,0.95))' }} />
        </div>
      )}
      <div className="fila-cardio" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 6, position: 'relative', marginTop: foto ? -34 : 0 }}>
        <div className="font-display" style={{ color: '#FFFFFF', fontWeight: 800, fontSize: 23, letterSpacing: '-0.025em', lineHeight: 1.15 }}>{c.name}</div>
        <BotonEditar on={editando} onClick={() => setEditando(!editando)} />
      </div>
      {!editando && (
        <>
          <div className="font-body" style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.5 }}>{c.detalle || 'Sin descripción. Toca Editar para añadirla.'}</div>
          {previstosDe(c) === 0
            ? <button type="button" onClick={() => setEditando(true)} data-testid="cardio-sin-plan" className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 12 }}>Elegir qué días o cuántos a la semana</button>
            : <Cumplir c={c} showToast={showToast} onChange={(p) => updateCardio(c.id, p)} />}
        </>
      )}
      {editando && (
        <>
          {editMode && (
            <>
              <Label>Nombre</Label>
              <TextField value={c.name} onChange={(v) => updateCardio(c.id, { name: v }, 'cardio:' + c.id + ':name')} placeholder="ej. Cinta" />
            </>
          )}
          <Label style={{ marginTop: editMode ? 10 : 0 }}>Frecuencia</Label>
          <TextField forceEditable value={c.frecuencia} onChange={(v) => updateCardio(c.id, { frecuencia: v }, 'cardio:' + c.id + ':frec')} placeholder="ej. 3 días / semana" />
          <Label style={{ marginTop: 10 }}>Descripción</Label>
          <TextField multiline forceEditable value={c.detalle} onChange={(v) => updateCardio(c.id, { detalle: v }, 'cardio:' + c.id + ':det')} placeholder="ej. 20 min, inclinación 12, velocidad 4,5" rows={2} />
          <div style={{ marginTop: 12 }}>
            <ModoCardio c={c} onChange={(p) => updateCardio(c.id, p, 'cardio:' + c.id + ':modo')} />
          </div>
          {editMode && (
            <button onClick={() => askConfirm({ title: '¿Quitar este cardio?', text: 'Se quitará "' + c.name + '".', confirmLabel: 'Quitar', onConfirm: () => removeCardio(c.id) })}
              className="font-body btn btn-danger" style={{ width: '100%', marginTop: 12, fontSize: 13.5 }}>Quitar este cardio</button>
          )}
        </>
      )}
    </Card>
  );
}

export function CardioTab() {
  const { state, updateCardio, addCardio, removeCardio, askConfirm, showToast } = useGym();
  const editMode = state.meta.editMode;
  const [tipos, setTipos] = useState(false);
  return (
    <div>
      <button onClick={() => setTipos(true)} className="font-body btn btn-primary" style={{ width: '100%', marginBottom: 14 }}><Icono n="correr" size={20} />Elegir tipo de cardio</button>
      {tipos && <CardioPresetsModal onClose={() => setTipos(false)} />}
      {state.cardio.length === 0 && (
        <Card style={{ marginBottom: 10 }}><p className="font-body" style={{ color: T.muted, fontSize: 13, textAlign: 'center', margin: 0 }}>No tienes cardio apuntado.{editMode ? '' : ' Elige un tipo aquí arriba o abre el candado para añadirlo a mano.'}</p></Card>
      )}
      {state.cardio.map((c) => (
        <CardioItem key={c.id} c={c} editMode={editMode} updateCardio={updateCardio} askConfirm={askConfirm} removeCardio={removeCardio} showToast={showToast} />
      ))}
      {editMode && (
        <button onClick={addCardio} className="font-body btn btn-ghost" style={{ width: '100%' }}><Icono n="sumar" size={18} />Añadir cardio</button>
      )}
    </div>
  );
}
