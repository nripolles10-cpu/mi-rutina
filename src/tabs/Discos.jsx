import React, { useMemo, useState } from 'react';
import { Ayuda, Banner, Card, Chip, Label, NumInput, useGym } from '../components/ui.jsx';
import { EjMini } from '../components/EjMini.jsx';
import { Icono } from '../components/Icono.jsx';
import { DISCOS_KG } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { IMG_PORTADAS } from '../data/imagenes.js';
import { DIAS_LARGOS, diaDeLaSemana } from '../utils/cardio.js';
import { fmt, fromYmd, stripAcc } from '../utils/format.js';
import { pesosDelDia, proximoEntreno } from '../utils/panel.js';
import { calcDiscos } from '../utils/training.js';

/* =========================================================================
   DISCOS: qué poner en cada lado de la barra, dibujado
   ========================================================================= */

// Los colores de los discos de competición: [fondo, texto, alto, ancho]
const DISCO = {
  25: ['#E5484D', '#FFFFFF', 124, 17], 20: ['#3E7BFA', '#FFFFFF', 124, 16], 15: ['#F5C542', '#2A2000', 112, 14], 10: ['#3DBE73', '#06201B', 98, 13],
  5: ['#F4F8F6', '#13221F', 76, 11], 2.5: ['#7A8F8A', '#0B1615', 58, 9], 1.25: ['#B9C7C3', '#0B1615', 46, 8],
};

// La barra entera de frente, con los discos en su sitio
export function BarraDibujo({ usados, conBarra = true, alto = 150 }) {
  const W = 340, cy = alto / 2;
  const lado = (usados || []).flatMap(([kg, n]) => Array.from({ length: n }, () => kg));
  const total = lado.reduce((a, kg) => a + DISCO[kg][3] + 2, 0);
  const max = 112; // sitio de cada manga
  const k = total > max ? max / total : 1;
  let x = 0;
  const discos = lado.map((kg, i) => { const w = DISCO[kg][3] * k; const d = { kg, x, w, i }; x += w + 2 * k; return d; });
  const ini = W / 2 + 46;
  return (
    <svg viewBox={'0 0 ' + W + ' ' + alto} width="100%" role="img" aria-label={lado.length ? 'En cada lado: ' + usados.map((u) => u[1] + ' de ' + fmt(u[0], 2)).join(', ') : 'Sin discos'} style={{ display: 'block' }}>
      {conBarra
        ? <><rect x={6} y={cy - 6} width={W - 12} height={12} rx={4} fill="#8FA39E" /><rect x={W / 2 - 40} y={cy - 4} width={80} height={8} fill="#C4D1CD" /></>
        : <><rect x={ini - 6} y={cy - 5} width={max + 16} height={10} rx={4} fill="#5C716C" /><rect x={W - ini - max - 10} y={cy - 5} width={max + 16} height={10} rx={4} fill="#5C716C" /></>}
      {conBarra && [ini - 8, W - ini].map((v) => <rect key={v} x={v} y={cy - 13} width={8} height={26} rx={3} fill="#DDE7E4" />)}
      {discos.map((d) => {
        const [bg, tx, h] = DISCO[d.kg];
        const hh = (h / 150) * alto;
        return [ini + d.x + 1, W - ini - d.x - d.w - 1].map((px, j) => (
          <g key={d.i + '-' + j}>
            <rect x={px} y={cy - hh / 2} width={d.w} height={hh} rx={Math.min(5, d.w / 2.6)} fill={bg} />
            {d.w > 9 && <text x={px + d.w / 2} y={cy} fill={tx} fontSize={Math.min(11.5, d.w * 0.86)} fontWeight="800" fontFamily="Figtree Variable, sans-serif" textAnchor="middle" dominantBaseline="central" transform={'rotate(-90 ' + (px + d.w / 2) + ' ' + cy + ')'}>{fmt(d.kg, 2)}</text>}
          </g>
        ));
      })}
    </svg>
  );
}

