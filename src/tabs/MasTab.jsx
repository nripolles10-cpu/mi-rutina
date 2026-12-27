import React from 'react';
import { useGym } from '../components/ui.jsx';
import { Icono } from '../components/Icono.jsx';
import { T } from '../data/theme.js';
import { IMG_PORTADAS, objeto } from '../data/imagenes.js';
import { previstosDe, semanaDe } from '../utils/cardio.js';
import { DESCANSO_SERIES_DEFECTO } from '../utils/descanso.js';
import { fmt, fmtMS, ymd } from '../utils/format.js';
import { maximosDe, propuestaDiana, resumenSup } from '../utils/panel.js';
import { GLOSARIO } from './Glosario.jsx';

const n1 = (n, uno, varios) => n + ' ' + (n === 1 ? uno : varios);

// Ficha con su imagen, y encima lo que hay pendiente hoy o esta semana
function Ficha({ titulo, texto, img, icono, color, onClick, hechas, total }) {
  const listo = total > 0 && hechas >= total;
  return (
    <button onClick={onClick} className="tocable" style={{ position: 'relative', background: 'var(--caja)', borderRadius: 22, padding: 0, height: 164, overflow: 'hidden', display: 'block' }}>
      {img
        ? <img src={img} alt="" style={{ position: 'absolute', left: 0, right: 0, top: -14, width: '100%', height: 150, objectFit: 'cover', objectPosition: 'center' }} />
        : <span style={{ position: 'absolute', left: 14, top: 14, width: 48, height: 48, borderRadius: 16, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: color + '24', color }}><Icono n={icono} size={24} /></span>}
      {total > 0 && (
        <span className="num" aria-hidden="true" style={{ position: 'absolute', right: 10, top: 10, minWidth: 30, height: 26, padding: '0 9px', boxSizing: 'border-box', borderRadius: 999, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 4, fontWeight: 750, fontSize: 13, background: listo ? '#5EE6A5' : 'rgba(11,22,21,0.78)', color: listo ? '#06201B' : '#F4F8F6' }}>
          {listo ? <Icono n="check" size={15} grosor={3} /> : hechas + '/' + total}
        </span>
      )}
      <span style={{ position: 'absolute', left: 0, right: 0, bottom: 0, padding: '34px 14px 13px', background: 'linear-gradient(180deg, rgba(19,34,31,0), var(--caja) 46%)' }}>
        <span style={{ display: 'block', fontWeight: 750, fontSize: 16.5, color: T.text, letterSpacing: '-0.01em' }}>{titulo}</span>
        <span className="num" style={{ display: 'block', color: T.muted, fontSize: 13.5, marginTop: 1, lineHeight: 1.3 }}>{texto}</span>
      </span>
    </button>
  );
}

const titulo = { fontWeight: 700, fontSize: 15, color: 'var(--muted)', margin: '18px 0 9px' };
const rejilla = { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 };

