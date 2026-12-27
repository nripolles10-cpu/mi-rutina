import React, { useState } from 'react';
import { Card, Chip, Label, Modal, useGym } from './ui.jsx';
import { Icono } from './Icono.jsx';
import { imagenEjercicio } from '../data/ejercicios.js';
import { catsDe } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { Native } from '../native/index.js';
import { fmt, stripAcc, uid } from '../utils/format.js';
import { IMG_OBJETOS, IMG_RECETAS, portadaCardio } from '../data/imagenes.js';
import { Foto } from './Foto.jsx';
import { effNutri, entryTotals } from '../utils/health.js';
import { recetasConLoQueTienes, sugerirParaFaltan, consejosDebiles, CARDIO_OBJETIVOS_SIN_IA, CARDIO_PRESETS, cardioPresetParaGuardar } from '../utils/sinIA.js';

const txtPeq = { color: T.muted, fontSize: 13, lineHeight: 1.5 };
const caja = { background: 'var(--caja2)', border: '1px solid var(--line)', borderRadius: 14, padding: 12 };

/* ---------- Imagen de una receta: tu foto, la de la app o un dibujo según el plato ---------- */

const DIBUJOS = [
  [/tortitas|pancake/, '🥞'], [/tostada|sandwich|bocadillo|tosta/, '🥪'], [/wrap|fajita|burrito|taco/, '🌯'], [/hamburguesa/, '🍔'], [/pizza/, '🍕'],
  [/batido|smoothie/, '🥤'], [/gachas|avena|porridge|overnight/, '🥣'], [/yogur|skyr|queso fresco|requeson|bowl de fruta/, '🍓'], [/tortilla|huevo|revuelto|claras/, '🍳'],
  [/gamba|langostino/, '🍤'], [/salmon|merluza|atun|bacalao|pescado|lubina|dorada/, '🐟'], [/pasta|macarron|espagueti|fideo/, '🍝'], [/curry|lenteja|garbanzo|alubia|crema|sopa|guiso|chili/, '🍲'],
  [/ternera|solomillo|cerdo|lomo/, '🥩'], [/pollo|pavo/, '🍗'], [/arroz|poke/, '🍚'], [/ensalada|tofu|verdura/, '🥗'], [/platano/, '🍌'], [/manzana/, '🍎'], [/nuez|nueces|almendra|cacahuete|frutos secos/, '🥜'],
];
const TONOS = [['#F5B54A', '#6E3A14'], ['#2DD4BF', '#0F4550'], ['#8B9BFF', '#2B2C66'], ['#FB7185', '#642039'], ['#A3E635', '#36541A'], ['#38BDF8', '#173F66']];
// Tu foto si la has hecho; si no, la que trae la app
export function useImagenReceta(id) {
  const { fotos } = useGym();
  const propia = fotos && fotos['rec_' + id];
  return propia ? Native.photoSrc(propia) : IMG_RECETAS[id] || null;
}

// La pequeña se amplía al tocarla; la ancha va en tarjetas que ya se tocan para abrir o elegir
export function FotoReceta({ receta, size = 52, radio = 14, ancha, llena }) {
  const src = useImagenReceta(receta.id);
  const caja = llena ? { width: '100%', height: '100%', display: 'block' } : ancha ? { width: '100%', aspectRatio: '4 / 3', display: 'block' } : { width: size, height: size, borderRadius: radio, flexShrink: 0 };
  if (src && !ancha && !llena) return <Foto src={src} titulo={receta.nombre} lazy style={caja} />;
  if (src) return <img src={src} alt="" loading="lazy" style={{ ...caja, objectFit: 'cover' }} />;
  const n = stripAcc(receta.nombre).toLowerCase();
  const dibujo = DIBUJOS.find((x) => x[0].test(n));
  if (!dibujo && IMG_OBJETOS.plato) return <img src={IMG_OBJETOS.plato} alt="" loading="lazy" style={{ ...caja, objectFit: 'cover' }} />;
  const d = dibujo ? dibujo[1] : '🍽️';
  const t = TONOS[Array.from(String(receta.id)).reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7) % TONOS.length];
  return <span aria-hidden="true" style={{ ...caja, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: ancha ? 58 : size * 0.52, lineHeight: 1, background: 'radial-gradient(circle at 30% 20%, ' + t[0] + '88, ' + t[1] + ' 78%)' }}>{d}</span>;
}

