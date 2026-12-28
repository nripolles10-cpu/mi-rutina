import React, { useEffect, useMemo, useState } from 'react';
import { Anillo, Card, Modal, NumField, useGym } from '../components/ui.jsx';
import { EjMini } from '../components/EjMini.jsx';
import { SemanaTira } from '../components/SemanaTira.jsx';
import { Icono } from '../components/Icono.jsx';
import { EntrenosApuntados, PesosSubidos, ProponerSemana, TocaSubir, mayus } from '../components/AutoEntreno.jsx';
import { EntrenoVivoModal } from '../components/EntrenoVivo.jsx';
import { ListaEntrenos, NombreGim, SelectorGim } from '../components/Gimnasios.jsx';
import { AvisoCopiaWeb } from '../components/AvisoCopia.jsx';
import { AvisoDescarga } from './RutinaTab.jsx';
import { sumarAgua } from './ComidaTab.jsx';
import { FotoReceta } from '../components/Herramientas.jsx';
import { BG_IMAGE, T } from '../data/theme.js';
import { IMG_PORTADAS, objeto, portadaDe } from '../data/imagenes.js';
import { MOMENTOS } from '../data/catalog.js';
import { Native } from '../native/index.js';
import { autoDe, diaDeLaFecha, idsDelDia, registroDe, tocadoHoy } from '../utils/auto.js';
import { alternarHoy, DIAS_LARGOS, hechoHoy, modoDe, previstosDe, semanaDe, tocaHoy } from '../utils/cardio.js';
import { recTotals } from '../utils/comida.js';
import { compraPorPasillos } from '../utils/compra.js';
import { rachaSemanas, sesionesDe } from '../utils/entreno.js';
import { addDays, fmt, fmtDateLong, fromYmd, uid, ymd } from '../utils/format.js';
import { diaPropuesto, diasDe, gimnasioDe, hayGimnasios, nombreGim } from '../utils/gimnasios.js';
import { effNutri, entryTotals } from '../utils/health.js';
import { alternarTodos, diasSinPesarse, resumenSup } from '../utils/panel.js';
import { pesoActualDe } from '../utils/peso.js';
import { effectiveCount } from '../utils/training.js';

/* =========================================================================
   HOY: lo que toca hoy en una sola pantalla. Entreno, pesos que suben, comidas del plan, agua, cardio y compra.
   ========================================================================= */