/* MÁS: todo lo que no es del día a día, a un toque y con lo que tienes pendiente a la vista */
export function MasTab() {
  const { state, commit, setActiveTab, abrirAjustes, abrirDescanso, setDentroDia, abrirRecurso } = useGym();
  const hoy = new Date();
  const entreno = (sec) => { commit((p) => ({ ...p, meta: { ...p.meta, entrenoSec: sec } })); setDentroDia(false); setActiveTab('rutina'); };
  const nSup = (state.extras.suplementos || []).length;
  const sup = resumenSup(state, ymd(hoy));
  const estados = Object.values(state.diana.estados || {});
  const debiles = estados.filter((x) => x === 'debil').length;
  const propuestas = propuestaDiana(state).length;
  const cardio = (state.cardio || []).reduce((a, c) => { const s = semanaDe(c, hoy); return { hechas: a.hechas + Math.min(s.hechas, s.previstos || s.hechas), total: a.total + s.previstos }; }, { hechas: 0, total: 0 });
  const mov = state.extras.movilidad;
  const movS = { hechas: semanaDe(mov, hoy).hechas, total: previstosDe(mov) };
  const max = maximosDe(state)[0];
  const descanso = (state.preferencias || {}).descanso || DESCANSO_SERIES_DEFECTO;
  const copia = (state.preferencias.copiaAuto || {}).ultima;
  const diasCopia = copia ? Math.floor((hoy - new Date(copia)) / 86400000) : null;
  const semana = (x) => (x.total ? x.hechas + ' de ' + x.total + ' esta semana' : 'Elige tus días');
  return (
    <div>
      <button onClick={() => setActiveTab('fisico')} className="tocable" style={{ position: 'relative', borderRadius: 24, height: 150, padding: 0, overflow: 'hidden', background: 'var(--caja)', display: 'block' }}>
        {IMG_PORTADAS.diana && <img src={IMG_PORTADAS.diana} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '60% 55%' }} />}
        <span style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(11,22,21,0.86), rgba(11,22,21,0.05) 78%)' }} />
        <span style={{ position: 'absolute', left: 16, right: 16, bottom: 15 }}>
          <span style={{ display: 'block', fontWeight: 780, fontSize: 24, letterSpacing: '-0.02em', color: '#FFFFFF' }}>Diana</span>
          <span style={{ display: 'block', color: '#DCE8E4', fontSize: 14.5, marginTop: 2, maxWidth: 220, lineHeight: 1.35 }}>{debiles ? n1(debiles, 'punto débil que trabajar', 'puntos débiles que trabajar') : propuestas ? n1(propuestas, 'músculo listo para marcar', 'músculos listos para marcar') : 'Tus puntos fuertes y débiles'}</span>
        </span>
      </button>

      <div style={titulo}>Cada semana</div>
      <div style={rejilla}>
        <Ficha titulo="Suplementos" texto={sup.total ? (sup.completo ? 'Todo tomado hoy' : sup.hechos + ' de ' + sup.total + ' tomados hoy') : nSup ? nSup + ' en tu lista' : 'Qué tomas y cuánto'} img={objeto('mas_suplementos', 'creatina')} icono="pastilla" color="#A78BFA" hechas={sup.hechos} total={sup.total} onClick={() => abrirRecurso('suplementos')} />
        <Ficha titulo="Cardio" texto={semana(cardio)} img={objeto('mas_cardio')} icono="correr" color="#FB923C" hechas={cardio.hechas} total={cardio.total} onClick={() => entreno('cardio')} />
        <Ficha titulo="Movilidad" texto={semana(movS)} img={objeto('mas_movilidad')} icono="estirar" color="#C084FC" hechas={movS.hechas} total={movS.total} onClick={() => entreno('movilidad')} />
        <Ficha titulo="Descanso" texto={'Temporizador, ' + fmtMS(descanso * 1000)} img={objeto('mas_descanso', 'cronometro')} icono="reloj" color="#5EE6A5" onClick={abrirDescanso} />
      </div>

      <div style={titulo}>Calculadoras y ayuda</div>
      <div style={rejilla}>
        <Ficha titulo="1RM" texto={max ? 'Tu mejor: ' + fmt(max.mejor, 0) + ' kg' : 'Tu máximo estimado'} img={objeto('mas_1rm')} icono="calcular" color="#F5B54A" onClick={() => abrirRecurso('unrm')} />
        <Ficha titulo="Discos" texto="Qué poner en la barra" img={objeto('mas_discos', 'discos')} icono="discos" color="#4CC2FF" onClick={() => abrirRecurso('discos')} />
        <Ficha titulo="Glosario" texto={GLOSARIO.length + ' palabras explicadas'} img={objeto('mas_glosario')} icono="libro" color="#FDE68A" onClick={() => abrirRecurso('glosario')} />
        <Ficha titulo="Ajustes y copias" texto={diasCopia === null ? 'Tus datos, avisos y color' : diasCopia <= 0 ? 'Copia hecha hoy' : 'Copia hace ' + n1(diasCopia, 'día', 'días')} img={objeto('mas_ajustes')} icono="ajustes" color="#AFC2BD" onClick={abrirAjustes} />
      </div>
    </div>
  );
}
