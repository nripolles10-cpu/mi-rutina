import React, { useState } from 'react';
import { Label, Modal, useGym } from './ui.jsx';
import { Icono } from './Icono.jsx';
import { T } from '../data/theme.js';
import { DIAS_LARGOS } from '../utils/cardio.js';
import { enOtroGimnasio } from '../utils/auto.js';
import { ymd } from '../utils/format.js';
import { MAX_GIMNASIOS, diasDe, gimDe, gimnasioDe, gimnasiosDe, hayGimnasios, nombreGim, nombrePorDefecto, porGimnasio } from '../utils/gimnasios.js';

/* =========================================================================
   DOS GIMNASIOS: elegir en cuál estás, ponerles nombre, añadir otro y copiar días de uno a otro
   ========================================================================= */

// Un botón por gimnasio, con su nombre entero (si es largo, en dos líneas). sobreColor: encima de la tarjeta de color de Hoy
export function SelectorGim({ valor, onChange, sobreColor, testid = 'selector-gim', style }) {
  const { state } = useGym();
  const l = gimnasiosDe(state);
  if (!l.length) return null;
  return (
    <div role="radiogroup" aria-label="Gimnasio" data-testid={testid} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4, padding: 4, borderRadius: 18, background: sobreColor ? 'rgba(6,32,27,0.14)' : 'var(--caja)', ...style }}>
      {l.map((g, i) => {
        const on = g.id === valor;
        return (
          <button key={g.id} type="button" role="radio" aria-checked={on} onClick={() => { if (!on) onChange(g.id); }} className="font-body"
            style={{ gridColumn: l.length % 2 && i === l.length - 1 ? '1 / -1' : undefined, border: 0, borderRadius: 14, minHeight: 48, padding: '8px 10px', fontWeight: 700, fontSize: 14.5, lineHeight: 1.2, cursor: 'pointer', overflowWrap: 'anywhere', transition: 'background .15s',
              background: on ? (sobreColor ? '#06201B' : 'var(--ac)') : 'transparent', color: on ? (sobreColor ? '#F4F8F6' : '#06201B') : sobreColor ? '#06201B' : T.muted }}>{g.nombre.trim() || nombrePorDefecto(i)}</button>
        );
      })}
    </div>
  );
}

// El nombre del gimnasio con su icono, para títulos y filas. No sale nada si solo hay uno
export function NombreGim({ dia, gym, style }) {
  const { state } = useGym();
  const nombre = nombreGim(state, gym || (dia ? gimDe(state, dia) : null));
  if (!nombre) return null;
  return <span className="font-body" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 650, fontSize: 14, lineHeight: 1.25, ...style }}><Icono n="lugar" size={16} grosor={2.1} style={{ flexShrink: 0 }} />{nombre}</span>;
}