const nombreDia = (f) => DIAS_LARGOS[(f.getDay() + 6) % 7];
function saludo(h) { return h < 6 ? 'Buenas noches' : h < 14 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches'; }

export function Portada({ botones, dia }) {
  const { state } = useGym();
  const ahora = new Date();
  const nombre = String(state.formulario.nombre || '').trim().split(' ')[0];
  const hoyK = ymd(new Date());
  const hecho = !!(state.entrenosHechos || {})[hoyK] && (state.entrenosAuto || {})[hoyK] !== 'tocado';
  const img = IMG_PORTADAS.hoy || (hecho && IMG_PORTADAS.hecho) || portadaDe(dia ? idsDelDia(dia, state.exercises).map((id) => state.exercises[id].cat) : null) || BG_IMAGE;
  return (
    <div style={{ position: 'relative', margin: '0 -16px 14px', padding: 'calc(16px + var(--safe-top)) 16px 34px', minHeight: 176, boxSizing: 'border-box', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderRadius: '0 0 30px 30px', overflow: 'hidden',
      backgroundImage: 'linear-gradient(180deg, rgba(7,14,13,0.35), rgba(7,14,13,0.15) 40%, rgba(11,22,21,0.92)), linear-gradient(120deg, rgba(var(--ac-rgb),0.38), transparent 70%), url(' + img + ')', backgroundSize: 'cover', backgroundPosition: 'center' }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>{botones}</div>
      <div>
        <div style={{ color: '#E3EEEA', fontWeight: 600, fontSize: 15 }}>{mayus(fmtDateLong(ahora.toISOString()))}</div>
        <div style={{ color: '#FFFFFF', fontSize: 32, fontWeight: 780, letterSpacing: '-0.025em', lineHeight: 1.08, marginTop: 2 }}>{saludo(ahora.getHours())}{nombre ? ', ' + nombre : ''}</div>
      </div>
    </div>
  );
}

const heroBtn = { border: 0, borderRadius: 15, minHeight: 50, padding: '0 16px', fontWeight: 700, fontSize: 15.5, cursor: 'pointer' };

const enlace = { background: 'none', border: 0, color: '#06201B', fontWeight: 700, fontSize: 14, textDecoration: 'underline', textUnderlineOffset: 3, cursor: 'pointer', padding: '8px 0', minHeight: 44, whiteSpace: 'nowrap' };

// Con dos o más gimnasios: en cuál estás hoy. Siempre a la vista: con un entreno a medias pregunta antes de cambiar,
// y si ya está hecho (onOtro) eliges qué hiciste en el otro
function DondeHoy({ sobreColor, hecho, onOtro }) {
  const { state, entrenarEn } = useGym();
  const hoyK = ymd(new Date());
  if (!hayGimnasios(state)) return null;
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ fontWeight: 650, fontSize: 14.5, marginBottom: 7, color: sobreColor ? undefined : T.muted }}>{hecho ? 'Hoy has entrenado en' : '¿Dónde entrenas hoy?'}</div>
      <SelectorGim sobreColor={sobreColor} valor={gimnasioDe(state, hoyK)} onChange={hecho ? onOtro : entrenarEn} testid="hoy-gimnasios" style={sobreColor ? undefined : { background: 'var(--caja2)' }} />
    </div>
  );
}