// Un disco visto de frente, para las listas
function DiscoRedondo({ kg, size = 34 }) {
  const [bg] = DISCO[kg];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden="true" style={{ flexShrink: 0 }}>
      <circle cx="20" cy="20" r="18.500" fill={bg} /><circle cx="20" cy="20" r="11" fill="none" stroke="rgba(11,22,21,0.28)" strokeWidth="2" /><circle cx="20" cy="20" r="4" fill="#0B1615" />
    </svg>
  );
}

const DE_DISCOS = /barra|multi|prensa|hack|sentadilla|squat|peso muerto|rumano|hip thrust|banca|remo t|remo en t|pendulo|buenos dias|gemelo|palanca|placa/;
export const usaDiscos = (nombre) => DE_DISCOS.test(stripAcc(nombre || '').toLowerCase());

export function DiscosCard() {
  const { state, setPreferencia } = useGym();
  const pref = state.preferencias || {};
  const barra = typeof pref.barra === 'number' ? pref.barra : 20;
  const sin = Array.isArray(pref.discosSin) ? pref.discosSin : [];
  const prox = useMemo(() => proximoEntreno(state, new Date()), [state.days, state.exercises, state.entrenosHechos, state.elegido, state.meta.activeDay]);
  const pesos = useMemo(() => {
    const l = pesosDelDia(state, prox && prox.day);
    const de = l.filter((x) => usaDiscos(x.nombre));
    return de.concat(l.filter((x) => !de.includes(x)));
  }, [state.exercises, prox]);
  const [elegido, setElegido] = useState(pesos.length ? pesos[0].id : null);
  const [objetivo, setObjetivo] = useState(pesos.length ? pesos[0].kg : null);
  const poner = (v) => { setObjetivo(v); setElegido(null); };
  const lado = calcDiscos(barra, objetivo, DISCOS_KG.filter((d) => !sin.includes(d)));
  const cuando = !prox ? '' : prox.dias === 0 ? 'Tu entreno de hoy' : prox.dias === 1 ? 'Tu entreno de mañana' : prox.fecha ? 'Tu entreno del ' + DIAS_LARGOS[diaDeLaSemana(fromYmd(prox.fecha)) - 1] : 'De tu rutina';
  const paso = (d) => poner(Math.max(0, Math.round(((objetivo || barra) + d) * 100) / 100));
  const btnPaso = { width: 56, height: 56, borderRadius: 17, border: 0, background: 'var(--caja2)', color: '#F4F8F6', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 };
  return (
    <div>
      <Banner src={IMG_PORTADAS.discos} alto={208} style={{ padding: '14px 12px 12px', justifyContent: 'center' }}>
        <BarraDibujo usados={lado && !lado.menor ? lado.usados : []} conBarra={barra > 0} />
      </Banner>
      <Card style={{ marginBottom: 12 }}>
        <Label style={{ textAlign: 'center' }}>Peso total que quieres montar</Label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" onClick={() => paso(-2.5)} aria-label="Quitar 2,5 kg" style={btnPaso}><Icono n="restar" size={22} grosor={2.4} /></button>
          <div style={{ flex: 1, position: 'relative' }}>
            <NumInput value={objetivo} onChange={poner} placeholder="kg" className="font-display inp" style={{ height: 56, textAlign: 'center', fontSize: 28, fontWeight: 780, padding: 0 }} />
          </div>
          <button type="button" onClick={() => paso(2.5)} aria-label="Añadir 2,5 kg" style={btnPaso}><Icono n="sumar" size={22} grosor={2.4} /></button>
        </div>
        {lado && lado.menor && <div className="font-body" style={{ color: '#F5B54A', fontSize: 14, marginTop: 12 }}>El objetivo es menor que la barra.</div>}
        {lado && !lado.menor && (
          <div style={{ marginTop: 14 }} data-testid="discos-resultado">
            <div className="font-body" style={{ color: T.muted, fontSize: 14, marginBottom: 8 }}>{barra === 0 ? 'En cada lado (sin contar ninguna barra):' : 'En cada lado de la barra:'}</div>
            {lado.usados.length === 0 ? <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 16 }}>{barra === 0 ? 'Sin discos' : 'Solo la barra'}</div> : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(132px, 1fr))', gap: 8 }}>
                {lado.usados.map((u) => <span key={u[0]} className="font-body num" style={{ display: 'flex', alignItems: 'center', gap: 9, background: 'var(--caja2)', borderRadius: 14, padding: '8px 10px', fontSize: 15, fontWeight: 700, color: T.text, whiteSpace: 'nowrap' }}><DiscoRedondo kg={u[0]} />{u[1] + ' × ' + fmt(u[0], 2) + ' kg'}</span>)}
              </div>
            )}
            {lado.usados.length > 0 && <div className="font-body" style={{ color: T.muted, fontSize: 14, marginTop: 10 }}>Total en discos: <b style={{ color: T.text }}>{fmt(lado.enDiscos, 2) + ' kg'}</b>{barra > 0 ? ' + barra ' + barra + ' kg' : ''}</div>}
            {lado.resto > 0 && <div className="font-body" style={{ color: '#F5B54A', fontSize: 14, marginTop: 8, lineHeight: 1.45 }}>{'No se puede montar exacto con estos discos: te quedas en ' + fmt(lado.montado, 2) + ' kg (faltan ' + fmt(lado.resto * 2, 2) + ' kg).'}</div>}
          </div>
        )}
      </Card>
      {pesos.length > 0 && (
        <>
          <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--muted)', margin: '16px 0 9px' }}>{cuando}</div>
          <div className="carril" data-testid="discos-atajos" style={{ marginBottom: 14 }}>
            {pesos.map((p) => (
              <button key={p.id} type="button" onClick={() => { setObjetivo(p.kg); setElegido(p.id); }} aria-pressed={elegido === p.id} className="tocable font-body"
                style={{ width: 132, flexShrink: 0, background: elegido === p.id ? 'rgba(var(--ac-rgb),0.2)' : 'var(--caja)', borderRadius: 18, padding: 9, boxShadow: elegido === p.id ? 'inset 0 0 0 1.5px var(--ac)' : 'none' }}>
                <EjMini id={p.id} size={114} radio={13} style={{ width: '100%', height: 84 }} />
                <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', color: T.text, fontWeight: 650, fontSize: 13.5, lineHeight: 1.25, marginTop: 7, minHeight: 34 }}>{p.nombre}</span>
                <span className="num" style={{ display: 'block', color: T.muted, fontSize: 13.5, marginTop: 2 }}>{'Con ' + fmt(p.kg, 2) + ' kg'}</span>
              </button>
            ))}
          </div>
        </>
      )}
      <Card style={{ marginBottom: 14 }}>
        <Label>Peso de la barra</Label>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[20, 15, 10].map((b) => <Chip key={b} active={barra === b} onClick={() => setPreferencia({ barra: b })}>{b} kg</Chip>)}
          <Chip active={barra === 0} onClick={() => setPreferencia({ barra: 0 })}>Sin barra (0 kg)</Chip>
        </div>
        {barra === 0 && <div className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.5, marginTop: 8 }}>Para máquinas: solo cuentan los discos que metas, la máquina no suma peso.</div>}
        <Label style={{ marginTop: 16 }}>Discos que hay en tu gimnasio</Label>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
          {DISCOS_KG.map((d) => {
            const hay = !sin.includes(d);
            return (
              <button key={d} type="button" aria-pressed={hay} aria-label={'Discos de ' + fmt(d, 2) + ' kg'} onClick={() => { const n = hay ? sin.concat([d]) : sin.filter((x) => x !== d); if (n.length < DISCOS_KG.length) setPreferencia({ discosSin: n }); }}
                className="font-body num" style={{ background: 'none', border: 0, padding: '4px 0', cursor: 'pointer', opacity: hay ? 1 : 0.3, color: T.text, fontWeight: 700, fontSize: 13, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}><DiscoRedondo kg={d} size={36} />{fmt(d, 2)}</button>
            );
          })}
        </div>
        <Ayuda titulo="Cómo se usa">Escribe el peso total o toca un ejercicio de tu rutina, y verás los discos de cada lado. Si en tu gimnasio falta alguno, tócalo para quitarlo de la cuenta. Se queda guardado.</Ayuda>
      </Card>
    </div>
  );
}

export function DiscosTab() { return <div data-testid="pantalla-discos"><DiscosCard /></div>; }
