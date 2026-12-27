import React, { useMemo, useState } from 'react';
import { IMG_PORTADAS } from '../data/imagenes.js';
import { Icono } from '../components/Icono.jsx';
import { Ayuda, Banner, Card, Chip, Label, LabeledNum, SupRow, TextField, useGym } from '../components/ui.jsx';
import { ACTIVIDADES, ACTIVIDAD_FACTOR, OBJETIVOS, RITMOS } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { Native } from '../native/index.js';
import { fmt, formatDecimal, safeUrl } from '../utils/format.js';
import { GRASA_PCT_MIN, GRASA_REFERENCIA, KCAL_MINIMAS, RANGO_GRASA, effNutri, gastoReal } from '../utils/health.js';
import { aplicarObjetivoPeso, validarObjetivoPeso } from '../utils/peso.js';
import { DiscosTab } from './Discos.jsx';
import { GlosarioTab } from './Glosario.jsx';
import { SuplementosTab } from './Suplementos.jsx';
import { UnRMTab } from './UnRM.jsx';

/* =========================================================================
   NUTRICIÓN, MOVILIDAD Y LOS RECURSOS DE MÁS
   ========================================================================= */

export function AjusteRealCard({ plan }) {
  const { state, commit } = useGym();
  const gr = useMemo(() => gastoReal(state), [state.comida.diario, state.peso.historial]);
  const n = state.nutricion;
  const { obj } = effNutri(state);
  const delta = plan && !plan.falta ? plan.delta : 0;
  return (
    <Card style={{ marginBottom: 22 }} testid="ajuste-real">
      <div className="font-body" style={{ color: T.text, fontWeight: 750, fontSize: 17, letterSpacing: '-0.01em', marginBottom: 4 }}>Tu gasto real</div>
      <div className="font-body" style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, marginBottom: 10 }}>Las fórmulas son aproximadas. Con lo que comes y lo que pesas de verdad, la app calcula cuánto gastas tú.</div>
      {!gr.ok && <div className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.45, padding: '11px 13px', borderRadius: 14, background: 'var(--caja2)' }}>{gr.motivo}</div>}
      {gr.ok && (
        <div>
          <SupRow label={'Calorías medias (' + gr.dias + ' días con diario)'} value={gr.kcalMed + ' kcal'} />
          <SupRow label={'Cambio de peso (' + gr.span + ' días)'} value={(gr.kgSemana > 0 ? '+' : '') + fmt(gr.kgSemana, 2) + ' kg/semana'} />
          <SupRow label="Gasto real estimado (mantenimiento)" value={gr.tdee + ' kcal'} highlight />
          {plan && !plan.falta && <SupRow label={'Estimación de la fórmula'} value={plan.tdeeEst + ' kcal'} />}
          <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.5, marginTop: 8 }}>
            Con tu gasto real, tu objetivo de {obj.label.toLowerCase()} quedaría en <b style={{ color: T.text }}>{gr.tdee + delta} kcal</b>.
          </div>
          {n.tdeeReal ? (
            <button onClick={() => commit((prev) => ({ ...prev, nutricion: { ...prev.nutricion, tdeeReal: null } }))} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 10, fontSize: 13.5 }}>Volver a la estimación por fórmula</button>
          ) : (
            <button onClick={() => commit((prev) => ({ ...prev, nutricion: { ...prev.nutricion, tdeeReal: gr.tdee } }))} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 10, fontSize: 13.5 }}>Usar mi gasto real en la calculadora</button>
          )}
        </div>
      )}
      <Ayuda style={{ marginTop: 4 }}>Con al menos 14 días de comidas apuntadas en el Diario y registros de peso de 14 días o más: calorías medias − cambio de peso × 7700 ÷ días.</Ayuda>
    </Card>
  );
}