function Hero({ onVivo, onElegir }) {
  const { state, setActiveDay, setActiveTab, setDentroDia, setGimVista, commit, noHeIdo, heEntrenado } = useGym();
  const hoyK = ymd(new Date());
  const a = autoDe(state);
  const hechoId = (state.entrenosHechos || {})[hoyK];
  const marca = (state.entrenosAuto || {})[hoyK];
  const noFui = !!(state.entrenosNo || {})[hoyK];
  const toca = diaDeLaFecha(state, hoyK);
  // Si en el gimnasio elegido hoy no hay nada puesto, se propone el siguiente de allí
  const propuesto = hechoId || toca ? null : diaPropuesto(state, hoyK);
  const day = (hechoId && state.days.find((d) => d.id === hechoId)) || toca || propuesto;
  const aEntreno = (dentro, montando) => { commit((p) => ({ ...p, meta: { ...p.meta, entrenoSec: 'rutina', ...(montando ? { editMode: true } : {}) } })); setDentroDia(dentro); setActiveTab('rutina'); };
  const abrir = (d, montando) => { setActiveDay(d.id); aEntreno(true, montando); };
  const caja = { borderRadius: 26, padding: '20px 18px 18px', marginBottom: 12, background: 'var(--ac)', color: '#06201B' };

  if (!day) {
    let prox = null;
    for (let i = 1; i <= 7 && !prox; i++) { const k = ymd(addDays(new Date(), i)); const d = diaDeLaFecha(state, k); if (d) prox = { d, i, k }; }
    const gims = hayGimnasios(state), gym = gimnasioDe(state, hoyK);
    if (!gims && !state.days.some((d) => d.semana)) return null; // lo cubre "¿Es esta tu semana?"
    const suyos = diasDe(state, gym);
    const montar = () => { setGimVista(gym); aEntreno(false, true); };
    return (
      <div className="card" data-testid="hero-descanso" style={{ marginBottom: 12, borderRadius: 26, padding: 18 }}>
        <DondeHoy />
        {gims && !suyos.length ? (
          <>
            <div style={{ fontSize: 21, fontWeight: 780, letterSpacing: '-0.02em', lineHeight: 1.2 }}>Falta la rutina de {nombreGim(state, gym)}</div>
            <button onClick={montar} className="btn btn-primary" style={{ marginTop: 14, width: '100%' }}>Montarla</button>
          </>
        ) : (
          <>
            <div style={{ color: T.muted, fontWeight: 650, fontSize: 15 }}>Hoy descansas</div>
            {prox && <div style={{ fontSize: 25, fontWeight: 780, letterSpacing: '-0.02em', lineHeight: 1.15, marginTop: 4 }}>{prox.i === 1 ? 'Mañana' : mayus(nombreDia(fromYmd(prox.k)))}: {prox.d.label}</div>}
            {prox && <NombreGim dia={prox.d} style={{ color: T.muted, marginTop: 6 }} />}
            <button onClick={() => onElegir('voy')} className="btn btn-primary" style={{ marginTop: 14, width: '100%' }}>Hoy también entreno</button>
          </>
        )}
        {suyos.length > 0 && <button onClick={() => onElegir('hecho')} className="btn btn-ghost" style={{ marginTop: 8, width: '100%' }}>Hoy sí he entrenado</button>}
      </div>
    );
  }

  const ids = idsDelDia(day, state.exercises);
  const hechos = ids.filter((id) => registroDe(state.exercises[id], hoyK) || tocadoHoy(state.exercises[id], hoyK)).length;
  const series = ids.reduce((n, id) => n + state.exercises[id].currentSets.reduce((b, s) => b + effectiveCount(s), 0), 0);
  const completo = !!hechoId && marca !== 'tocado';
  const enMarcha = !!hechoId && marca === 'tocado';
  const nota = completo ? 'Guardado ✓' : enMarcha ? 'Se va guardando solo.' : a.activo && a.sinTocar && toca && toca.id === day.id ? 'Se guarda solo a las ' + a.hora + '.' : '';
  return (
    <div data-testid="hero-entreno" style={caja}>
      <DondeHoy sobreColor hecho={completo} onOtro={(g) => onElegir('otro', g)} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 14 }}>
        <div style={{ minWidth: 0 }}>
          <div style={{ fontWeight: 650, fontSize: 15.5 }}>{completo ? 'Entreno hecho' : enMarcha ? 'Entreno en marcha' : noFui ? 'Hoy no has ido' : propuesto ? 'Te propongo' : 'Hoy toca'}</div>
          <div style={{ fontSize: day.label.length > 22 ? 27 : 34, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.05, marginTop: 4, textWrap: 'balance' }}>{day.label}</div>
          <div className="num" style={{ fontWeight: 600, fontSize: 15, marginTop: 8 }}>{ids.length} {ids.length === 1 ? 'ejercicio' : 'ejercicios'}, {fmt(series, 1)} series</div>
        </div>
        {(completo || enMarcha) && (
          <Anillo pct={completo ? 100 : (hechos / Math.max(1, ids.length)) * 100} size={82} grosor={9} color="#06201B" fondo="rgba(6,32,27,0.18)">
            {completo ? <Icono n="check" size={34} grosor={2.8} /> : <b className="num" style={{ fontSize: 19, fontWeight: 800 }}>{hechos}/{ids.length}</b>}
          </Anillo>
        )}
      </div>
      {!completo && !noFui && ids.length > 0 && (
        <div aria-hidden="true" style={{ display: 'flex', gap: 6, marginTop: 14 }}>
          {ids.slice(0, ids.length > 6 ? 5 : 6).map((id) => <EjMini key={id} id={id} size={48} radio={14} style={{ flex: '0 1 48px', minWidth: 0 }} />)}
          {ids.length > 6 && <span className="num" style={{ flex: '0 1 48px', height: 48, borderRadius: 14, background: 'rgba(6,32,27,0.16)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontWeight: 750, fontSize: 15.5 }}>+{ids.length - 5}</span>}
        </div>
      )}
      {day.equipo && !completo && !noFui && <div style={{ display: 'flex', gap: 7, alignItems: 'center', marginTop: 12, fontWeight: 600, fontSize: 14.5, lineHeight: 1.35 }}><Icono n="bolsa" size={18} />{day.equipo}</div>}
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        {completo ? (
          <button onClick={() => abrir(day)} style={{ ...heroBtn, flex: 1, background: '#06201B', color: '#F4F8F6' }}>Ver el entreno</button>
        ) : noFui ? (
          <button onClick={() => heEntrenado(hoyK, day.id)} style={{ ...heroBtn, flex: 1, background: '#06201B', color: '#F4F8F6' }}>Al final sí he ido</button>
        ) : !ids.length ? (
          <button onClick={() => abrir(day, true)} style={{ ...heroBtn, flex: 1, background: '#06201B', color: '#F4F8F6' }}>Añadir sus ejercicios</button>
        ) : (
          <>
            <button onClick={() => onVivo(day.id)} style={{ ...heroBtn, flex: 1.3, background: '#06201B', color: '#F4F8F6' }}>{enMarcha ? 'Seguir' : 'Empezar'}</button>
            <button onClick={() => abrir(day)} style={{ ...heroBtn, flex: '1 0 auto', padding: '0 14px', whiteSpace: 'nowrap', background: 'rgba(6,32,27,0.14)', color: '#06201B' }}>Ver ejercicios</button>
          </>
        )}
      </div>
      {!noFui && nota && <div style={{ marginTop: 12, fontSize: 14, fontWeight: 550, lineHeight: 1.35 }}>{nota}</div>}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', columnGap: 14, marginTop: noFui || !nota ? 8 : 2, marginBottom: -8 }}>
        {!enMarcha && state.days.length > 1 ? <button onClick={() => onElegir(completo ? 'otro' : 'voy')} data-testid="otro-entreno" style={enlace}>{completo ? 'Hice otro entreno' : 'Hacer otro entreno'}</button> : <span />}
        {propuesto && !noFui
          ? ids.length > 0 && <button onClick={() => heEntrenado(hoyK, day.id)} data-testid="ya-hecho" style={enlace}>Ya lo he hecho</button>
          : !noFui && <button onClick={() => noHeIdo(hoyK)} data-testid="no-fui" style={enlace}>Hoy no he ido</button>}
      </div>
    </div>
  );
}

/* ---------- Fichas: un toque y listo ---------- */
function Ficha({ onClick, on, icono, titulo, texto, color, testid, anillo, etiqueta }) {
  const c = color || 'var(--ac)';
  return (
    <button onClick={onClick} data-testid={testid} aria-label={etiqueta} className="tocable" style={{ background: on ? 'color-mix(in srgb, ' + c + ' 20%, var(--caja))' : 'var(--caja)', borderRadius: 22, padding: 14, minHeight: 104, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 10 }}>
      <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', width: '100%' }}>
        {anillo !== undefined
          ? <Anillo pct={anillo} size={44} grosor={5} color={c}><span style={{ color: c }}><Icono n={on ? 'check' : icono} size={19} grosor={on ? 2.6 : 1.9} /></span></Anillo>
          : <span style={{ width: 44, height: 44, borderRadius: 15, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: on ? c : 'var(--caja2)', color: on ? '#06201B' : c }}><Icono n={on ? 'check' : icono} size={21} grosor={on ? 2.6 : 1.8} /></span>}
      </span>
      <span>
        <span style={{ display: 'block', fontWeight: 700, fontSize: 15.5, color: T.text, lineHeight: 1.25 }}>{titulo}</span>
        <span className="num" style={{ display: 'block', color: T.muted, fontSize: 13.5, marginTop: 2, lineHeight: 1.3 }}>{texto}</span>
      </span>
    </button>
  );
}

function Fichas() {
  const { state, commit, commitDeshacible, setActiveTab, logPeso } = useGym();
  const [pesando, setPesando] = useState(false);
  const [kg, setKg] = useState(null);
  const hoy = new Date();
  const hoyK = ymd(hoy);
  const ag = state.comida.agua;
  const litros = ag.dias[hoyK] || 0;
  const { plan } = effNutri(state);
  const tot = entryTotals(state.comida.diario[hoyK] || []);
  const mov = state.extras.movilidad;
  const cardio = (state.cardio || []).filter((c) => previstosDe(c) > 0 && (hechoHoy(c, hoy) || (tocaHoy(c, hoy) && !(modoDe(c) === 'veces' && semanaDe(c, hoy).cumplida))));
  const sesiones = useMemo(() => sesionesDe(state), [state.exercises]);
  const racha = rachaSemanas(sesiones, (state.preferencias || {}).objetivoDiasSemana || 3, hoy);
  const irA = (tab, meta) => { commit((p) => ({ ...p, meta: { ...p.meta, ...(meta || {}) } })); setActiveTab(tab); };
  const pesoK = pesoActualDe(state);
  const sinPesar = diasSinPesarse(state, hoy);
  const sup = resumenSup(state, hoyK);
  const paso = (d) => setKg(Math.round(((kg || pesoK || 70) + d) * 10) / 10);
  const btnPeso = { width: 48, height: 48, borderRadius: 15, border: 0, background: 'var(--caja2)', color: '#F4F8F6', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 };
  const verMov = previstosDe(mov) > 0 && (hechoHoy(mov, hoy) || (tocaHoy(mov, hoy) && !(modoDe(mov) === 'veces' && semanaDe(mov, hoy).cumplida)));
  const marcarMov = () => { commit((p) => ({ ...p, extras: { ...p.extras, movilidad: { ...p.extras.movilidad, hechos: alternarHoy(p.extras.movilidad, hoy) } } })); Native.vibrate(20); };
  return (
    <>
      <div className="fichas" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 12 }}>
        <Ficha testid="ficha-agua" etiqueta="Sumar una botella de agua" icono="agua" color="#4CC2FF" anillo={(litros / ag.objetivo) * 100} on={litros >= ag.objetivo} titulo="Agua" texto={fmt(litros, 2) + ' de ' + fmt(ag.objetivo, 2) + ' L'} onClick={() => sumarAgua({ state, commitDeshacible, fecha: hoyK })} />
        <Ficha testid="ficha-comida" icono="llama" color="#F5B54A" anillo={plan.falta ? 0 : (tot.kcal / plan.kcal) * 100} titulo={plan.falta ? 'Comida' : tot.kcal <= plan.kcal ? 'Te quedan ' + fmt(plan.kcal - tot.kcal, 0) : 'Te pasas ' + fmt(tot.kcal - plan.kcal, 0)} texto={plan.falta ? fmt(tot.kcal, 0) + ' kcal hoy' : 'kcal, y ' + fmt(Math.max(0, plan.protG - tot.p), 0) + ' g de proteína'} onClick={() => irA('comida', { comidaSec: 'hoy' })} />
        {cardio.map((c) => {
          const s = semanaDe(c, hoy);
          return <Ficha key={c.id} testid={'ficha-cardio-' + c.id} etiqueta={'Marcar ' + c.name} icono="correr" color="#FB923C" on={hechoHoy(c, hoy)} titulo={c.name} texto={hechoHoy(c, hoy) ? 'Hecho hoy' : s.hechas + ' de ' + s.previstos + ' esta semana'} onClick={() => { commit((p) => ({ ...p, cardio: p.cardio.map((x) => (x.id === c.id ? { ...x, hechos: alternarHoy(x, hoy) } : x)) })); Native.vibrate(20); }} />;
        })}
        {verMov && <Ficha testid="ficha-movilidad" etiqueta="Marcar movilidad" icono="estirar" color="#C084FC" on={hechoHoy(mov, hoy)} titulo="Movilidad" texto={hechoHoy(mov, hoy) ? 'Hecha hoy' : semanaDe(mov, hoy).hechas + ' de ' + previstosDe(mov) + ' esta semana'} onClick={marcarMov} />}
        {sup.total > 0 && <Ficha testid="ficha-suplementos" etiqueta={sup.completo ? 'Quitar los suplementos de hoy' : 'Marcar los suplementos de hoy'} icono="pastilla" color="#A78BFA" anillo={(sup.hechos / sup.total) * 100} on={sup.completo} titulo="Suplementos" texto={sup.completo ? 'Todo tomado' : sup.hechos + ' de ' + sup.total + ' tomados'} onClick={() => { commitDeshacible((p) => alternarTodos(p, hoyK), sup.completo ? 'Quitadas las tomas de hoy' : 'Suplementos de hoy tomados ✓'); Native.vibrate(20); }} />}
        <Ficha testid="ficha-peso" icono="peso" color={sinPesar !== null && sinPesar > 7 ? '#F5B54A' : undefined} titulo={pesoK ? fmt(pesoK, 2) + ' kg' : 'Tu peso'} texto={sinPesar !== null && sinPesar > 7 ? 'Hace ' + sinPesar + ' días que no te pesas' : 'Toca para pesarte'} onClick={() => { setKg(null); setPesando(true); }} />
        <Ficha testid="ficha-racha" icono="rayo" color="#5EE6A5" titulo={racha.estaSemana + ' de ' + racha.objetivo + ' días'} texto={racha.actual ? racha.actual + (racha.actual === 1 ? ' semana seguida' : ' semanas seguidas') : 'esta semana'} onClick={() => irA('progreso')} />
      </div>
      {pesando && (
        <Modal title="¿Cuánto pesas hoy?" onClose={() => setPesando(false)}>
          <Card>
            {objeto('r_peso') && <img src={objeto('r_peso')} alt="" style={{ width: 150, height: 150, objectFit: 'cover', borderRadius: 26, display: 'block', margin: '0 auto' }} />}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, padding: '14px 0 6px' }}>
              <button type="button" aria-label="Quitar 100 gramos" onClick={() => paso(-0.1)} style={btnPeso}><Icono n="restar" size={22} grosor={2.4} /></button>
              <NumField forceEditable w={120} value={kg} onChange={setKg} placeholder={pesoK ? fmt(pesoK, 2) : 'kg'} /><b style={{ fontSize: 20 }}>kg</b>
              <button type="button" aria-label="Añadir 100 gramos" onClick={() => paso(0.1)} style={btnPeso}><Icono n="sumar" size={22} grosor={2.4} /></button>
            </div>
            <div className="num" style={{ textAlign: 'center', color: T.muted, fontSize: 14.5, minHeight: 20, marginBottom: 16 }}>{pesoK ? (kg && kg !== pesoK ? (kg < pesoK ? 'Bajas ' : 'Subes ') + fmt(Math.abs(Math.round((kg - pesoK) * 100) / 100), 2) + ' kg desde la última vez' : 'La última vez: ' + fmt(pesoK, 2) + ' kg') : ''}</div>
            <button disabled={!kg} onClick={() => { logPeso(kg); setPesando(false); }} className="btn btn-primary" style={{ width: '100%' }}>Guardar</button>
          </Card>
        </Modal>
      )}
    </>
  );
}