/* ---------- Fotos de tus platos (a mano, sin IA) ---------- */

export function useFotoComida(id) {
  const { fotos, setFoto, delFoto } = useGym();
  const src = id && fotos && fotos[id] ? Native.photoSrc(fotos[id]) : null;
  const poner = async (origen) => {
    try { const f = await Native.pickPhoto(origen); if (f) await setFoto(id, f); } catch (e) { /* cancelada */ }
  };
  return { src, poner, quitar: () => delFoto(id) };
}

export function FotoRecetaCabecera({ recetaId, nombre }) {
  const { src: propia, poner, quitar } = useFotoComida('rec_' + recetaId);
  const src = propia || IMG_RECETAS[recetaId] || null;
  const { askConfirm } = useGym();
  return (
    <div style={{ marginBottom: 12 }}>
      {src && <Foto src={src} titulo={nombre} alt="Foto del plato" style={{ width: '100%', maxHeight: 300, borderRadius: 16, display: 'block', marginBottom: 8 }} />}
      <div style={{ display: 'flex', gap: 8 }}>
        <button onClick={() => poner('camara')} className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13.5 }}>{propia ? 'Otra foto' : 'Hacer foto de mi plato'}</button>
        <button onClick={() => poner('galeria')} className="font-body btn btn-ghost" style={{ flex: propia ? 1 : 0.6, fontSize: 13.5 }}>Galería</button>
        {propia && <button onClick={() => askConfirm({ title: '¿Quitar la foto?', text: 'Se quita la foto de esta receta.', confirmLabel: 'Quitar', onConfirm: quitar })} className="font-body btn btn-danger" style={{ fontSize: 13.5, padding: '8px 10px' }} aria-label="Quitar foto"><Icono n="papelera" size={17} /></button>}
      </div>
    </div>
  );
}

export function FotoMini({ id, size }) {
  const { fotos } = useGym();
  const src = id && fotos && fotos[id] ? Native.photoSrc(fotos[id]) : null;
  if (!src) return null;
  const t = size || 46;
  return <Foto src={src} alt="Foto" style={{ width: t, height: t, borderRadius: 10, flexShrink: 0 }} />;
}

/* ---------- 1) Qué comer para cubrir lo que te falta hoy ---------- */

export function SugerenciasFaltan({ fecha }) {
  const { state, commit, showToast } = useGym();
  const { plan } = effNutri(state);
  const lista = (state.comida.diario || {})[fecha] || [];
  const tot = entryTotals(lista);
  const [ver, setVer] = useState(null);
  if (plan.falta) return null;
  const resta = { kcal: plan.kcal - tot.kcal, p: plan.protG - tot.p, c: plan.carbG - tot.c, g: plan.fatG - tot.g };
  // A primera hora faltan casi todas las calorías y las cantidades saldrían enormes: se abre a mano
  const abierto = ver === null ? tot.kcal >= plan.kcal * 0.5 : ver;
  const sugerencias = !abierto ? [] : sugerirParaFaltan(resta, 5);
  const anadir = (s) => {
    commit((prev) => ({ ...prev, comida: { ...prev.comida, diario: { ...prev.comida.diario, [fecha]: (prev.comida.diario[fecha] || []).concat([{ id: uid(), momento: 'snack', nombre: s.nombre + ' ' + s.gramos + ' g', kcal: s.kcal, p: s.p, c: s.c, g: s.g }]) } } }));
    showToast('Añadido al diario (snack) ✓');
  };
  const quedan = (k, v, u) => (v > 0 ? fmt(v, 0) + ' ' + u : '✓ cubierto');
  return (
    <Card style={{ marginBottom: 14 }}>
      <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13.5, marginBottom: 6 }}>Lo que te queda hoy</div>
      <div className="font-body" style={{ ...txtPeq, marginBottom: 10 }}>
        Kcal: <b style={{ color: T.text }}>{quedan('kcal', resta.kcal, 'kcal')}</b> · Proteína: <b style={{ color: T.text }}>{quedan('p', resta.p, 'g')}</b> · Hidratos: <b style={{ color: T.text }}>{quedan('c', resta.c, 'g')}</b> · Grasas: <b style={{ color: T.text }}>{quedan('g', resta.g, 'g')}</b>
      </div>
      {resta.kcal < 60 && <div className="font-body" style={txtPeq}>Ya llegas a tus calorías de hoy. Si necesitas algo, que sea ligero.</div>}
      {resta.kcal >= 60 && !abierto && <button onClick={() => setVer(true)} className="btn btn-ghost" style={{ width: '100%' }}>Ver qué puedo comer</button>}
      {resta.kcal >= 60 && abierto && !sugerencias.length && <div className="font-body" style={txtPeq}>No encuentro un alimento que encaje con lo que te queda. Apunta lo que comas a mano y ya verás.</div>}
      {sugerencias.map((s) => (
        <div key={s.nombre} style={{ ...caja, marginBottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
          <div style={{ minWidth: 0 }}>
            <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13 }}>{s.nombre} · {s.gramos} g</div>
            <div className="font-body" style={{ ...txtPeq, fontSize: 13 }}>{s.kcal} kcal · P {s.p} g · H {s.c} g · G {s.g} g</div>
          </div>
          <button onClick={() => anadir(s)} className="font-body btn btn-ghost" style={{ padding: '6px 10px', fontSize: 13, flexShrink: 0 }}>Añadir</button>
        </div>
      ))}
      {abierto && <div className="font-body" style={{ color: T.dim, fontSize: 13, marginTop: 4 }}>Sugerencias calculadas con la tabla de alimentos de la app. Las cantidades encajan con lo que te queda, sin pasarte.</div>}
    </Card>
  );
}

