import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Anillo, Banner, Modal, useGym } from './ui.jsx';
import { EjMini } from './EjMini.jsx';
import { Icono } from './Icono.jsx';
import { CATS, DISCOS_KG, SET_TYPES, catInfo } from '../data/catalog.js';
import { IMG_PORTADAS, portadaDe } from '../data/imagenes.js';
import { T } from '../data/theme.js';
import { Native } from '../native/index.js';
import { fmt, fmtMS, formatDecimal, parseDecimal, ymd } from '../utils/format.js';
import { nombreDe } from '../utils/nombres.js';
import { autoDe } from '../utils/auto.js';
import { calcDiscos, ensureStruct, serieUno, setsVolume } from '../utils/training.js';
import { DESCANSO_SERIES_DEFECTO, descansoTrasSerie, textoDescanso } from '../utils/descanso.js';
import { estadoRegistroHoy, historialEjercicio, pesoAzul, serieAzul, tieneReps } from '../utils/entreno.js';
import { pasosUnilateral } from '../utils/lados.js';
import { pasoDe } from '../utils/progresion.js';
import { BarraDibujo, usaDiscos } from '../tabs/Discos.jsx';
import { bloquesDelDia } from '../tabs/RutinaTab.jsx';
import { fotoDeEjercicio } from './EjMini.jsx';
import { Foto } from './Foto.jsx';
import { SugerenciaProgresion } from './HistorialEjercicio.jsx';

/* =========================================================================
   MODO ENTRENO EN VIVO
   Pantalla simplificada: el ejercicio y la serie actuales en grande, botones grandes de peso y repeticiones.
   Al marcar la serie arranca el descanso. Al terminar las series de un ejercicio se guarda su registro de hoy.
   Los cambios de peso y repeticiones son los mismos que harías en la tarjeta del ejercicio.
   ========================================================================= */

const mayus = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const sumar = (v, d, min) => {
  const n = Math.round(((typeof v === 'number' ? v : 0) + d) * 100) / 100;
  return Math.max(min === undefined ? 0 : min, n);
};

const TOPE = { width: 62, height: 62, borderRadius: 20, border: 0, background: 'var(--caja3)', color: '#F4F8F6', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 };

const FINO = { minWidth: 50, height: 38, border: 0, background: 'none', color: 'var(--ac)', fontWeight: 700, fontSize: 14, fontFamily: 'inherit', cursor: 'pointer', padding: 0 };