/* ---------- Comidas del plan de hoy ---------- */
function ComidasDeHoy() {
  const { state, commit, showToast, setActiveTab } = useGym();
  const hoyK = ymd(new Date());
  const idx = (fromYmd(hoyK).getDay() + 6) % 7;
  const plan = state.comida.plan[idx] || {};
  const diario = state.comida.diario[hoyK] || [];
  const filas = MOMENTOS.flatMap(([m, label]) => (plan[m] || []).map((it) => ({ m, label: label.replace(/^\S+\s/, ''), it, r: state.comida.recetas.find((r) => r.id === it.recetaId) }))).filter((x) => x.r);
  const ir = (sec) => { commit((p) => ({ ...p, meta: { ...p.meta, comidaSec: sec } })); setActiveTab('comida'); };
  const compra = compraPorPasillos(state);
  const faltan = compra.total - compra.hechos;
  const comido = (x) => {
    const ya = diario.find((e) => e.momento === x.m && e.recetaId === x.r.id);
    commit((p) => {
      const dia = p.comida.diario[hoyK] || [];
      const nuevo = ya ? dia.filter((e) => e.id !== ya.id) : dia.concat([{ id: uid(), momento: x.m, nombre: x.r.nombre, recetaId: x.r.id, raciones: x.it.raciones, por: recTotals(x.r, 1), ...recTotals(x.r, x.it.raciones) }]);
      return { ...p, comida: { ...p.comida, diario: { ...p.comida.diario, [hoyK]: nuevo } } };
    });
    if (!ya) showToast('Apuntado ✓');
  };
  return (
    <Card style={{ marginBottom: 12 }} testid="comidas-hoy">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <div style={{ fontWeight: 750, fontSize: 18, letterSpacing: '-0.01em' }}>Comidas de hoy</div>
        <button onClick={() => ir('semana')} style={{ background: 'none', border: 0, color: T.cyan, fontWeight: 700, fontSize: 14.5, cursor: 'pointer', padding: '8px 0', minHeight: 44 }}>{filas.length ? 'Ver semana' : 'Planificar'}</button>
      </div>
      {!filas.length && <div style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.45, marginTop: 2 }}>No hay menú para hoy. La app te puede rellenar la semana con tus recetas en un toque.</div>}
      {filas.map((x) => {
        const ya = diario.some((e) => e.momento === x.m && e.recetaId === x.r.id);
        return (
          <div key={x.it.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderTop: '1px solid var(--line)', marginTop: 4 }}>
            <FotoReceta receta={x.r} size={52} radio={15} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: T.muted, fontSize: 13 }}>{x.label}</div>
              <div style={{ fontWeight: 650, fontSize: 15, lineHeight: 1.3 }}>{x.r.nombre}</div>
            </div>
            <button onClick={() => comido(x)} aria-pressed={ya} aria-label={(ya ? 'Quitar ' : 'Marcar como comido ') + x.r.nombre} style={{ width: 46, height: 46, borderRadius: 16, border: 0, flexShrink: 0, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: ya ? '#5EE6A5' : 'var(--caja2)', color: ya ? '#06201B' : 'var(--dim)' }}><Icono n="check" size={22} grosor={2.4} /></button>
          </div>
        );
      })}
      {faltan > 0 && (
        <button onClick={() => ir('compra')} className="tocable" style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'var(--caja2)', borderRadius: 16, padding: '12px 14px', marginTop: 10, boxSizing: 'border-box' }}>
          <span style={{ color: T.cyan }}><Icono n="carro" /></span>
          <span style={{ flex: 1, fontWeight: 650, fontSize: 15 }}>{faltan} {faltan === 1 ? 'cosa' : 'cosas'} por comprar</span><Icono n="chevron" size={18} />
        </button>
      )}
    </Card>
  );
}