// Todos tus entrenos, separados por gimnasio, para elegir uno
export function ListaEntrenos({ onElegir, actual, gym }) {
  const { state } = useGym();
  const grupos = porGimnasio(state).filter((g) => g.dias.length && (!gym || g.id === gym));
  return (
    <div data-testid="lista-entrenos">
      {grupos.map((g, n) => (
        <div key={g.id || 'uno'} style={{ marginTop: n ? 18 : 0 }}>
          {g.nombre && !gym && <NombreGim gym={g.id} style={{ color: T.muted, marginBottom: 8, fontSize: 15 }} />}
          {g.dias.map((d) => (
            <button key={d.id} type="button" onClick={() => onElegir(d.id, g.id)} aria-pressed={actual === d.id} className="tocable card font-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 8, color: T.text, textAlign: 'left', ...(actual === d.id ? { background: 'rgba(var(--ac-rgb),0.17)' } : {}) }}>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: 'block', fontWeight: 700, fontSize: 16, lineHeight: 1.25 }}>{d.label}</span>
                {d.semana ? <span style={{ display: 'block', color: T.muted, fontSize: 13.5, marginTop: 2 }}>Los {DIAS_LARGOS[d.semana - 1]}{/s$/.test(DIAS_LARGOS[d.semana - 1]) ? '' : 's'}</span> : null}
              </span>
              <Icono n={actual === d.id ? 'check' : 'chevron'} size={18} style={{ flexShrink: 0 }} />
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

const cuantos = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

function Opcion({ on, onClick, titulo, texto }) {
  return (
    <button type="button" role="radio" aria-checked={on} onClick={onClick} className="font-body" style={{ display: 'flex', alignItems: 'flex-start', gap: 12, width: '100%', textAlign: 'left', padding: 14, marginBottom: 8, borderRadius: 18, border: '2px solid ' + (on ? 'var(--ac)' : 'transparent'), background: on ? 'rgba(var(--ac-rgb),0.14)' : 'var(--caja)', color: T.text, cursor: 'pointer' }}>
      <span aria-hidden="true" style={{ width: 24, height: 24, borderRadius: 99, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: on ? 'var(--ac)' : 'var(--caja3)', color: '#06201B' }}>{on && <Icono n="check" size={15} grosor={3} />}</span>
      <span><span style={{ display: 'block', fontWeight: 700, fontSize: 15.5, lineHeight: 1.3 }}>{titulo}</span><span style={{ display: 'block', color: T.muted, fontSize: 14, lineHeight: 1.45, marginTop: 2 }}>{texto}</span></span>
    </button>
  );
}

// El primero (con el nombre de los dos) o uno más
function NuevoGimnasio({ onListo }) {
  const { state, crearGimnasio } = useGym();
  const l = gimnasiosDe(state);
  const [actual, setActual] = useState('');
  const [nuevo, setNuevo] = useState('');
  const [copiar, setCopiar] = useState(false);
  const [de, setDe] = useState(l.length ? l[0].id : null);
  const conDias = state.days.length > 0;
  return (
    <div data-testid="nuevo-gimnasio">
      {!l.length && (
        <>
          <p className="font-body" style={{ color: T.muted, fontSize: 15, lineHeight: 1.5, margin: '0 0 18px' }}>La rutina que tienes ahora se queda como está, con sus pesos y su historial. El otro gimnasio lleva la suya: sus días, sus ejercicios y sus pesos.</p>
          <Label>El gimnasio de tu rutina de ahora</Label>
          <input type="text" value={actual} maxLength={40} onChange={(e) => setActual(e.target.value)} placeholder={nombrePorDefecto(0)} aria-label="Nombre del gimnasio de ahora" className="font-body inp" style={{ fontSize: 16, minHeight: 50, marginBottom: 14 }} />
        </>
      )}
      <Label>El gimnasio nuevo</Label>
      <input type="text" value={nuevo} maxLength={40} onChange={(e) => setNuevo(e.target.value)} placeholder={nombrePorDefecto(l.length || 1)} aria-label="Nombre del gimnasio nuevo" className="font-body inp" style={{ fontSize: 16, minHeight: 50, marginBottom: 18 }} />
      {conDias && (
        <div role="radiogroup" aria-label="Cómo empieza el gimnasio nuevo">
          <Label>Su rutina empieza</Label>
          <Opcion on={!copiar} onClick={() => setCopiar(false)} titulo="Vacía" texto="Montas tú los días y los ejercicios que quieras." />
          <Opcion on={copiar} onClick={() => setCopiar(true)} titulo="Copiada de la que tengo" texto="Mismos días y ejercicios. Salen con los mismos pesos, para que solo cambies los que allí sean distintos. Su historial empieza de cero." />
          {copiar && l.length > 1 && <SelectorGim valor={de} onChange={setDe} style={{ marginBottom: 8 }} />}
        </div>
      )}
      <button type="button" onClick={() => { crearGimnasio({ nombreActual: actual, nombre: nuevo, copiar: copiar && conDias, de }); onListo(); }} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 10 }}>Crear gimnasio</button>
    </div>
  );
}

export function GimnasiosModal({ onClose, crear }) {
  const { state, renombrarGimnasio, quitarGimnasio, askConfirm } = useGym();
  const [creando, setCreando] = useState(!!crear);
  const l = gimnasiosDe(state);
  if (!l.length || creando) return <Modal title={l.length ? 'Otro gimnasio' : 'Dos gimnasios'} onClose={l.length && !crear ? () => setCreando(false) : onClose}><NuevoGimnasio onListo={onClose} /></Modal>;
  const quitar = (g) => askConfirm({
    title: '¿Quitar ' + g.nombre + '?',
    text: 'Se quita su rutina (' + cuantos(diasDe(state, g.id).length, 'día', 'días') + '). Los entrenos que ya hiciste allí siguen en tu calendario y en tu racha. ' + (l.length === 2 ? 'Te quedas con un solo gimnasio, como antes.' : 'Los demás no cambian.'),
    confirmLabel: 'Quitar gimnasio', onConfirm: () => { quitarGimnasio(g.id); onClose(); },
  });
  return (
    <Modal title="Tus gimnasios" onClose={onClose}>
      <div data-testid="tus-gimnasios">
        {l.map((g, i) => {
          const dias = diasDe(state, g.id);
          const n = new Set(dias.flatMap((d) => d.ids)).size;
          return (
            <div key={g.id} className="card" style={{ marginBottom: 10 }}>
              <Label>Nombre</Label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input type="text" value={g.nombre} maxLength={40} onChange={(e) => renombrarGimnasio(g.id, e.target.value)} onBlur={(e) => { if (!e.target.value.trim()) renombrarGimnasio(g.id, nombrePorDefecto(i)); }} placeholder={nombrePorDefecto(i)} aria-label={'Nombre del gimnasio ' + (i + 1)} className="font-body inp" style={{ fontSize: 16, minHeight: 50, flex: 1, minWidth: 0 }} />
                <button type="button" onClick={() => quitar(g)} aria-label={'Quitar ' + g.nombre} className="btn btn-ghost" style={{ width: 50, minHeight: 50, padding: 0, flexShrink: 0, color: T.muted }}><Icono n="papelera" size={20} /></button>
              </div>
              <div className="font-body num" style={{ color: T.muted, fontSize: 14, marginTop: 8 }}>{dias.length ? cuantos(dias.length, 'día', 'días') + ' y ' + cuantos(n, 'ejercicio', 'ejercicios') : 'Sin rutina todavía'}</div>
            </div>
          );
        })}
        {l.length < MAX_GIMNASIOS && <button type="button" onClick={() => setCreando(true)} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 4 }}><Icono n="sumar" size={19} />Añadir otro gimnasio</button>}
      </div>
    </Modal>
  );
}

// Entreno → Rutina: tocar un gimnasio es decir que hoy vas a ese, y Hoy cambia con él.
// Si hoy ya llevas algo en otro, solo enseña su rutina (y ofrece cambiar). El lápiz sale con el candado abierto.
export function BarraGimnasios() {
  const { state, gimVisto, setGimVista, entrenarEn } = useGym();
  const [abierto, setAbierto] = useState(false);
  if (!hayGimnasios(state)) return null;
  const hoyK = ymd(new Date());
  const otro = enOtroGimnasio(state, hoyK, gimVisto);
  const elegir = (g) => { if (enOtroGimnasio(state, hoyK, g) || gimnasioDe(state, hoyK) === g) setGimVista(g); else entrenarEn(g, true); };
  return (
    <>
      <div style={{ display: 'flex', gap: 8, alignItems: 'stretch', marginBottom: 14 }}>
        <SelectorGim valor={gimVisto} onChange={elegir} testid="rutina-gimnasios" style={{ flex: 1, minWidth: 0 }} />
        {state.meta.editMode && <button type="button" onClick={() => setAbierto(true)} aria-label="Nombres de los gimnasios" className="font-body" style={{ width: 48, border: 0, borderRadius: 18, background: 'var(--caja)', color: T.cyan, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}><Icono n="editar" size={20} /></button>}
        {abierto && <GimnasiosModal onClose={() => setAbierto(false)} />}
      </div>
      {gimnasioDe(state, hoyK) !== gimVisto && (
        <div data-testid="hoy-en-otro" style={{ marginBottom: 14 }}>
          <div className="font-body" style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.45 }}>{(otro && otro.day ? (otro.hecho ? 'Hoy ya has hecho ' : 'Hoy llevas a medias ') + otro.day.label + ' en ' : 'Hoy vas a ') + nombreGim(state, gimnasioDe(state, hoyK))}</div>
          {!(otro && otro.hecho) && <button type="button" onClick={() => entrenarEn(gimVisto, true)} data-testid="hoy-aqui" className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 8 }}><Icono n="lugar" size={19} />Hoy entreno en {nombreGim(state, gimVisto)}</button>}
        </div>
      )}
    </>
  );
}

// Abajo del todo: añadir el segundo gimnasio. Con dos o más, solo con el candado abierto
export function AnadirGimnasio() {
  const { state } = useGym();
  const [abierto, setAbierto] = useState(false);
  const n = gimnasiosDe(state).length;
  if (n && (!state.meta.editMode || n >= MAX_GIMNASIOS)) return null;
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} data-testid="anadir-gimnasio" className="tocable card font-body" style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 14, color: T.text, textAlign: 'left' }}>
        <span style={{ width: 48, height: 48, borderRadius: 16, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(var(--ac-rgb),0.17)', color: 'var(--ac-claro)' }}><Icono n="lugar" size={24} /></span>
        <span style={{ flex: 1, minWidth: 0 }}>
          <span style={{ display: 'block', fontWeight: 700, fontSize: 16, lineHeight: 1.25 }}>{n ? '¿Vas a algún gimnasio más?' : '¿Vas a otro gimnasio?'}</span>
          <span style={{ display: 'block', color: T.muted, fontSize: 14, lineHeight: 1.4, marginTop: 2 }}>Añádelo con su propia rutina y sus pesos.</span>
        </span>
        <Icono n="chevron" size={20} style={{ color: T.muted, flexShrink: 0 }} />
      </button>
      {abierto && <GimnasiosModal crear onClose={() => setAbierto(false)} />}
    </>
  );
}