/* ---------- 2) Recetas con lo que tienes en casa ---------- */

export function RecetasEnCasa({ onVer }) {
  const { state } = useGym();
  const [texto, setTexto] = useState('');
  const res = recetasConLoQueTienes(state.comida.recetas, texto);
  return (
    <Card style={{ marginBottom: 12 }}>
      <Label>¿Qué tienes en casa?</Label>
      <textarea value={texto} onChange={(e) => setTexto(e.target.value)} rows={2} placeholder="Ej.: pollo, arroz, tomate, huevos" className="font-body inp" style={{ resize: 'vertical', marginBottom: 6 }} />
      <div className="font-body" style={{ ...txtPeq, fontSize: 13, marginBottom: 8 }}>Sepáralos con comas. Te busco recetas con lo que tengas y te digo qué te falta.</div>
      {texto.trim() && !res.length && <div className="font-body" style={txtPeq}>Ninguna receta encaja con eso. Prueba con otros ingredientes o crea la tuya.</div>}
      {res.map((x) => (
        <div key={x.receta.id} onClick={() => onVer && onVer(x.receta.id)} style={{ ...caja, marginBottom: 8, cursor: onVer ? 'pointer' : 'default' }}>
          <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13.5 }}>{x.receta.nombre}</div>
          <div className="font-body" style={{ color: '#5EE6A5', fontSize: 13, marginTop: 2 }}>Tienes {x.tienes.length} de {x.tienes.length + x.faltan.length} ingredientes ({x.pct} %)</div>
          {x.faltan.length > 0 && <div className="font-body" style={{ ...txtPeq, fontSize: 13, marginTop: 2 }}>Te falta: {x.faltan.join(', ')}</div>}
        </div>
      ))}
    </Card>
  );
}

/* ---------- 3) Consejos de Diana: solo para los puntos débiles, se actualizan solos ---------- */