function PermisoAvisos() {
  const { state, commit, reprogramarAvisos } = useGym();
  const [ver, setVer] = useState(false);
  const a = autoDe(state);
  useEffect(() => {
    if (!Native.isNative() || !a.activo || !a.aviso || state.meta.permisoVisto) return;
    Native.notificationStatus().then((r) => setVer(r.permiso !== 'granted'));
  }, [a.activo, a.aviso, state.meta.permisoVisto]);
  if (!ver) return null;
  const cerrar = () => { setVer(false); commit((p) => ({ ...p, meta: { ...p.meta, permisoVisto: true } })); };
  return (
    <Card style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 14 }}>
        {objeto('r_aviso') && <img src={objeto('r_aviso')} alt="" style={{ width: 84, height: 84, borderRadius: 20, objectFit: 'cover', flexShrink: 0 }} />}
        <div>
          <div style={{ fontWeight: 750, fontSize: 17, lineHeight: 1.25 }}>¿Te pregunto por la noche si has entrenado?</div>
          <div style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, marginTop: 4 }}>Una notificación a las {a.hora} los días de entreno, con «Sí, hecho» y «Hoy no».</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={cerrar} className="btn btn-ghost" style={{ flex: 1 }}>Ahora no</button>
        <button onClick={async () => { await Native.pedirPermisoAvisos(); cerrar(); reprogramarAvisos(); }} className="btn btn-primary" style={{ flex: 2 }}>Sí, avísame</button>
      </div>
    </Card>
  );
}