export function NutricionCard() {
  const { state, commit } = useGym();
  const { n, eff, plan, obj } = effNutri(state);
  const mant = n.objetivo === 'mantenimiento';
  const [verDatos, setVerDatos] = useState(!!plan.falta); // con todo relleno se recogen: el resultado manda
  const upd = (patch) => commit((prev) => ({ ...prev, nutricion: { ...prev.nutricion, ...patch } }), { key: 'nut:' + Object.keys(patch).join() });
  // El sexo es un único dato (el de Ajustes): cambiarlo aquí lo cambia también allí
  const setSexo = (sexo) => commit((prev) => ({ ...prev, formulario: { ...prev.formulario, sexo }, nutricion: { ...prev.nutricion, sexo: null } }));
  // El objetivo de peso es el mismo que en Progreso y Ajustes. Mientras escribes solo se guarda si es un peso válido.
  const setObjetivo = (v) => { if (v === null || validarObjetivoPeso(v).ok) commit((prev) => aplicarObjetivoPeso(prev, v === null ? null : validarObjetivoPeso(v).kg)); };

  const avisos = [];
  if (!plan.falta) {
    if (n.objetivo === 'definicion' && eff.objetivoKg && eff.objetivoKg >= eff.kg) avisos.push('Tu peso objetivo (' + fmt(eff.objetivoKg) + ' kg) no es menor que tu peso actual: para definir tendría que ser más bajo.');
    if (n.objetivo === 'volumen' && eff.objetivoKg && eff.objetivoKg <= eff.kg) avisos.push('Tu peso objetivo (' + fmt(eff.objetivoKg) + ' kg) no es mayor que tu peso actual: para volumen tendría que ser más alto.');
    if (plan.ajustadoAlSuelo) avisos.push('Con este ritmo bajarías a ' + plan.kcalSinSuelo + ' kcal, por debajo del mínimo seguro (' + plan.suelo + ' kcal: ' + (plan.suelo > KCAL_MINIMAS[plan.sexo] ? 'tu metabolismo basal' : fmt(KCAL_MINIMAS[plan.sexo]) + ' kcal para ' + (plan.sexo === 'F' ? 'mujer' : 'hombre')) + '). Te dejo en ese mínimo.');
    else if (plan.kcal < plan.bmr) avisos.push('Estas calorías quedan por debajo de tu metabolismo basal (' + plan.bmr + ' kcal). Conviene un ritmo más suave.');
    if (plan.deficitExcesivo) avisos.push('El déficit es grande (' + Math.abs(plan.delta) + ' kcal/día, unos ' + fmt(Math.abs(plan.semanal), 2) + ' kg/semana). Lo recomendable es no pasar del 25 % de tu gasto ni perder más del 1 % de tu peso por semana: elige un ritmo más suave.');
    if (plan.grasaIgnorada) avisos.push('El % de grasa que has puesto (' + fmt(eff.grasaPct) + ' %) no es creíble para ' + (plan.sexo === 'F' ? 'una mujer' : 'un hombre') + ' (entre ' + RANGO_GRASA[plan.sexo][0] + ' y ' + RANGO_GRASA[plan.sexo][1] + ' %): no lo uso y calculo con Mifflin-St Jeor.');
    if (plan.carbBajo) avisos.push('Con estas calorías no llegan ni la proteína ni la grasa recomendadas: sube calorías o elige un ritmo más suave.');
  }

  const macros = plan.falta ? [] : [
    { key: 'carb', label: 'Hidratos', color: '#5EE6A5', g: plan.carbG, kcal: plan.carbKcal, extra: 'el resto de las calorías' },
    { key: 'prot', label: 'Proteína', color: '#22D3EE', g: plan.protG, kcal: plan.protKcal, extra: fmt(plan.protF, 1) + ' g por kg' + (plan.pesoRef < eff.kg ? ' (de ' + fmt(plan.pesoRef) + ' kg)' : '') },
    { key: 'fat', label: 'Grasas', color: '#F472B6', g: plan.fatG, kcal: plan.fatKcal, extra: plan.fatG > Math.round(plan.fatF * plan.pesoRef) ? 'mínimo ' + Math.round(GRASA_PCT_MIN[plan.sexo] * 100) + ' % de las kcal' : fmt(plan.fatF, 1) + ' g por kg' },
  ];
  const totalK = plan.falta ? 1 : Math.max(1, plan.protKcal + plan.carbKcal + plan.fatKcal);

  const titulo = { color: T.text, fontWeight: 750, fontSize: 17, letterSpacing: '-0.01em' };
  return (
    <div>
      {/* Primero el resultado */}
      <Card style={{ marginBottom: 12 }} testid="objetivo-resultado">
        {plan.falta ? (
          <div className="font-body" style={{ display: 'flex', gap: 12, color: T.text, fontSize: 14.5, lineHeight: 1.5 }}>
            <Icono n="info" size={22} style={{ color: '#F5B54A', marginTop: 1, flexShrink: 0 }} />
            <span>Para calcular tu gasto diario necesito tu peso, edad y altura (o tu % de grasa). Rellénalos abajo y aparecerá el resultado.</span>
          </div>
        ) : (
          <>
            <div className="font-body" style={{ color: T.muted, fontSize: 14 }}>Calorías objetivo al día</div>
            <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', gap: '2px 12px', margin: '2px 0 14px' }}>
              <span className="font-display num" style={{ fontSize: 44, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.08, color: '#FFFFFF' }}>{fmt(plan.kcal, 0)} kcal</span>
              <span className="font-body num" style={{ fontSize: 14, fontWeight: 700, color: obj.color }}>{plan.delta > 0 ? '+' + plan.delta + ' de superávit' : plan.delta < 0 ? '−' + Math.abs(plan.delta) + ' de déficit' : 'Sin superávit ni déficit'}</span>
            </div>
            <div aria-hidden="true" style={{ display: 'flex', gap: 3, height: 12, borderRadius: 999, overflow: 'hidden' }}>
              {macros.map((m) => <div key={m.key} style={{ width: (m.kcal / totalK) * 100 + '%', background: m.color }} />)}
            </div>
            <div className="num" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, margin: '12px 0 4px' }}>
              {macros.map((m) => (
                <div key={m.key}>
                  <div className="font-body" style={{ display: 'flex', alignItems: 'center', gap: 6, color: T.muted, fontSize: 13.5 }}><span style={{ width: 9, height: 9, borderRadius: 9, background: m.color, flexShrink: 0 }} />{m.label}</div>
                  <div className="font-display" style={{ color: T.text, fontSize: 25, fontWeight: 780, letterSpacing: '-0.02em', lineHeight: 1.2 }}>{m.g} g</div>
                  <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.35 }}>{fmt(m.kcal, 0)} kcal, {Math.round((m.kcal / totalK) * 100)} %</div>
                  <div className="font-body" style={{ color: T.dim, fontSize: 13, lineHeight: 1.35 }}>{m.extra}</div>
                </div>
              ))}
            </div>
            {plan.semanas !== null && (
              <div className="font-body num" style={{ display: 'flex', alignItems: 'center', gap: 10, color: T.muted, fontSize: 14, lineHeight: 1.4, background: 'var(--caja2)', borderRadius: 14, padding: '11px 13px', marginTop: 12 }}>
                <Icono n="diana" size={19} style={{ color: 'var(--ac)' }} /><span><b style={{ color: T.text }}>{fmt(eff.objetivoKg)} kg en unas {plan.semanas} semanas</b>, a {fmt(Math.abs(plan.semanal), 2)} kg por semana.</span>
              </div>
            )}
            {avisos.map((a, i) => (
              <div key={i} className="font-body" style={{ display: 'flex', gap: 10, color: '#F5D08A', fontSize: 13.5, lineHeight: 1.45, marginTop: 10, padding: '11px 13px', borderRadius: 14, background: 'rgba(245,181,74,0.12)' }}><Icono n="info" size={18} style={{ color: '#F5B54A', marginTop: 1, flexShrink: 0 }} /><span>{a}</span></div>
            ))}
            <Ayuda titulo="De dónde salen estos números" style={{ marginTop: 6 }}>
              <SupRow label={n.tdeeReal ? 'Tu gasto en mantenimiento (real, de tus datos)' : 'Tu gasto en mantenimiento (estimado)'} value={plan.tdee + ' kcal'} />
              <SupRow label={'Metabolismo basal (' + plan.metodo + (plan.lbm ? ', masa magra ' + fmt(plan.lbm) + ' kg' : '') + ')'} value={plan.bmr + ' kcal'} />
              <SupRow label="Objetivo de calorías" value={plan.kcal + ' kcal'} />
              <div style={{ marginTop: 8 }}>Estimación orientativa ({plan.metodo}, factor de actividad {fmt(ACTIVIDAD_FACTOR[eff.actividad], 2)}). No sustituye a un nutricionista.</div>
            </Ayuda>
            {plan.lbm && plan.mifflin !== null && (
              <div data-testid="nota-masa-magra" className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.5, marginTop: 6, padding: '11px 13px', borderRadius: 14, background: 'var(--caja2)' }}>
                Con tu % de grasa calculo por <b>masa magra</b> ({fmt(plan.lbm)} kg), que ya refleja tu sexo; la edad no entra en esta fórmula. Con la fórmula estándar (sexo, edad, altura y peso) tu metabolismo basal sería <b>{plan.mifflin} kcal</b> en vez de {plan.bmr}. Los macros sí se ajustan a tu sexo{plan.sexo === 'F' ? ' (más grasa en la dieta)' : ''} y a tu peso de referencia ({fmt(plan.pesoRef)} kg, con un {GRASA_REFERENCIA[plan.sexo]} % de grasa).
              </div>
            )}
          </>
        )}
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <div style={{ ...titulo, marginBottom: 12 }}>¿Qué quieres hacer?</div>
        <div role="radiogroup" aria-label="Fase" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 16 }}>
          {[['definicion', 'Bajar grasa', true], ['mantenimiento', 'Quedarte igual', null], ['volumen', 'Ganar músculo', false]].map(([k, sub, baja]) => {
            const on = n.objetivo === k;
            return (
              <button key={k} type="button" role="radio" aria-checked={on} onClick={() => upd({ objetivo: k })} className="font-body" style={{ border: 0, borderRadius: 18, padding: '13px 6px 12px', cursor: 'pointer', textAlign: 'center', background: on ? 'rgba(var(--ac-rgb),0.17)' : 'var(--caja2)', boxShadow: on ? '0 0 0 2px var(--ac)' : 'none', color: T.text }}>
                <Icono n={baja === null ? 'restar' : 'subir'} size={22} style={{ color: OBJETIVOS[k].color, display: 'block', margin: '0 auto', transform: baja ? 'rotate(180deg)' : 'none' }} />
                <span style={{ display: 'block', fontWeight: 700, fontSize: 13.5, marginTop: 5, letterSpacing: '-0.01em' }}>{OBJETIVOS[k].label}</span>
                <span style={{ display: 'block', color: T.muted, fontSize: 13, marginTop: 1 }}>{sub}</span>
              </button>
            );
          })}
        </div>
        {!mant && (
          <>
            <Label>Ritmo</Label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 16 }}>
              {Object.keys(RITMOS).map((k) => {
                const on = n.ritmo === k;
                return (
                  <button key={k} type="button" aria-pressed={on} onClick={() => upd({ ritmo: k })} className="font-body num" style={{ border: 0, borderRadius: 14, padding: '10px 4px', cursor: 'pointer', background: on ? 'rgba(var(--ac-rgb),0.17)' : 'var(--caja2)', boxShadow: on ? '0 0 0 2px var(--ac)' : 'none', color: T.text }}>
                    <span style={{ display: 'block', fontWeight: 700, fontSize: 14 }}>{RITMOS[k].label}</span><span style={{ display: 'block', color: T.muted, fontSize: 13 }}>{n.objetivo === 'volumen' ? '+' + RITMOS[k].vol : '−' + RITMOS[k].def} kcal</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
        <div style={{ display: 'flex', gap: 10 }}>
          <LabeledNum label="Peso actual" suffix="kg" value={n.pesoActual} placeholder={eff.kg ? formatDecimal(eff.kg) : 'kg'} onChange={(v) => upd({ pesoActual: v })} />
          {!mant && <LabeledNum label="¿A qué peso quieres llegar?" suffix="kg" value={state.peso.objetivoKg || null} placeholder="kg" onChange={setObjetivo} />}
        </div>
      </Card>

      <Card style={{ marginBottom: 12 }}>
        <button type="button" aria-expanded={verDatos} onClick={() => setVerDatos(!verDatos)} className="tocable font-body" style={{ background: 'none', padding: 0, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ ...titulo, display: 'block' }}>Tus datos</span>
            <span className="num" style={{ display: 'block', color: T.muted, fontSize: 14, marginTop: 2 }}>{[eff.sexo === 'F' ? 'Mujer' : eff.sexo === 'M' ? 'Hombre' : null, eff.edad ? eff.edad + ' años' : null, eff.alturaCm ? eff.alturaCm + ' cm' : null, 'actividad ' + (ACTIVIDADES.find((a) => a[0] === eff.actividad) || ['', '—'])[1].toLowerCase().replace(/o$/, 'a')].filter(Boolean).join(', ')}</span>
          </span>
          <Icono n="abajo" size={18} style={{ color: T.muted, transform: verDatos ? 'rotate(180deg)' : 'none' }} />
        </button>
        {verDatos && (
          <div style={{ marginTop: 14 }}>
            <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
              <LabeledNum label="Edad" suffix="años" value={n.edad} placeholder={eff.edad ? String(eff.edad) : 'años'} onChange={(v) => upd({ edad: v })} />
              <LabeledNum label="Altura" suffix="cm" value={n.alturaCm} placeholder={eff.alturaCm ? String(eff.alturaCm) : 'cm'} onChange={(v) => upd({ alturaCm: v })} />
            </div>
            <Label>Sexo</Label>
            <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
              <Chip active={eff.sexo === 'M'} onClick={() => setSexo('M')}>Hombre</Chip>
              <Chip active={eff.sexo === 'F'} onClick={() => setSexo('F')}>Mujer</Chip>
            </div>
            <Label>Nivel de actividad</Label>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
              {ACTIVIDADES.map((a) => <Chip key={a[0]} active={eff.actividad === a[0]} onClick={() => upd({ actividad: a[0] })}>{a[1]}</Chip>)}
            </div>
            <LabeledNum label="% de grasa corporal (opcional)" suffix="%" value={n.grasaPct} placeholder={eff.grasaPct ? formatDecimal(eff.grasaPct) : '—'} onChange={(v) => upd({ grasaPct: v })} />
            <div className="font-body" style={{ color: T.dim, fontSize: 13, lineHeight: 1.45, marginTop: 6 }}>Si lo pones (y es creíble para tu sexo), uso Katch-McArdle, por masa magra: mejor para gente musculada.</div>
          </div>
        )}
      </Card>
      <AjusteRealCard plan={plan} />
    </div>
  );
}

export function MovilidadCard() {
  const { state, commit, showToast } = useGym();
  const editMode = state.meta.editMode;
  const mov = state.extras.movilidad;
  const upd = (patch, k) => commit((prev) => ({ ...prev, extras: { ...prev.extras, movilidad: { ...prev.extras.movilidad, ...patch } } }), { key: 'mov:' + k });
  return (
    <div style={{ marginBottom: 14 }}>
      <button type="button" onClick={() => { if (!Native.openUrl(mov.url)) showToast('El enlace del vídeo no es válido (tiene que empezar por https://)', 'warn'); }} className="tocable font-body" style={{ display: 'block', width: '100%', textAlign: 'left', padding: 0, background: 'none', border: 0 }}>
        <Banner src={IMG_PORTADAS.movilidad} alto={210} style={{ marginBottom: 0 }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 12 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div className="font-display" style={{ color: '#FFFFFF', fontWeight: 800, fontSize: 24, letterSpacing: '-0.025em', lineHeight: 1.15 }}>{mov.titulo}</div>
              <div style={{ color: safeUrl(mov.url) ? '#C9D6D2' : '#F5B54A', fontSize: 14.5, marginTop: 4, lineHeight: 1.4 }}>{safeUrl(mov.url) ? 'Para antes de entrenar o los días de descanso' : 'Enlace no válido: corrígelo en modo edición'}</div>
            </div>
            <span aria-label="Abrir vídeo" style={{ width: 58, height: 58, borderRadius: 999, flexShrink: 0, background: 'var(--ac)', color: '#06201B', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}><Icono n="play" size={26} relleno /></span>
          </div>
        </Banner>
      </button>
      {editMode && (
        <Card style={{ marginTop: 8 }}>
          <Label>Título del vídeo</Label>
          <TextField value={mov.titulo} onChange={(v) => upd({ titulo: v }, 't')} placeholder="ej. Rutina de movilidad matutina" />
          <Label style={{ marginTop: 10 }}>Enlace del vídeo</Label>
          <TextField value={mov.url} onChange={(v) => upd({ url: v }, 'u')} placeholder="https://www.youtube.com/…" />
        </Card>
      )}
    </div>
  );
}

/* Cada recurso de Más tiene su propia pantalla. El que está abierto se guarda en meta.recurso */
export const RECURSOS = { suplementos: ['Suplementos', SuplementosTab], unrm: ['1RM', UnRMTab], discos: ['Discos', DiscosTab], glosario: ['Glosario', GlosarioTab] };
export const recursoDe = (state) => (RECURSOS[state.meta.recurso] ? state.meta.recurso : 'suplementos');

export function ExtrasTab() {
  const { state } = useGym();
  const Pantalla = RECURSOS[recursoDe(state)][1];
  return <Pantalla />;
}