export function ConsejosDianaCard() {
  const { state } = useGym();
  const lista = consejosDebiles(state, catsDe(state));
  if (!lista.length) return <Card style={{ marginBottom: 14 }}><div className="font-body" style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.5 }}>Marca un músculo como <b style={{ color: '#FF8A7A' }}>punto débil</b> y aquí verás qué hacer para mejorarlo. Si lo cambias, su consejo desaparece solo.</div></Card>;
  return (
    <div style={{ marginBottom: 14 }}>
      {lista.map((c) => (
        <Card key={c.id} testid={'consejo-' + c.id} style={{ marginBottom: 10 }}>
          <div className="font-body" style={{ color: T.text, fontWeight: 750, fontSize: 17 }}>{c.nombre}</div>
          <div className="font-body" style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.5, marginTop: 3 }}>{c.porQue}</div>
          {c.acciones.map((a, j) => <div key={j} className="font-body" style={{ display: 'flex', gap: 10, color: T.text, fontSize: 14.5, lineHeight: 1.45, marginTop: 10 }}><Icono n="check" size={18} grosor={2.4} style={{ color: '#5EE6A5', marginTop: 1 }} /><span>{a}</span></div>)}
          {c.ejercicios.length > 0 && (
            <>
              <div className="font-body" style={{ color: T.muted, fontWeight: 650, fontSize: 14, margin: '16px 0 8px' }}>Ejercicios que podrías probar</div>
              <div className="carril">
                {c.ejercicios.map((e) => {
                  const src = imagenEjercicio(null, { name: e.nombre });
                  return (
                    <div key={e.nombre} style={{ width: 148, flexShrink: 0, background: 'var(--caja2)', borderRadius: 18, overflow: 'hidden' }}>
                      {src ? <Foto src={src} titulo={e.nombre} brillo={1.25} lazy style={{ width: '100%', height: 104, display: 'block' }} /> : <span style={{ height: 104, display: 'flex', alignItems: 'center', justifyContent: 'center', color: c.color, background: c.color + '1C' }}><Icono n="pesa" size={34} /></span>}
                      <div style={{ padding: '9px 11px 12px' }}>
                        <div className="font-body" style={{ color: T.text, fontWeight: 650, fontSize: 14, lineHeight: 1.25 }}>{e.nombre}</div>
                        <div className="font-body num" style={{ color: T.muted, fontSize: 13, marginTop: 3, lineHeight: 1.3 }}>{e.pauta}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </Card>
      ))}
      <div className="font-body" style={{ color: T.dim, fontSize: 13.5, margin: '2px 4px' }}>Son recomendaciones: tú decides si las aplicas en tu rutina.</div>
    </div>
  );
}

/* ---------- 5) Cardio: elige un objetivo y te doy 5 tipos distintos ---------- */

export function CardioPresetsModal({ onClose }) {
  const { commit, showToast } = useGym();
  const [obj, setObj] = useState('grasa');
  const [anadidos, setAnadidos] = useState({});
  const anadir = (p, i) => {
    commit((prev) => ({ ...prev, cardio: (prev.cardio || []).concat([{ id: 'cardio_' + uid(), ...cardioPresetParaGuardar(p) }]) }));
    setAnadidos((x) => ({ ...x, [obj + i]: true }));
    showToast('Añadido a tu cardio ✓');
  };
  return (
    <Modal title="Tipos de cardio" onClose={onClose}>
      <Label>¿Para qué lo quieres?</Label>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 12 }}>
        {CARDIO_OBJETIVOS_SIN_IA.map((x) => <Chip key={x[0]} active={obj === x[0]} onClick={() => setObj(x[0])}>{x[1]}</Chip>)}
      </div>
      {CARDIO_PRESETS[obj].map((p, i) => (
        <Card key={p.nombre} style={{ marginBottom: 12 }}>
          {portadaCardio(p.modalidad + ' ' + p.nombre) && <img src={portadaCardio(p.modalidad + ' ' + p.nombre)} alt="" loading="lazy" style={{ display: 'block', width: 'calc(100% + 32px)', margin: '-16px -16px 12px', height: 120, objectFit: 'cover' }} />}
          <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 17 }}>{p.nombre}</div>
          <div className="font-body num" style={{ color: 'var(--ac)', fontWeight: 650, fontSize: 14.5, marginTop: 2 }}>{p.duracion} min, {p.frecuencia}</div>
          <div className="font-body" style={{ color: T.muted, fontSize: 14, margin: '2px 0 10px' }}>{p.modalidad}, {p.metodo}, {p.intensidad}</div>
          {p.detalle.map((x, j) => <div key={j} className="font-body" style={{ color: T.text, fontSize: 14.5, lineHeight: 1.45, display: 'flex', gap: 9, marginBottom: 4 }}><span className="num" style={{ color: 'var(--ac)', fontWeight: 700 }}>{j + 1}</span><span>{x}</span></div>)}
          <div className="font-body" style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, marginTop: 8, display: 'flex', gap: 8 }}><Icono n="reloj" size={18} style={{ flexShrink: 0 }} /><span>{p.cuando}</span></div>
          {anadidos[obj + i]
            ? <div className="font-body" style={{ color: '#5EE6A5', fontWeight: 650, fontSize: 14.5, marginTop: 12, textAlign: 'center' }}>Añadido a tu cardio ✓</div>
            : <button onClick={() => anadir(p, i)} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 12 }}>Añadir a mi cardio</button>}
        </Card>
      ))}
      <div className="font-body" style={{ color: T.dim, fontSize: 13 }}>Son propuestas fijas: ajusta el tiempo o las series a tu nivel.</div>
    </Modal>
  );
}