// Un dato en grande con − y + a los lados. El primer paso va en los botones grandes; el segundo, si lo hay, junto a la unidad.
function Grande({ etiqueta, valor, pasos, onChange, testid, azul = false }) {
  const [txt, setTxt] = useState(null); // mientras escribes a mano
  const [p, fino] = pasos;
  const mover = (d) => { onChange(sumar(valor, d)); Native.vibrate(12); };
  return (
    <div style={{ background: 'var(--caja2)', borderRadius: 24, padding: 8, marginBottom: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <button type="button" onClick={() => mover(-p)} aria-label={'Restar ' + fmt(p, 2)} style={TOPE}><Icono n="restar" size={25} grosor={2.4} /></button>
        <div style={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
          <input data-testid={testid} aria-label={etiqueta} inputMode="decimal" value={txt !== null ? txt : formatDecimal(valor)} placeholder="–"
            onFocus={(e) => { setTxt(formatDecimal(valor)); e.target.select(); }}
            onChange={(e) => { setTxt(e.target.value); const v = parseDecimal(e.target.value); if (v !== undefined) onChange(v); }}
            onBlur={() => setTxt(null)}
            className="font-display num" style={{ width: '100%', minWidth: 0, textAlign: 'center', fontSize: 44, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.05, color: azul ? '#8FF3E4' : '#FFFFFF', background: 'transparent', border: 0, padding: 0 }} />
          <div className="font-body num" style={{ color: T.muted, fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 2 }}>
            {fino && <button type="button" onClick={() => mover(-fino)} aria-label={'Restar ' + fmt(fino, 2)} style={FINO}>−{fmt(fino, 2)}</button>}
            <span>{etiqueta}</span>
            {fino && <button type="button" onClick={() => mover(fino)} aria-label={'Sumar ' + fmt(fino, 2)} style={FINO}>+{fmt(fino, 2)}</button>}
          </div>
        </div>
        <button type="button" onClick={() => mover(p)} aria-label={'Sumar ' + fmt(p, 2)} style={TOPE}><Icono n="sumar" size={25} grosor={2.4} /></button>
      </div>
    </div>
  );
}

const textoSerie = (x) => (!x ? '' : x.tipo === 'rp' ? fmt(x.weight, 2) + ' kg, ' + (x.tandas || []).map((t) => (t === null ? '–' : t)).join('/') : x.tipo === 'drop' ? (x.drops || []).map((d) => (d.reps === null ? '–' : d.reps) + '×' + (d.weight === null ? '–' : fmt(d.weight, 2))).join(', ') + ' kg'
  : (x.weight === null || x.weight === undefined ? 'sin peso' : fmt(x.weight, 2) + ' kg') + (x.reps ? ' × ' + x.reps : ''));

/* El descanso, en un anillo que se vacía. Debajo, lo que toca después */
function Descansando({ timer, resta, dura, luego, addTimer, stopTimer }) {
  return (
    <div className="card" data-testid="vivo-descanso" style={{ marginBottom: 12, padding: 14, display: 'flex', alignItems: 'center', gap: 16, background: 'rgba(var(--ac-rgb),0.17)' }}>
      <Anillo pct={timer.total ? (resta / (timer.total * 1000)) * 100 : 0} size={124} grosor={11} fondo="rgba(255,255,255,0.12)">
        <span className="font-display num" style={{ color: '#FFFFFF', fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1 }}>{fmtMS(resta)}</span>
        <span className="font-body" style={{ color: T.muted, fontSize: 13, marginTop: 4 }}>descanso</span>
      </Anillo>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.4, marginBottom: 10 }}>{luego ? <>Luego: <b style={{ color: T.text }}>{luego}</b></> : 'Descanso de ' + textoDescanso(dura)}</div>
        <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
          <button onClick={() => addTimer(-15)} className="font-body btn btn-ghost num" style={{ flex: 1, padding: '7px 4px', fontSize: 13.5 }}>−15 s</button>
          <button onClick={() => addTimer(15)} className="font-body btn btn-ghost num" style={{ flex: 1, padding: '7px 4px', fontSize: 13.5 }}>+15 s</button>
        </div>
        <button onClick={stopTimer} className="font-body btn btn-ghost" style={{ width: '100%', padding: '7px 4px', fontSize: 13.5 }}>Saltar descanso</button>
      </div>
    </div>
  );
}

/* Los discos de este peso, con tu barra y los discos que tienes (los de Más → Discos) */
function DiscosDe({ kg }) {
  const { state } = useGym();
  const p = state.preferencias || {};
  const barra = typeof p.barra === 'number' ? p.barra : 20;
  const x = calcDiscos(barra, kg, DISCOS_KG.filter((d) => !(Array.isArray(p.discosSin) ? p.discosSin : []).includes(d)));
  if (!x) return null;
  return (
    <div data-testid="vivo-discos" style={{ background: 'var(--caja2)', borderRadius: 18, padding: '10px 12px 12px', marginBottom: 10 }}>
      {x.menor ? <div style={{ color: T.muted, fontSize: 14 }}>Ese peso es menor que la barra ({barra} kg). Cámbiala en Más, Discos.</div> : (
        <>
          <BarraDibujo usados={x.usados} conBarra={barra > 0} alto={92} />
          <div className="font-body num" style={{ color: T.text, fontSize: 14, fontWeight: 650, textAlign: 'center' }}>{x.usados.length ? 'En cada lado: ' + x.usados.map((u) => (u[1] > 1 ? u[1] + ' × ' : '') + fmt(u[0], 2)).join(' + ') + ' kg' : 'Solo la barra'}{x.resto > 0 ? ' (faltan ' + fmt(x.resto * 2, 2) + ' kg)' : ''}</div>
        </>
      )}
    </div>
  );
}

export function EntrenoVivoModal({ dayId, onClose }) {
  const { state, fotos, updateExercise, saveEntry, confirmarSerie, actualizarPeso, terminarEntreno, marcarEntrenoHecho, startTimer, addTimer, stopTimer, timer, nowMs, showToast } = useGym();
  const day = (state.days || []).find((d) => d.id === dayId);
  const hoyK = ymd(new Date());
  // Ejercicios del día en orden (de cada pareja de alternos, el que toca esta semana)
  const lista = useMemo(() => (day ? bloquesDelDia(day, state.exercises).map((b) => (b.par ? b.par.activo : b.id)).filter((id) => state.exercises[id]) : []), [day, state.exercises]);
  const [idx, setIdx] = useState(0);
  const [serie, setSerie] = useState(0);
  const [hechas, setHechas] = useState({}); // { exId: [true, false…] }
  const [guardados, setGuardados] = useState({}); // ejercicios ya guardados en esta sesión
  const prefs = state.preferencias || {};
  const descanso = prefs.descanso || DESCANSO_SERIES_DEFECTO;
  const [ladoHecho, setLadoHecho] = useState({}); // { 'exId:serie': true } cuando ya está hecho el primer lado
  const [descansoAct, setDescansoAct] = useState(descanso); // lo que dura el descanso que está corriendo
  const arrancar = (seg) => { setDescansoAct(seg); startTimer(seg); };

  const [confirmarFin, setConfirmarFin] = useState(false); // "Terminar entreno" pide un segundo toque
  const [discos, setDiscos] = useState(false);
  const [desde] = useState(() => Date.now());
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => { const t = setInterval(() => setAhora(Date.now()), 20000); return () => clearInterval(t); }, []);
  const minutos = Math.max(0, Math.round((ahora - desde) / 60000));
  const recordsAntes = useRef(null); // récords que ya tenía cada ejercicio al empezar, para contar los de hoy
  if (!recordsAntes.current) recordsAntes.current = Object.fromEntries(lista.map((id) => [id, historialEjercicio(state.exercises[id]).records]));
  // Cuando están guardados todos los ejercicios, el día cuenta como hecho
  const todoGuardado = lista.length > 0 && lista.every((id) => guardados[id]);
  useEffect(() => { if (todoGuardado) marcarEntrenoHecho(dayId); }, [todoGuardado]);

  // Pantalla encendida mientras dura el entreno (al salir se vuelve a tu preferencia)
  useEffect(() => {
    Native.keepAwake(true);
    return () => { Native.keepAwake(!!(state.preferencias && state.preferencias.pantallaEncendida)); };
  }, []);

  if (!day || !lista.length) {
    return (
      <Modal title="Entreno" onClose={onClose}>
        <div className="font-body" style={{ color: T.muted, textAlign: 'center', padding: 20 }}>Este día no tiene ejercicios.</div>
      </Modal>
    );
  }

  const terminado = Object.keys(guardados).length >= lista.length;
  const exId = lista[Math.min(idx, lista.length - 1)];
  const ex = state.exercises[exId];
  const sets = ex.currentSets || [];
  const nSerie = Math.min(serie, sets.length - 1);
  const s = sets[nSerie];
  const color = catInfo(CATS, ex.cat).color;
  const pasoP = pasoDe(ex);
  const pasosPeso = pasoP === 2.5 ? [2.5, 1.25] : [pasoP];
  const { src: imagen, propia } = fotoDeEjercicio(exId, ex, fotos);
  const tipo = SET_TYPES[s.tipo] || SET_TYPES.top;
  const marcadas = hechas[exId] || [];
  const ultimo = (ex.history || []).filter((h) => !h.seed).slice(-1)[0];
  const antes = ultimo && ultimo.sets && ultimo.sets[nSerie] ? ultimo.sets[nSerie] : null;

  const patchSet = (patch) => {
    const nuevos = sets.map((x, i) => (i === nSerie ? ensureStruct({ ...x, ...patch }) : x));
    updateExercise(exId, { currentSets: nuevos }, 'vivo:' + exId + ':' + nSerie + ':' + Object.keys(patch).join());
  };

  const irA = (i) => { setIdx(Math.max(0, Math.min(lista.length - 1, i))); setSerie(0); };

  const claveSerie = exId + ':' + nSerie;
  const unilateral = ex.lado === 'unilateral';
  const primerLadoPendiente = unilateral && !ladoHecho[claveSerie];
  const pasos = unilateral ? pasosUnilateral(ex) : null;
  const ladoAhora = pasos ? pasos[primerLadoPendiente ? 0 : 1] : null;
  const tras = descansoTrasSerie({ tipo: s.tipo, unilateral: false }, prefs);

  const marcarSerie = () => {
    // Sin repeticiones la serie no cuenta como hecha (igual que en la tarjeta: no se pone en azul)
    if (!tieneReps(s)) { showToast('Escribe las repeticiones de esta serie antes de marcarla', 'warn'); return; }
    confirmarSerie(exId, nSerie); // la serie queda en azul: repeticiones confirmadas hoy
    if (primerLadoPendiente) {
      // Unilateral: primero un lado, descanso entre lados, y luego el otro lado en la misma serie
      setLadoHecho({ ...ladoHecho, [claveSerie]: true });
      arrancar(descansoTrasSerie({ tipo: s.tipo, unilateral: true, ladoPendiente: true }, prefs, ex.descansoLados));
      return;
    }
    if (ladoHecho[claveSerie]) { const sin = { ...ladoHecho }; delete sin[claveSerie]; setLadoHecho(sin); }
    const m = sets.map((_, i) => !!marcadas[i]);
    m[nSerie] = true;
    setHechas({ ...hechas, [exId]: m });
    const quedan = m.findIndex((x) => !x);
    if (quedan === -1) {
      // Todas las series hechas: se guarda el registro de hoy de este ejercicio (como el botón de la tarjeta)
      // Si faltan repeticiones, no se guarda ni se avanza: el aviso dice qué series faltan
      const yaOk = guardados[exId] || estadoRegistroHoy(ex, hoyK).yaGuardado || saveEntry(exId);
      if (!yaOk) return;
      const nuevos = { ...guardados, [exId]: true };
      setGuardados(nuevos);
      let sig = lista.findIndex((id, i) => i > idx && !nuevos[id]);
      if (sig === -1) sig = lista.findIndex((id) => !nuevos[id]);
      if (sig === -1) { if (timer) stopTimer(); return; } // entreno terminado
      arrancar(tras);
      setIdx(sig); setSerie(0);
    } else {
      arrancar(tras);
      setSerie(quedan);
    }
  };

  const guardarYa = () => {
    if (guardados[exId]) { showToast('Este ejercicio ya está guardado hoy'); return; }
    if (saveEntry(exId)) setGuardados({ ...guardados, [exId]: true });
  };

  const resta = timer ? Math.max(0, timer.end - nowMs) : 0;

  if (terminado) {
    const vol = lista.reduce((a, id) => a + setsVolume(state.exercises[id].currentSets), 0);
    const nuevos = lista.filter((id) => historialEjercicio(state.exercises[id]).records > (recordsAntes.current[id] || 0));
    const datos = [[lista.length, lista.length === 1 ? 'ejercicio' : 'ejercicios'], [fmt(vol, 0), 'kg movidos'], ...(minutos ? [[minutos, minutos === 1 ? 'minuto' : 'minutos']] : [])];
    return (
      <Modal title="Entreno terminado" onClose={onClose}>
        <Banner src={IMG_PORTADAS.hecho || portadaDe(lista.map((id) => state.exercises[id].cat))} alto={230}>
          <div className="font-body" style={{ color: '#5EE6A5', fontWeight: 700, fontSize: 15, display: 'flex', alignItems: 'center', gap: 7 }}><Icono n="check" size={19} grosor={2.6} />Hecho y guardado</div>
          <div className="font-display" style={{ color: '#FFFFFF', fontSize: 30, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.08, marginTop: 4 }}>{day.label}</div>
        </Banner>
        <div className="card num" style={{ display: 'grid', gridTemplateColumns: 'repeat(' + datos.length + ', 1fr)', gap: 8, marginBottom: 12 }}>
          {datos.map(([n, t]) => <div key={t}><div className="font-display" style={{ color: T.text, fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1 }}>{n}</div><div className="font-body" style={{ color: T.muted, fontSize: 13.5 }}>{t}</div></div>)}
        </div>
        {nuevos.length > 0 && (
          <div className="card" data-testid="vivo-records" style={{ marginBottom: 12 }}>
            <div className="font-body" style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#F5B54A', fontWeight: 750, fontSize: 17, marginBottom: 4 }}><Icono n="trofeo" size={21} />{nuevos.length === 1 ? 'Un récord nuevo' : nuevos.length + ' récords nuevos'}</div>
            {nuevos.map((id) => <div key={id} className="font-body num" style={{ display: 'flex', alignItems: 'center', gap: 12, paddingTop: 10, color: T.text, fontWeight: 600, fontSize: 15 }}><EjMini id={id} size={44} /><span style={{ flex: 1 }}>{nombreDe(state, id)}</span><span style={{ color: T.muted }}>{textoSerie(serieUno(state.exercises[id].currentSets))}</span></div>)}
          </div>
        )}
        <div className="font-body" style={{ color: T.muted, fontSize: 14, textAlign: 'center', margin: '4px 0 14px' }}>Ya cuenta para tu racha y sale en el calendario de Progreso.</div>
        <button onClick={onClose} className="font-body btn btn-primary" style={{ width: '100%', minHeight: 54, fontSize: 16 }}>Listo</button>
      </Modal>
    );
  }

  // Lo que viene después de esta serie: otra del mismo ejercicio o el siguiente ejercicio
  const sigSerie = sets.findIndex((_, i) => i !== nSerie && !marcadas[i]);
  const sigId = lista.find((id, i) => i > idx && !guardados[id]) || lista.find((id) => id !== exId && !guardados[id]) || null;
  const ahoraTxt = ladoAhora && !primerLadoPendiente ? ladoAhora.texto : 'serie ' + (nSerie + 1) + ' de ' + nombreDe(state, exId) + (s.tipo === 'drop' || s.tipo === 'rp' ? '' : ', ' + textoSerie(s));
  const deDiscos = usaDiscos(ex.name);

  return (
    <Modal title={day.label} onClose={onClose}>
      {/* progreso del día */}
      <div style={{ display: 'flex', gap: 4, marginBottom: 8 }}>
        {lista.map((id, i) => (
          <button key={id} type="button" onClick={() => irA(i)} aria-label={'Ir a ' + nombreDe(state, id)} style={{ flex: 1, height: 40, padding: '17px 0', margin: '-9px 0', border: 0, background: 'none', cursor: 'pointer' }}><span style={{ display: 'block', height: 6, borderRadius: 4, background: guardados[id] ? '#5EE6A5' : i === idx ? 'var(--ac)' : 'rgba(255,255,255,0.18)' }} /></button>
        ))}
      </div>
      <div className="font-body num" style={{ display: 'flex', justifyContent: 'space-between', color: T.muted, fontSize: 13.5, marginBottom: 10 }}><span>Ejercicio {idx + 1} de {lista.length}</span><span>{minutos ? minutos + ' min entrenando' : 'Acabas de empezar'}</span></div>

      {timer && <Descansando timer={timer} resta={resta} dura={descansoAct} luego={ahoraTxt} addTimer={addTimer} stopTimer={stopTimer} />}

      <div className="card" style={{ padding: 0 }}>
        {timer ? ( // descansando: la foto se hace pequeña para que quepa todo
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px 2px' }}>
            <EjMini id={exId} size={54} />
            <div style={{ minWidth: 0 }}>
              <div className="font-body" style={{ color, fontWeight: 700, fontSize: 14 }}>{catInfo(CATS, ex.cat).label}</div>
              <div className="font-display" data-testid="vivo-ejercicio" style={{ color: '#FFFFFF', fontSize: 21, fontWeight: 800, letterSpacing: '-0.025em', lineHeight: 1.15 }}>{nombreDe(state, exId)}</div>
            </div>
          </div>
        ) : (
        <div style={{ position: 'relative', background: '#0F1C1A', borderRadius: '22px 22px 0 0', overflow: 'hidden' }}>
          {imagen ? <Foto src={imagen} titulo={ex.name} brillo={propia ? undefined : 1.3} style={{ width: '100%', height: 'clamp(120px, 23vh, 216px)', display: 'block', objectPosition: 'center 30%' }} /> : <div style={{ height: 96 }} />}
          <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(180deg, rgba(20,34,32,0) 35%, rgba(20,34,32,0.94))', pointerEvents: 'none' }} />
          <div style={{ position: 'absolute', left: 16, right: 16, bottom: 10, pointerEvents: 'none' }}>
            <div className="font-body" style={{ color, fontWeight: 700, fontSize: 14 }}>{catInfo(CATS, ex.cat).label}</div>
            <div className="font-display" data-testid="vivo-ejercicio" style={{ color: '#FFFFFF', fontSize: 27, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.1, marginTop: 1 }}>{nombreDe(state, exId)}</div>
          </div>
        </div>
        )}
        <div style={{ padding: '10px 16px 16px' }}>
        <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
          {sets.map((x, i) => (
            <button key={i} onClick={() => setSerie(i)} aria-label={'Serie ' + (i + 1) + (marcadas[i] ? ', hecha' : '')} className="font-body num" style={{
              minWidth: 46, height: 40, borderRadius: 13, cursor: 'pointer', fontWeight: 750, fontSize: 15, border: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: i === nSerie ? '0 0 0 2px var(--ac)' : 'none', background: marcadas[i] ? '#5EE6A5' : i === nSerie ? 'rgba(var(--ac-rgb),0.2)' : 'var(--caja2)', color: marcadas[i] ? '#06201B' : '#FFFFFF',
            }}>{marcadas[i] ? <Icono n="check" size={19} grosor={2.8} /> : i + 1}</button>
          ))}
        </div>
        {pasos && (
          <div style={{ marginTop: 10 }}>
            <div className="font-body" style={{ color: T.muted, fontSize: 13, fontWeight: 700 }}>Ahora: <span data-testid="vivo-lado" style={{ color: T.cyan, fontWeight: 700, fontSize: 14 }}>{ladoAhora.texto}</span></div>
            <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
              {pasos.map((p, k) => {
                const hecho = k === 0 && !primerLadoPendiente;
                const activo = k === (primerLadoPendiente ? 0 : 1);
                return (
                  <span key={k} className="font-body" style={{ padding: '6px 10px', borderRadius: 10, fontSize: 13.5, fontWeight: 700,
                    color: activo ? '#06201B' : hecho ? '#ECFCCB' : T.dim,
                    background: activo ? T.cyan : hecho ? 'rgba(94,230,165,0.25)' : 'transparent',
                    border: '1.5px solid ' + (activo ? T.cyan : hecho ? '#5EE6A5' : 'var(--line2)') }}>
                    {hecho ? '✓ ' : ''}{p.texto}
                  </span>
                );
              })}
            </div>
          </div>
        )}
        <div className="font-body num" style={{ margin: '14px 0 10px', display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: '2px 10px' }}>
          <span style={{ color: T.text, fontWeight: 750, fontSize: 17 }}>Serie {nSerie + 1} de {sets.length} <span style={{ color: tipo.soft, fontSize: 14.5 }}>{tipo.label}</span></span>
          {antes && <span style={{ color: T.muted, fontSize: 14 }}>La última vez: {textoSerie(antes)}</span>}
        </div>

        {s.tipo === 'drop' ? (
          (s.drops || []).map((d, j) => (
            <div key={j} style={{ borderTop: j ? '1px solid var(--line)' : 'none', paddingTop: j ? 10 : 0 }}>
              <div className="font-body" style={{ color: T.muted, fontSize: 14, fontWeight: 700, marginBottom: 6 }}>{j ? 'Descenso ' + j : 'Serie base'}</div>
              <Grande etiqueta="kg" valor={d.weight} pasos={pasosPeso} onChange={(v) => { patchSet({ drops: s.drops.map((x, k) => (k === j ? { ...x, weight: v } : x)) }); confirmarSerie(exId, nSerie); }} />
              <Grande etiqueta="repeticiones" valor={d.reps} pasos={[1]} azul={serieAzul(ex, nSerie, hoyK)} onChange={(v) => patchSet({ drops: s.drops.map((x, k) => (k === j ? { ...x, reps: Math.round(v) } : x)) })} />
            </div>
          ))
        ) : (
          <>
            <Grande testid="vivo-peso" etiqueta="kg" valor={s.weight} pasos={pasosPeso} azul={pesoAzul(ex, nSerie, hoyK)} onChange={(v) => actualizarPeso(exId, nSerie, v)} />
            {s.tipo === 'rp'
              ? (s.tandas || []).map((r, j) => <Grande key={j} azul={serieAzul(ex, nSerie, hoyK)} etiqueta={'repeticiones de la tanda ' + (j + 1)} valor={r} pasos={[1]} onChange={(v) => patchSet({ tandas: s.tandas.map((x, k) => (k === j ? Math.round(v) : x)) })} />)
              : <Grande testid="vivo-reps" azul={serieAzul(ex, nSerie, hoyK)} etiqueta="repeticiones" valor={s.reps} pasos={[1]} onChange={(v) => patchSet({ reps: Math.round(v) })} />}
          </>
        )}

        {deDiscos && s.tipo !== 'drop' && typeof s.weight === 'number' && s.weight > 0 && (
          <>
            {discos && <DiscosDe kg={s.weight} />}
            <button type="button" onClick={() => setDiscos(!discos)} aria-expanded={discos} className="font-body" style={{ width: '100%', border: 0, background: 'none', color: T.muted, fontWeight: 650, fontSize: 14, padding: '4px 0 12px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}><Icono n="discos" size={18} />{discos ? 'Ocultar los discos' : 'Qué discos pongo'}</button>
          </>
        )}

        {/* siempre a mano: se queda abajo aunque la pantalla sea pequeña */}
        <button onClick={marcarSerie} data-testid="vivo-hecha" className="font-body btn btn-primary" style={{ width: '100%', minHeight: 62, fontSize: 17.5, borderRadius: 20, position: 'sticky', bottom: -18, zIndex: 2, boxShadow: '0 0 0 8px var(--caja)' }}>
          <Icono n="check" size={23} grosor={2.8} />
          {primerLadoPendiente ? mayus(pasos[0].texto) + ' hecho'
            : marcadas.filter(Boolean).length + (marcadas[nSerie] ? 0 : 1) >= sets.length && !guardados[exId] ? 'Última serie hecha' : 'Serie hecha'}
        </button>
        <div className="font-body" style={{ color: T.muted, fontSize: 13.5, textAlign: 'center', marginTop: 8, lineHeight: 1.4 }}>
          {primerLadoPendiente
            ? 'Descansas ' + textoDescanso(descansoTrasSerie({ tipo: s.tipo, unilateral: true, ladoPendiente: true }, prefs, ex.descansoLados)) + ' y luego ' + pasos[1].texto
            : 'Descansas ' + textoDescanso(tras) + (sigSerie === -1 ? (sigId ? ' y pasas al siguiente' : ' y terminas') : '')}
        </div>
        {ex.comentario && <div className="font-body" data-testid="vivo-nota" style={{ display: 'flex', gap: 10, background: 'var(--caja2)', borderRadius: 16, padding: '12px 14px', marginTop: 14, color: T.text, fontSize: 14.5, lineHeight: 1.45, whiteSpace: 'pre-wrap' }}><Icono n="nota" size={19} style={{ color: 'var(--ac)', flexShrink: 0, marginTop: 1 }} /><span>{ex.comentario}</span></div>}
        <SugerenciaProgresion id={exId} />
        </div>
      </div>

      {sigId && (
        <button type="button" data-testid="vivo-siguiente" onClick={() => irA(lista.indexOf(sigId))} className="tocable card font-body" style={{ display: 'flex', alignItems: 'center', gap: 12, padding: 12, marginTop: 12 }}>
          <EjMini id={sigId} size={56} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: 'block', color: T.muted, fontSize: 13.5 }}>Después</span>
            <span style={{ display: 'block', color: T.text, fontWeight: 700, fontSize: 16, lineHeight: 1.25 }}>{nombreDe(state, sigId)}</span>
            <span className="num" style={{ display: 'block', color: T.muted, fontSize: 13.5, marginTop: 1 }}>{state.exercises[sigId].currentSets.length} series, {textoSerie(serieUno(state.exercises[sigId].currentSets))}</span>
          </span>
          <Icono n="chevron" size={19} style={{ color: T.muted }} />
        </button>
      )}

      <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
        <button disabled={idx === 0} onClick={() => irA(idx - 1)} className="font-body btn btn-ghost" style={{ flex: 1, minWidth: 0, fontSize: 14, padding: '10px 6px' }}>Anterior</button>
        <button onClick={guardarYa} disabled={!!guardados[exId]} className="font-body btn btn-ghost" style={{ flex: 1, minWidth: 0, fontSize: 14, padding: '10px 6px' }}>{guardados[exId] ? 'Guardado ✓' : 'Guardar'}</button>
        <button disabled={idx >= lista.length - 1} onClick={() => irA(idx + 1)} className="font-body btn btn-ghost" style={{ flex: 1, minWidth: 0, fontSize: 14, padding: '10px 6px' }}>Siguiente</button>
      </div>
      <button data-testid="vivo-terminar" className="font-body btn" onClick={() => {
        if (!confirmarFin) { setConfirmarFin(true); return; }
        // Solo se dan por guardados los ejercicios con todas sus series en azul (o ya guardados hoy)
        const listos = autoDe(state).activo ? lista : lista.filter((id) => { const e = estadoRegistroHoy(state.exercises[id], hoyK); return e.listo || e.yaGuardado; });
        terminarEntreno(dayId, lista);
        if (timer) stopTimer();
        setGuardados(Object.fromEntries(listos.map((id) => [id, true])));
      }} style={{ width: '100%', marginTop: 8, minHeight: 50, background: confirmarFin ? '#5EE6A5' : 'rgba(94,230,165,0.14)', color: confirmarFin ? '#06201B' : '#5EE6A5' }}>
        {confirmarFin ? 'Toca otra vez para terminar' : 'Terminar entreno'}
      </button>
      <div className="font-body" style={{ color: T.dim, fontSize: 13, textAlign: 'center', marginTop: 10, lineHeight: 1.5 }}>
        La pantalla se mantiene encendida mientras estás aquí. El descanso avisa aunque bloquees el móvil (en la app de Android).
      </div>
    </Modal>
  );
}