export function HoyTab({ botones }) {
  const { state, heEntrenado, hiceOtro, elegirEntreno } = useGym();
  const [vivo, setVivo] = useState(null);
  const [eligiendo, setEligiendo] = useState(null); // 'voy' (lo que haré hoy), 'hecho' o 'otro' (ya había uno apuntado)
  const [enGim, setEnGim] = useState(null); // con el entreno ya hecho, has tocado otro gimnasio: solo sus días
  const elegir = (que, gym) => { setEnGim(gym || null); setEligiendo(que); };
  const hoyK = ymd(new Date());
  // Pesos que suben: los del entreno de hoy si está por hacer; si no, los del próximo
  let dia = null, cuando = '';
  if (!(state.entrenosHechos || {})[hoyK] || (state.entrenosAuto || {})[hoyK] === 'tocado') { dia = diaDeLaFecha(state, hoyK) || diaPropuesto(state, hoyK); if ((state.entrenosNo || {})[hoyK]) dia = null; if (dia) cuando = 'Hoy te toca cambiar'; }
  for (let i = 1; i <= 7 && !dia; i++) { const f = addDays(new Date(), i), d = diaDeLaFecha(state, ymd(f)); if (d) { dia = d; cuando = 'Para ' + (i === 1 ? 'mañana' : 'el ' + nombreDia(f)); } }
  return (
    <div data-testid="hoy">
      <Portada botones={botones} dia={diaDeLaFecha(state, hoyK) || diaPropuesto(state, hoyK)} />
      <div style={{ marginTop: -30, position: 'relative' }}>
        <Hero onVivo={setVivo} onElegir={elegir} />
        <SemanaTira />
        <AvisoCopiaWeb />
        <EntrenosApuntados />
        <PermisoAvisos />
        <ProponerSemana />
        <AvisoDescarga />
        <PesosSubidos />
        <TocaSubir day={dia} titulo={cuando} />
        <Fichas />
        <ComidasDeHoy />
      </div>
      {vivo && <EntrenoVivoModal dayId={vivo} onClose={() => setVivo(null)} />}
      {eligiendo && (
        <Modal title={eligiendo === 'voy' ? '¿Qué haces hoy?' : enGim ? '¿Qué has hecho en ' + nombreGim(state, enGim) + '?' : '¿Qué has entrenado?'} onClose={() => setEligiendo(null)}>
          {enGim && !diasDe(state, enGim).length && <p className="font-body" style={{ color: T.muted, fontSize: 15, lineHeight: 1.5, margin: 0 }}>Su rutina está vacía. Móntala en Entreno y podrás apuntarlo aquí.</p>}
          <ListaEntrenos gym={enGim} actual={((eligiendo === 'otro' && (state.entrenosHechos || {})[hoyK]) || (diaDeLaFecha(state, hoyK) || {}).id)} onElegir={(id, gym) => {
            if (eligiendo === 'voy') elegirEntreno(hoyK, { ...(gym ? { gym } : {}), dia: id }); else if (eligiendo === 'otro') hiceOtro(hoyK, id); else heEntrenado(hoyK, id);
            setEligiendo(null);
          }} />
        </Modal>
      )}
    </div>
  );
}