// Traer un día de otro gimnasio (con ejercicios nuevos: sus pesos van aparte)
export function CopiarDeOtro({ gym }) {
  const { state, copiarDiaAqui } = useGym();
  const [abierto, setAbierto] = useState(false);
  const otros = porGimnasio(state).filter((g) => g.id && g.id !== gym && g.dias.length);
  if (!otros.length) return null;
  return (
    <>
      <button type="button" onClick={() => setAbierto(true)} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 10 }}><Icono n="copiar" size={19} />Copiar un día de {otros.length === 1 ? otros[0].nombre : 'otro gimnasio'}</button>
      {abierto && (
        <Modal title="¿Qué día copio?" onClose={() => setAbierto(false)}>
          <p className="font-body" style={{ color: T.muted, fontSize: 15, lineHeight: 1.5, margin: '0 0 14px' }}>Se copia en {nombreGim(state, gym)} con los mismos pesos, para que cambies los que allí sean distintos. El original no se toca.</p>
          {otros.map((g) => <div key={g.id} style={{ marginBottom: 14 }}>{otros.length > 1 && <NombreGim gym={g.id} style={{ color: T.muted, marginBottom: 8 }} />}<ListaEntrenos gym={g.id} onElegir={(id) => { copiarDiaAqui(id, gym); setAbierto(false); }} /></div>)}
        </Modal>
      )}
    </>
  );
}
