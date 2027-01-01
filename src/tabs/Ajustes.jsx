import React, { useLayoutEffect, useRef, useState } from 'react';
import { Card, CheckRow, Chip, DescansoPicker, Interruptor, Label, LabeledNum, Modal, Stepper, SupRow, useGym } from '../components/ui.jsx';
import { Icono } from '../components/Icono.jsx';
import { useBackHandler } from '../native/back.js';
import { AutoAjustesCard, ComidaAutoCard, CopiaAutoCard, mayus } from '../components/AutoEntreno.jsx';
import { ConectarClaudeCard, estadoClaudeTexto } from '../components/ConectarClaude.jsx';
import { ACTIVIDADES } from '../data/catalog.js';
import { EJERCICIOS } from '../data/ejercicios.js';
import { ESCALAS_LETRA, T, TEMAS_COLOR } from '../data/theme.js';
import { Native, esIOS, esWebInstalada } from '../native/index.js';
import { RECOVERY_PREFIX, listRescueKeys } from '../state/storage.js';
import { toastResult } from '../utils/clipboard.js';
import { buildTxt } from '../utils/exportar.js';
import { buildXlsx, bytesToBase64, readXlsxRows } from '../utils/excel.js';
import { buildDocxBase64 } from '../utils/word.js';
import { PLANTILLA_CSV, parseCsv, rowsToRutina } from '../utils/importar.js';
import { buildDefaultData } from '../utils/defaults.js';
import { pesoActualDe } from '../utils/peso.js';
import { fmt, fmtDateLong, fromYmd, mondayOf as lunesDe, ymd } from '../utils/format.js';
import { DIAS_SIN_COPIA, diasDesde } from '../utils/copias.js';
import { leerCopiaJson } from '../utils/copiaJson.js';
import { semanaDescarga } from '../utils/entreno.js';
import { autoDe } from '../utils/auto.js';
import { gimnasioDe, hayGimnasios, nombreGim, normalizarGimnasios } from '../utils/gimnasios.js';
import { SelectorGim } from '../components/Gimnasios.jsx';
import { comidaAutoDe } from '../utils/comidaAuto.js';
import { textoDescanso } from '../utils/descanso.js';
import { calcCalorias, estimaGrasaCorporal } from '../utils/health.js';
import { buildShareObject, decodeShare, describeShare, encodeShare } from '../utils/share.js';

/* global __VERSION__ */
const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : null; // la misma que lleva el nombre de la APK

/* =========================================================================
   AJUSTES: datos personales, compartir / importar / copia de seguridad, exportar y restablecer
   ========================================================================= */

export function FormularioCard({ onDone }) {
  const { state, guardarFormulario } = useGym();
  const f0 = state.formulario;
  const [nombre, setNombre] = useState(f0.nombre || '');
  const [edad, setEdad] = useState(f0.edad);
  const [sexo, setSexo] = useState(f0.sexo || 'M');
  const [alturaCm, setAlturaCm] = useState(f0.alturaCm);
  const [pesoInicialKg, setPesoInicialKg] = useState(pesoActualDe(state));
  const [grasaPct, setGrasaPct] = useState(f0.grasaPct);
  const [actividad, setActividad] = useState(f0.actividad || 'intenso');
  const [objetivoPesoKg, setObjetivoPesoKg] = useState(f0.objetivoPesoKg);
  const [objetivoPasosDiarios, setObjetivoPasosDiarios] = useState(f0.objetivoPasosDiarios || 10000);

  const draft = { nombre: nombre.trim(), edad, sexo, alturaCm, pesoInicialKg, grasaPct, actividad, objetivoPesoKg, objetivoPasosDiarios };
  const cals = calcCalorias(draft);
  const grasa = estimaGrasaCorporal(draft);

  return (
    <Card style={{ marginBottom: 18 }}>
      <Label>Tu nombre</Label>
      <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Escribe tu nombre" className="font-body inp" style={{ marginBottom: 12 }} />
      <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
        <LabeledNum label="Edad" value={edad} onChange={(v) => setEdad(v === null ? null : Math.round(v))} />
        <div style={{ flex: 1 }}>
          <Label>Sexo</Label>
          <div style={{ display: 'flex', gap: 6 }}>
            <Chip active={sexo === 'M'} onClick={() => setSexo('M')}>Hombre</Chip>
            <Chip active={sexo === 'F'} onClick={() => setSexo('F')}>Mujer</Chip>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
        <LabeledNum label="Altura (cm)" value={alturaCm} onChange={setAlturaCm} />
        <LabeledNum label="Peso actual (kg)" value={pesoInicialKg} onChange={setPesoInicialKg} />
      </div>
      <LabeledNum label="% de grasa corporal (opcional)" suffix="%" value={grasaPct} onChange={setGrasaPct} />
      <div style={{ margin: '12px 0' }}>
        <Label>Nivel de actividad</Label>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {ACTIVIDADES.map((a) => <Chip key={a[0]} active={actividad === a[0]} onClick={() => setActividad(a[0])}>{a[1]}</Chip>)}
        </div>
      </div>
      <div style={{ display: 'flex', gap: 10, marginBottom: 16, alignItems: 'flex-end' }}>
        <LabeledNum label="¿A qué peso quieres llegar? (kg)" value={objetivoPesoKg} onChange={setObjetivoPesoKg} placeholder="ej. 80" />
        <LabeledNum label="Pasos al día (referencia)" value={objetivoPasosDiarios} onChange={(v) => setObjetivoPasosDiarios(v === null ? null : Math.round(v))} />
      </div>
      {cals && (
        <div style={{ marginBottom: 16 }}>
          <div className="font-body" style={{ color: T.dim, fontSize: 13, marginBottom: 4 }}>Estimaciones orientativas ({cals.metodo})</div>
          <SupRow label="Mantener peso" value={cals.mantener + ' kcal/día'} />
          <SupRow label="Subir de peso" value={cals.subir + ' kcal/día'} />
          <SupRow label="Bajar de peso" value={cals.bajar + ' kcal/día'} highlight />
          {grasa !== null && <SupRow label="Grasa corporal estimada" value={'~' + fmt(grasa, 1) + ' %'} />}
        </div>
      )}
      <button onClick={() => { guardarFormulario(draft); if (onDone) onDone(); }} className="font-body btn btn-primary" style={{ width: '100%', padding: '14px', fontSize: 14 }}>Guardar cambios</button>
    </Card>
  );
}

// Un botón grande con su explicación
function Accion({ icono, titulo, texto, onClick }) {
  return (
    <button type="button" onClick={onClick} className="tocable card font-body" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: 14, marginBottom: 10, width: '100%', textAlign: 'left' }}>
      <span aria-hidden="true" style={{ width: 44, height: 44, borderRadius: 14, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(var(--ac-rgb),0.15)', color: 'var(--ac)' }}><Icono n={icono} size={22} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', color: T.text, fontWeight: 650, fontSize: 16, lineHeight: 1.3 }}>{titulo}</span>
        <span style={{ display: 'block', color: T.muted, fontSize: 14, lineHeight: 1.4, marginTop: 2 }}>{texto}</span>
      </span>
      <Icono n="chevron" size={18} style={{ color: T.muted }} />
    </button>
  );
}

const Correcto = ({ children }) => <div className="font-body" style={{ color: '#5EE6A5', fontWeight: 700, fontSize: 15, marginBottom: 6, display: 'flex', alignItems: 'center', gap: 8 }}><Icono n="check" size={18} grosor={2.6} />{children}</div>;
const Fallo = ({ children }) => <div className="font-body" style={{ marginTop: 12, color: '#FF8A7A', fontSize: 14, lineHeight: 1.5, padding: '12px 14px', borderRadius: 16, background: 'rgba(255,138,122,0.12)', display: 'flex', gap: 10 }}><Icono n="info" size={19} style={{ flexShrink: 0, marginTop: 1 }} /><span>{children}</span></div>;

/* ---------- Generar un código para compartir o guardar ---------- */

export function CodeModal({ modo, onClose }) {
  const { state, fotos, showToast, setPreferencia } = useGym();
  const backup = modo === 'backup';
  // Fecha de la última copia de seguridad (para el recordatorio de la versión web)
  const marcarCopia = (ok) => { if (backup && ok && setPreferencia) setPreferencia({ ultimaCopia: new Date().toISOString(), avisoCopiaHasta: null }); return ok; };
  const [op, setOp] = useState({ historial: false, peso: false, recetas: false, nutricion: false, fotos: false });
  const [code, setCode] = useState(null);
  const tog = (k) => { setOp({ ...op, [k]: !op[k] }); setCode(null); };
  const items = [['historial', 'Historial de ejercicios'], ['peso', 'Peso corporal'], ['recetas', 'Recetas'], ['nutricion', 'Nutrición (calculadora, tus datos y planificador)']];
  const [generando, setGenerando] = useState(false);
  const generar = async () => {
    const o = backup ? { historial: true, peso: true, recetas: true, nutricion: true, todo: true, fotos: op.fotos } : op;
    setGenerando(true);
    try {
      // En el móvil las fotos están en archivos: se leen para meterlas en el código
      const fotosCodigo = o.fotos ? await Native.photosAsDataUrls(fotos, 500) : null;
      setCode(encodeShare(buildShareObject(state, o, fotosCodigo)));
    } finally { setGenerando(false); }
  };
  const titulo = backup ? 'Copia de seguridad de mi rutina' : 'Mi rutina';
  return (
    <Modal title={backup ? 'Copia de seguridad' : 'Compartir mi rutina'} onClose={onClose}>
      <Card>
        <div className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.5, marginBottom: 12 }}>
          {backup ? 'Genera un código con TODO lo que hay en la app (rutina, historial, peso, recetas, nutrición, diana, diario, agua…). Con él puedes pasar la app a otro móvil sin perder nada.'
            : 'Se compartirá siempre tu rutina (días, ejercicios, series, pesos, objetivos y notas). Marca lo que quieras añadir:'}
        </div>
        {!backup && items.map((it) => <CheckRow key={it[0]} on={op[it[0]]} onClick={() => tog(it[0])}>{it[1]}</CheckRow>)}
        <CheckRow on={op.fotos} onClick={() => tog('fotos')}>Incluir las fotos de los ejercicios (el código será mucho más largo)</CheckRow>
        <button disabled={generando} onClick={generar} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 12 }}>{generando ? 'Generando…' : 'Generar código'}</button>
      </Card>
      {code && (
        <Card style={{ marginTop: 12 }}>
          <div className="font-body" style={{ color: T.muted, fontSize: 13, marginBottom: 6 }}>{fmt(code.length, 0)} caracteres. Toca el texto para seleccionarlo.</div>
          <textarea readOnly value={code} rows={6} onFocus={(e) => e.target.select()} onClick={(e) => e.target.select()} className="font-body inp" style={{ fontSize: 13, wordBreak: 'break-all' }} />
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button onClick={async () => toastResult(showToast, marcarCopia(await Native.copiar(code)), 'Código copiado ✓', 'Selecciona el texto y cópialo a mano')} className="font-body btn btn-ghost" style={{ flex: 1 }}><Icono n="copiar" size={18} />Copiar</button>
            <button onClick={async () => { if (!marcarCopia(await Native.share({ title: titulo, text: code }))) showToast('No se pudo compartir: copia el código a mano', 'warn'); }} className="font-body btn btn-primary" style={{ flex: 1 }}><Icono n="enviar" size={18} />Enviar</button>
          </div>
          <button onClick={async () => toastResult(showToast, marcarCopia(await Native.saveFile(backup ? 'copia_seguridad_rutina.txt' : 'mi_rutina_codigo.txt', code, 'text/plain;charset=utf-8')), 'Archivo preparado ✓', 'No se pudo guardar el archivo')} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 8, fontSize: 13.5 }}>Guardar en un archivo de texto</button>
        </Card>
      )}
    </Modal>
  );
}

/* ---------- Importar un código ---------- */

export function ImportModal({ onClose }) {
  const { state, importObj, askConfirm } = useGym();
  const [txt, setTxt] = useState('');
  const [res, setRes] = useState(null);
  const [modo, setModo] = useState('rutina');
  const [gym, setGym] = useState(() => gimnasioDe(state, ymd(new Date())));
  // Con dos gimnasios, una rutina suelta se pone en el que elijas y el otro no se toca
  const suelta = modo === 'rutina' && hayGimnasios(state) && !!res && res.ok && !normalizarGimnasios(res.obj.gimnasios);
  const aplicar = () => {
    const o = res.obj;
    const aviso = modo === 'rutina'
      ? (suelta ? 'Se reemplazará la rutina de ' + nombreGim(state, gym) + ' (la otra no se toca) por la' : 'Se reemplazarán tus días y ejercicios actuales por los') + ' del código (' + o.rutina.days.length + ' días). Conservarás el historial de los ejercicios que coincidan. Todo lo demás (peso, recetas, diario…) no se toca.\n\nAntes de cambiar nada se guarda una copia automática para poder volver atrás.'
      : 'Se reemplazará con lo que trae el código: rutina' + (describeShare(o).length > 1 ? ', ' + describeShare(o).slice(1).join(', ').toLowerCase() : '') + '. Lo que el código no trae no se toca.\n\nAntes de cambiar nada se guarda una copia automática para poder volver atrás.';
    askConfirm({ title: '¿Importar este código?', text: aviso, confirmLabel: 'Importar', danger: false, onConfirm: () => { importObj(o, modo, gym); onClose(); } });
  };
  return (
    <Modal title="Importar o restaurar" onClose={onClose}>
      <Card>
        <div className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.5, marginBottom: 10 }}>Pega aquí el código que te han enviado o tu copia de seguridad (empieza por GYMR1.):</div>
        <textarea value={txt} onChange={(e) => { setTxt(e.target.value); setRes(null); }} rows={6} placeholder="GYMR1.…" className="font-body inp" style={{ fontSize: 13, wordBreak: 'break-all' }} />
        <button disabled={!txt.trim()} onClick={() => setRes(decodeShare(txt))} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 10 }}>Comprobar código</button>
      </Card>
      {res && !res.ok && <Fallo>{res.error}</Fallo>}
      {res && res.ok && (
        <Card style={{ marginTop: 12 }}>
          <Correcto>Código válido{res.obj.nombre ? ', de ' + res.obj.nombre : ''}</Correcto>
          {describeShare(res.obj).map((d, i) => <div key={i} className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.6 }}>• {d}</div>)}
          <Label style={{ marginTop: 14 }}>¿Qué quieres importar?</Label>
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <Chip active={modo === 'rutina'} onClick={() => setModo('rutina')}>Solo la rutina (días y ejercicios)</Chip>
            <Chip active={modo === 'todo'} onClick={() => setModo('todo')}>Reemplazar todo lo que trae</Chip>
          </div>
          {suelta && <><Label style={{ marginTop: 14 }}>¿En qué gimnasio?</Label><SelectorGim valor={gym} onChange={setGym} style={{ background: 'var(--caja2)' }} /></>}
          <button onClick={aplicar} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 14 }}>Importar…</button>
          <div className="font-body" style={{ color: T.dim, fontSize: 13, marginTop: 8 }}>Te pediré confirmación antes de cambiar nada.</div>
        </Card>
      )}
    </Modal>
  );
}

/* ---------- Exportar a archivo ---------- */

// build: función (puede ser asíncrona) que devuelve { text, base64 } con el contenido del archivo
export function ExportRow({ titulo, ext, color = 'var(--ac)', desc, filename, mime, build }) {
  const { showToast } = useGym();
  const [ocupado, setOcupado] = useState(false);
  const run = async (compartir) => {
    if (ocupado) return;
    setOcupado(true);
    try {
      const out = await build();
      const ok = compartir
        ? await Native.share({ title: 'Mi rutina', text: out.text, filename, mime, base64: !!out.base64 })
        : await Native.saveFile(filename, out.text, mime, !!out.base64);
      toastResult(showToast, ok, compartir ? 'Listo para compartir ✓' : 'Archivo preparado ✓', compartir ? 'No se pudo compartir' : 'No se pudo guardar el archivo');
    } catch (e) {
      showToast('No se pudo crear el archivo: ' + String((e && e.message) || e), 'warn');
    } finally { setOcupado(false); }
  };
  return (
    <Card style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', gap: 14, alignItems: 'flex-start', marginBottom: 12 }}>
        <span className="font-body" aria-hidden="true" style={{ width: 52, height: 60, borderRadius: 14, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--caja2)', color, fontWeight: 750, fontSize: 14 }}>{ext}</span>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 17 }}>{titulo}</div>
          <div className="font-body" style={{ color: T.muted, fontSize: 14, lineHeight: 1.45, marginTop: 2 }}>{desc}</div>
        </div>
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button disabled={ocupado} onClick={() => run(false)} className="font-body btn btn-ghost" style={{ flex: 1 }}><Icono n="descargar" size={18} />Descargar</button>
        <button disabled={ocupado} onClick={() => run(true)} className="font-body btn btn-primary" style={{ flex: 1 }}><Icono n="enviar" size={18} />Compartir</button>
      </div>
    </Card>
  );
}

/* ---------- Restaurar la copia completa en JSON ---------- */

export function RestaurarJsonRow() {
  const { restaurarCopiaJson, askConfirm, showToast } = useGym();
  const ref = useRef(null);
  const leer = async (f) => {
    if (!f) return;
    let texto;
    try { texto = await f.text(); } catch (e) { showToast('No se pudo leer el archivo', 'warn'); return; }
    const r = leerCopiaJson(texto);
    if (!r.ok) { showToast(r.error, 'warn'); return; }
    askConfirm({
      title: '¿Restaurar esta copia?',
      text: 'Se reemplazará todo lo que hay ahora por lo de la copia (rutina, historial, peso, medidas, diario…). Antes se guarda una copia automática de lo actual, a la que puedes volver con «Volver al estado anterior». ' + (r.fotos ? 'También se recuperan las ' + Object.keys(r.fotos).length + ' fotos de la copia.' : 'Esta copia no lleva fotos: las que tienes no se tocan.'),
      confirmLabel: 'Restaurar', danger: false,
      onConfirm: () => restaurarCopiaJson(r.state, r.fotos),
    });
  };
  return (
    <>
      <Accion icono="copia" titulo="Restaurar copia completa (JSON)" texto="El archivo que guarda la copia automática" onClick={() => ref.current && ref.current.click()} />
      <input ref={ref} type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={(e) => { leer(e.target.files && e.target.files[0]); e.target.value = ''; }} />
    </>
  );
}

/* ---------- Importar una rutina desde CSV o Excel ---------- */

export function ImportarArchivoModal({ onClose }) {
  const { state, importObj, askConfirm, showToast } = useGym();
  const [txt, setTxt] = useState('');
  const [res, setRes] = useState(null);
  const [nombreArchivo, setNombreArchivo] = useState('');
  const [gym, setGym] = useState(() => gimnasioDe(state, ymd(new Date())));
  const [filas, setFilas] = useState(null);
  const comprobarFilas = (rows, g) => { setFilas(rows); setRes(rowsToRutina(rows, state, g || gym)); };
  const suelta = hayGimnasios(state) && !!res && res.ok && !res.obj.gimnasios;
  const leerArchivo = async (f) => {
    setNombreArchivo(f.name);
    try {
      if (/\.xlsx$/i.test(f.name)) comprobarFilas(readXlsxRows(new Uint8Array(await f.arrayBuffer())));
      else { const t = await f.text(); setTxt(t); comprobarFilas(parseCsv(t)); }
    } catch (e) { setRes({ ok: false, error: String((e && e.message) || e) }); }
  };
  const elegirArchivo = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.csv,.txt,.xlsx,text/csv,text/plain,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
    input.style.display = 'none';
    input.setAttribute('data-testid', 'importar-archivo');
    document.body.appendChild(input);
    input.addEventListener('change', () => {
      const f = input.files && input.files[0];
      if (input.parentNode) input.parentNode.removeChild(input);
      if (f) leerArchivo(f);
    });
    input.click();
  };
  const importar = () => askConfirm({
    title: '¿Importar esta rutina?',
    text: (suelta ? 'Se reemplazará la rutina de ' + nombreGim(state, gym) + ' (la otra no se toca) por la' : 'Se reemplazarán tus días y ejercicios por los') + ' del archivo (' + res.resumen + '). Los ejercicios que se llamen igual que los tuyos conservan su historial. Tu peso, comidas y demás datos no se tocan.\n\nAntes de cambiar nada se guarda una copia para poder volver atrás.',
    confirmLabel: 'Importar', danger: false,
    onConfirm: () => { importObj(res.obj, 'rutina', gym); onClose(); },
  });
  return (
    <Modal title="Importar desde Excel o CSV" onClose={onClose}>
      <Card>
        <div className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.5, marginBottom: 10 }}>
          Elige un archivo <b style={{ color: T.text }}>.xlsx</b> o <b style={{ color: T.text }}>.csv</b> con una fila por serie, o pega aquí el contenido del CSV. Las columnas son las mismas que al exportar; solo <b style={{ color: T.text }}>Dia</b> y <b style={{ color: T.text }}>Ejercicio</b> son obligatorias.
        </div>
        <button onClick={elegirArchivo} className="font-body btn btn-primary" style={{ width: '100%' }}>Elegir archivo (.xlsx o .csv)</button>
        {nombreArchivo && <div className="font-body" style={{ color: T.dim, fontSize: 13, marginTop: 6 }}>{'Archivo: ' + nombreArchivo}</div>}
        <Label style={{ marginTop: 12 }}>O pega el CSV</Label>
        <textarea value={txt} onChange={(e) => { setTxt(e.target.value); setRes(null); setNombreArchivo(''); }} rows={6} placeholder="Dia;Equipo;Ejercicio;Musculo;Serie;Tipo;Repeticiones;Peso_kg…" className="font-body inp" style={{ fontSize: 13 }} />
        <button disabled={!txt.trim()} onClick={() => comprobarFilas(parseCsv(txt))} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 8 }}>Comprobar CSV pegado</button>
      </Card>
      {res && !res.ok && <Fallo>{res.error}</Fallo>}
      {res && res.ok && (
        <Card style={{ marginTop: 12 }}>
          <Correcto>{'Rutina leída: ' + res.resumen}</Correcto>
          {res.obj.rutina.days.map((d) => <div key={d.id} className="font-body" style={{ color: T.muted, fontSize: 13.5, lineHeight: 1.6 }}>{'• ' + d.label + ' (' + d.ids.length + ' ejercicios)' + (d.gym ? ' · ' + (res.obj.gimnasios.find((g) => g.id === d.gym) || {}).nombre : '')}</div>)}
          {res.avisos.length > 0 && (
            <div className="font-body" style={{ color: '#FDE68A', fontSize: 13, lineHeight: 1.5, marginTop: 8 }}>
              {res.avisos.slice(0, 8).map((a, i) => <div key={i}>{'• ' + a}</div>)}
              {res.avisos.length > 8 && <div>{'…y ' + (res.avisos.length - 8) + ' avisos más.'}</div>}
            </div>
          )}
          {suelta && <><Label style={{ marginTop: 14 }}>¿En qué gimnasio?</Label><SelectorGim valor={gym} onChange={(g) => { setGym(g); comprobarFilas(filas, g); }} style={{ background: 'var(--caja2)' }} /></>}
          <button onClick={importar} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 12 }}>Importar…</button>
        </Card>
      )}
      <Card style={{ marginTop: 12 }}>
        <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13, marginBottom: 6 }}>Plantilla de ejemplo</div>
        <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.5, marginBottom: 8 }}>
          Tipos de serie: top set, back-off, rest-pause, dropset, calentamiento. En rest-pause pon las repeticiones de cada tanda separadas por « · » o «/» (8 · 4 · 3). En dropset, las repeticiones y los pesos de cada descenso igual (10 · 8 y 30 · 22,5).
        </div>
        <pre className="font-body" style={{ margin: 0, padding: 10, borderRadius: 10, background: 'var(--caja2)', border: '1px solid var(--line)', color: '#D5E2DE', fontSize: 13, lineHeight: 1.5, whiteSpace: 'pre', overflowX: 'auto' }} data-testid="plantilla-csv">{PLANTILLA_CSV.replace(/^\uFEFF/, '')}</pre>
        <button onClick={async () => toastResult(showToast, await Native.saveFile('plantilla_rutina.csv', PLANTILLA_CSV, 'text/csv;charset=utf-8'), 'Plantilla preparada ✓', 'No se pudo guardar la plantilla')} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 8, fontSize: 13.5 }}>Descargar plantilla (.csv)</button>
      </Card>
    </Modal>
  );
}

/* ---------- Datos por defecto para amigos ---------- */

export function DatosAmigosCard() {
  const { state, showToast } = useGym();
  const [recetas, setRecetas] = useState(true);
  const generar = async () => {
    const json = JSON.stringify(buildDefaultData(state, { recetas }), null, 2) + '\n';
    toastResult(showToast, await Native.saveFile('defaultData.json', json, 'application/json;charset=utf-8'), 'defaultData.json preparado ✓', 'No se pudo crear el archivo');
  };
  return (
    <Card style={{ marginBottom: 18 }}>
      <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.5, marginBottom: 8 }}>
        Crea el archivo <b style={{ color: T.text }}>defaultData.json</b> con tu rutina actual: es lo que verán tus amigos la primera vez que abran la APK. Solo lleva la rutina, el cardio, los suplementos y, si quieres, las recetas. <b style={{ color: T.text }}>Nunca</b> tu peso, tu diario ni tus datos personales.
      </div>
      <CheckRow on={recetas} onClick={() => setRecetas(!recetas)}>Incluir las recetas</CheckRow>
      <button onClick={generar} className="font-body btn btn-primary" style={{ width: '100%', marginTop: 8 }}>Crear defaultData.json</button>
      <div className="font-body" style={{ color: T.dim, fontSize: 13, lineHeight: 1.5, marginTop: 8 }}>
        Después súbelo a GitHub en src/data/defaultData.json (sustituyendo el que hay) y la siguiente APK que se compile ya lo llevará. Los pasos están en la guía (GUIA.md).
      </div>
    </Card>
  );
}

/* ---------- Pantalla encendida y avisos del descanso ---------- */

const FABRICANTES = [
  ['Xiaomi / Redmi / POCO (MIUI, HyperOS)', 'Ajustes → Apps → Gestionar apps → Mi Rutina → Ahorro de batería → Sin restricciones. Activa también «Inicio automático».'],
  ['Samsung (One UI)', 'Ajustes → Apps → Mi Rutina → Batería → Sin restricciones. Comprueba también que no esté en Ajustes → Batería → Límites de uso en segundo plano («Apps en suspensión»).'],
  ['Huawei / Honor (EMUI)', 'Ajustes → Batería → Inicio de aplicaciones → Mi Rutina → desactiva «Gestionar automáticamente» y deja activadas las tres opciones.'],
  ['OnePlus / OPPO / realme (OxygenOS, ColorOS)', 'Ajustes → Batería → Optimización de batería → Mi Rutina → No optimizar. En OPPO y realme, activa también «Permitir actividad en segundo plano».'],
  ['Google Pixel y Android sin capa', 'Ajustes → Apps → Mi Rutina → Batería → Sin restricciones (normalmente no hace falta).'],
];

export function PantallaAvisosCard() {
  const { state, setPreferencia, showToast } = useGym();
  const [estado, setEstado] = useState(null);
  const [verFab, setVerFab] = useState(false);
  const on = !!(state.preferencias && state.preferencias.pantallaEncendida);
  const nativo = Native.isNative();
  const comprobar = async () => setEstado(await Native.notificationStatus());
  const probar = async () => {
    const r = await Native.scheduleNotification({ id: 1002, title: 'Prueba de aviso', body: 'Si ves esto con la pantalla bloqueada, los avisos del descanso funcionan.', at: Date.now() + 10000 });
    await comprobar();
    if (r.ok) showToast('Aviso de prueba en 10 s: bloquea la pantalla y espera', undefined, 6000);
    else if (r.motivo === 'permiso') showToast('Sin permiso de notificaciones. Actívalo en Ajustes del móvil → Apps → Mi Rutina → Notificaciones.', 'warn', 8000);
    else showToast('No se pudo programar el aviso', 'warn');
  };
  const txtPermiso = !estado ? '—' : estado.permiso === 'granted' ? 'Concedido' : estado.permiso === 'denied' ? 'Denegado' : 'Sin pedir todavía';
  const txtExacto = !estado || estado.exacto === null ? '—' : estado.exacto === 'granted' ? 'Puntuales' : 'Pueden retrasarse';
  return (
    <Card style={{ marginBottom: 18 }}>
      <Interruptor primero on={on} onClick={() => setPreferencia({ pantallaEncendida: !on })} titulo="Mantener la pantalla encendida mientras uses la app">Útil durante el entreno. Gasta algo más de batería y deja de aplicarse al salir de la app.</Interruptor>
      <div className="font-body" style={{ color: T.text, fontWeight: 650, fontSize: 15.5, margin: '14px 0 4px', borderTop: '1px solid var(--line)', paddingTop: 14 }}>Avisos del descanso</div>
      <button onClick={() => { Native.unlockAudio(); Native.beep(); Native.vibrate(200); }} className="font-body btn btn-ghost" style={{ width: '100%', margin: '6px 0 12px' }}><Icono n="aviso" size={18} />Escuchar el sonido</button>
      {!nativo ? (
        <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.5 }}>{esIOS() ? 'En iPhone (versión web) el aviso del descanso solo suena con la app abierta: iOS no deja programar avisos a una web.' : 'Los avisos con la pantalla bloqueada o la app cerrada funcionan en la app instalada en el móvil (Android).'}</div>
      ) : (
        <div>
          <SupRow label="Permiso de notificaciones" value={txtPermiso} />
          <SupRow label="Avisos exactos" value={txtExacto} />
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <button onClick={comprobar} className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13 }}>Comprobar</button>
            <button onClick={probar} className="font-body btn btn-primary" style={{ flex: 1, fontSize: 13 }}>Probar aviso (10 s)</button>
          </div>
          <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.5, marginTop: 10 }}>
            Si el permiso está denegado: Ajustes del móvil → Apps → Mi Rutina → Notificaciones → actívalas, incluido el canal «Descanso entre series».
          </div>
        </div>
      )}
      <button onClick={() => setVerFab(!verFab)} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 10, fontSize: 13 }}>{verFab ? 'Ocultar' : 'Si el aviso no suena con la app cerrada'}</button>
      {verFab && (
        <div style={{ marginTop: 8 }}>
          <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.5, marginBottom: 6 }}>Algunas marcas cierran las apps en segundo plano para ahorrar batería, y los avisos llegan tarde o no llegan. Quita Mi Rutina del ahorro de batería (los nombres cambian un poco según el modelo):</div>
          {FABRICANTES.map((f) => (
            <div key={f[0]} style={{ padding: '7px 0', borderTop: '1px solid var(--line)' }}>
              <div className="font-body" style={{ color: T.text, fontWeight: 700, fontSize: 13.5 }}>{f[0]}</div>
              <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.5 }}>{f[1]}</div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}


/* ---------- Apariencia: tema de color y tamaño de letra ---------- */
export function AparienciaCard() {
  const { state, setPreferencia } = useGym();
  const p = state.preferencias || {};
  return (
    <Card style={{ marginBottom: 18 }}>
      <Label>Color de la app</Label>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        {Object.keys(TEMAS_COLOR).map((k) => (
          <Chip key={k} active={(p.tema || 'cian') === k} accent={TEMAS_COLOR[k].ac} onClick={() => setPreferencia({ tema: k })}>
            <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 999, background: 'linear-gradient(135deg, ' + TEMAS_COLOR[k].ac + ', ' + TEMAS_COLOR[k].ac2 + ')', marginRight: 6 }} />{TEMAS_COLOR[k].nombre}
          </Chip>
        ))}
      </div>
      <Label>Tamaño de la letra</Label>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {Object.keys(ESCALAS_LETRA).map((k) => <Chip key={k} active={(p.letra || 'normal') === k} onClick={() => setPreferencia({ letra: k })}>{ESCALAS_LETRA[k][0]}</Chip>)}
      </div>
      <div className="font-body" style={{ color: T.dim, fontSize: 13, marginTop: 8, lineHeight: 1.5 }}>El tamaño cambia toda la pantalla a la vez (textos y botones), para que nada se descoloque. Los colores de los músculos, de los tipos de serie y de fuerte/débil no cambian.</div>
    </Card>
  );
}

/* ---------- Entreno: descanso, objetivo semanal y semana de descarga ---------- */
export function EntrenoAjustesCard() {
  const { state, setPreferencia } = useGym();
  const p = state.preferencias || {};
  const ds = p.descarga || { activa: false, cadaSemanas: 6, inicio: null };
  const info = semanaDescarga(ds, new Date());
  const setDescarga = (patch) => setPreferencia({ descarga: { ...ds, ...patch } });
  return (
    <Card style={{ marginBottom: 18 }}>
      <Label>Descanso que propone el modo entreno en vivo</Label>
      <DescansoPicker value={p.descanso || 90} onChange={(v) => setPreferencia({ descanso: v })} />
      <Label style={{ marginTop: 14 }}>Días de entreno por semana (para la racha)</Label>
      <Stepper value={p.objetivoDiasSemana || 3} onChange={(v) => setPreferencia({ objetivoDiasSemana: v })} min={1} max={7} step={1} suffix="días" />
      <div style={{ marginTop: 14 }}>
        <Interruptor on={!!ds.activa} onClick={() => setDescarga(ds.activa ? { activa: false } : { activa: true, inicio: ds.inicio || ymd(lunesDe(new Date())) })} titulo="Avisarme de la semana de descarga">Una semana más suave cada cierto tiempo, para recuperar.</Interruptor>
      </div>
      {ds.activa && (
        <div style={{ marginTop: 8 }}>
          <Label>Cada cuántas semanas (la última del ciclo es la de descarga)</Label>
          <Stepper value={ds.cadaSemanas || 6} onChange={(v) => setDescarga({ cadaSemanas: v })} min={3} max={12} step={1} suffix="sem." />
          <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.5, marginTop: 8 }}>
            {info.es ? 'Esta semana es de descarga.' : info.semanaDelCiclo ? 'Vas por la semana ' + info.semanaDelCiclo + ' de ' + info.cadaSemanas + '. La próxima descarga empieza el lunes ' + fromYmd(info.proxima).toLocaleDateString('es-ES', { day: 'numeric', month: 'long' }) + '.' : 'El ciclo aún no ha empezado.'}
          </div>
          <button onClick={() => setDescarga({ inicio: ymd(lunesDe(new Date())) })} className="font-body btn btn-ghost" style={{ marginTop: 8, padding: '7px 10px', fontSize: 13 }}>Empezar el ciclo esta semana</button>
        </div>
      )}
    </Card>
  );
}

/* ---------- Recordatorios de entrenamiento (notificaciones locales) ---------- */
const DIAS_SEMANA_CORTOS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export function RecordatoriosCard() {
  const { state, programarRecordatorios } = useGym();
  const r = (state.preferencias && state.preferencias.recordatorios) || { activos: false, dias: [0, 2, 4], hora: '18:00', ids: [] };
  const [dias, setDias] = useState(r.dias);
  const [hora, setHora] = useState(r.hora);
  const [ocupado, setOcupado] = useState(false);
  const nativo = Native.isNative();
  const guardar = async (activos) => {
    setOcupado(true);
    try { await programarRecordatorios({ activos, dias, hora }); } finally { setOcupado(false); }
  };
  const cambiado = r.activos && (r.hora !== hora || JSON.stringify(r.dias) !== JSON.stringify(dias));
  return (
    <Card style={{ marginBottom: 18 }}>
      <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.5, marginBottom: 10 }}>
        Elige los días y la hora y te llegará un aviso para entrenar, aunque la app esté cerrada.
      </div>
      <Label>Días</Label>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
        {DIAS_SEMANA_CORTOS.map((d, i) => (
          <button key={d} aria-label={'Día ' + d} onClick={() => setDias(dias.indexOf(i) !== -1 ? dias.filter((x) => x !== i) : dias.concat([i]).sort())} className="font-body" style={{
            flex: 1, height: 38, borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: 13, color: '#FFFFFF',
            border: '1.5px solid ' + (dias.indexOf(i) !== -1 ? T.cyan : 'var(--line2)'), background: dias.indexOf(i) !== -1 ? 'rgba(var(--ac-rgb),0.18)' : 'var(--caja2)',
          }}>{d}</button>
        ))}
      </div>
      <Label>Hora</Label>
      <input type="time" value={hora} onChange={(e) => setHora(e.target.value)} aria-label="Hora del recordatorio" className="font-body inp" style={{ marginBottom: 12, maxWidth: 140 }} />
      <SupRow label="Estado" value={r.activos ? r.dias.map((d) => DIAS_SEMANA_CORTOS[d]).join(' ') + ' a las ' + r.hora : 'Desactivados'} />
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <button disabled={ocupado || !dias.length || !/^\d{2}:\d{2}$/.test(hora)} onClick={() => guardar(true)} className="font-body btn btn-primary" style={{ flex: 2, fontSize: 13.5 }}>{r.activos ? (cambiado ? 'Guardar cambios' : 'Volver a programar') : 'Activar recordatorios'}</button>
        {r.activos && <button disabled={ocupado} onClick={() => guardar(false)} className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13.5 }}>Desactivar</button>}
      </div>
      <div className="font-body" style={{ color: T.dim, fontSize: 13, lineHeight: 1.5, marginTop: 10 }}>
        {nativo
          ? 'Se programan los avisos de las próximas 8 semanas y se renuevan cada vez que abres la app. Si no llegan, revisa el permiso de notificaciones y el ahorro de batería en «Pantalla y avisos».'
          : 'En la versión web (y en iPhone) no se pueden programar avisos: funcionan en la app de Android.'}
      </div>
    </Card>
  );
}

/* ---------- Versión web (PWA): dónde están los datos y qué no funciona en iPhone ---------- */
export function WebInfoCard({ onCopia }) {
  const { state, persistencia, pedirPersistencia } = useGym();
  const ios = esIOS();
  const p = state.preferencias || {};
  const dias = diasDesde(p.ultimaCopia);
  const txtPers = !persistencia ? 'Comprobando…' : !persistencia.soportado ? 'No disponible en este navegador' : persistencia.persistente ? 'Sí' : 'No (el navegador decide)';
  return (
    <Card style={{ marginBottom: 18 }}>
      <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.55, marginBottom: 10 }}>
        Estás usando la versión web{esWebInstalada() ? ' instalada' : ''}. Tus datos se guardan <b style={{ color: T.text }}>solo en este navegador de este dispositivo</b>: cada persona tiene los suyos y nadie más los ve.
        {ios ? ' En iPhone, Safari puede borrar los datos de una web que no usas durante un tiempo, sobre todo si no la has añadido a la pantalla de inicio.' : ' Si borras los datos del navegador, se borran también.'}
      </div>
      <SupRow label="Protección contra borrado" value={txtPers} />
      <SupRow label="Última copia de seguridad" value={p.ultimaCopia ? (dias === 0 ? 'hoy' : 'hace ' + dias + ' día' + (dias === 1 ? '' : 's')) + ' (' + fmtDateLong(p.ultimaCopia) + ')' : 'nunca'} highlight={!p.ultimaCopia || dias > DIAS_SIN_COPIA} />
      <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
        <button onClick={onCopia} className="font-body btn btn-primary" style={{ flex: 2, fontSize: 13.5 }}>Hacer copia ahora</button>
        {persistencia && persistencia.soportado && !persistencia.persistente && <button onClick={pedirPersistencia} className="font-body btn btn-ghost" style={{ flex: 1, fontSize: 13 }}>Pedir protección</button>}
      </div>
      {ios && (
        <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.55, marginTop: 12 }}>
          <b style={{ color: T.text }}>En iPhone (versión web):</b><br />
          • Instálala: Safari → Compartir → «Añadir a pantalla de inicio». Así funciona sin internet y a pantalla completa.<br />
          • El aviso del descanso solo suena con la app abierta (iOS no deja programar avisos a una web) y no vibra.<br />
          • «Mantener la pantalla encendida» depende de la versión de iOS: si no funciona, súbele el tiempo de bloqueo durante el entreno.<br />
          • Compartir y guardar archivos abre el menú de compartir del iPhone («Guardar en Archivos»).<br />
          • Para pasar tus datos a otro móvil: Copia de seguridad completa → pega el código en el otro.
        </div>
      )}
    </Card>
  );
}

/* Una fila del índice de Ajustes: icono, nombre y, debajo, cómo está ahora mismo */
function FilaAjuste({ icono, color, titulo, estado, aviso, onClick }) {
  return (
    <button type="button" onClick={onClick} className="tocable font-body" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '13px 14px', width: '100%', background: 'none', border: 0, textAlign: 'left' }}>
      <span aria-hidden="true" style={{ width: 42, height: 42, borderRadius: 14, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: color + '24', color }}><Icono n={icono} size={22} /></span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', color: T.text, fontWeight: 650, fontSize: 16, lineHeight: 1.3 }}>{titulo}</span>
        <span className="num" style={{ display: 'block', color: aviso ? '#F5B54A' : T.muted, fontSize: 14, lineHeight: 1.35, marginTop: 1 }}>{estado}</span>
      </span>
      <Icono n="chevron" size={18} style={{ color: T.muted }} />
    </button>
  );
}

const hace = (dias) => (dias <= 0 ? 'hoy' : dias === 1 ? 'ayer' : 'hace ' + dias + ' días');

export function AjustesScreen({ onClose }) {
  const { state, askConfirm, resetAll, restoreBackup, hasBackup, claude } = useGym();
  const [modal, setModal] = useState(null);
  const [sec, setSec] = useState(null);
  const raiz = useRef(null);
  const altura = useRef(0); // por dónde ibas en el índice, para volver al mismo sitio
  const caja = () => raiz.current && raiz.current.parentElement;
  const abrir = (k) => { const c = caja(); altura.current = c ? c.scrollTop : 0; setSec(k); };
  const volver = () => setSec(null);
  useBackHandler(!!sec, volver);
  useLayoutEffect(() => { const c = caja(); if (c) c.scrollTop = sec ? 0 : altura.current; }, [sec]);

  const p = state.preferencias || {};
  const f = state.formulario || {};
  const nativo = Native.isNative();
  const auto = autoDe(state), comida = comidaAutoDe(state);
  const pesoAhora = pesoActualDe(state);
  const rec = p.recordatorios || {};
  const diasCopia = diasDesde(p.ultimaCopia);
  const copiaAuto = p.copiaAuto || {};
  const diasAuto = diasDesde(copiaAuto.ultima);
  const nRescate = listRescueKeys().length;

  const GRUPOS = [
    ['Tú', [
      ['datos', 'persona', '#2BD9C6', 'Tus datos', [f.nombre, pesoAhora ? fmt(pesoAhora, 1) + ' kg' : null, f.alturaCm ? fmt(f.alturaCm, 0) + ' cm' : null].filter(Boolean).join(', ') || 'Nombre, altura, peso y objetivo'],
      ['apariencia', 'paleta', '#C4A7FF', 'Apariencia', 'Color ' + (TEMAS_COLOR[p.tema || 'cian'] || TEMAS_COLOR.cian).nombre.toLowerCase() + ', letra ' + (ESCALAS_LETRA[p.letra || 'normal'] || ESCALAS_LETRA.normal)[0].toLowerCase()],
    ]],
    ['Lo que hace sola', [
      ['auto', 'varita', '#5EE6A5', 'Registro del entreno', !auto.activo ? 'Apagado' : ['Se guarda solo', auto.subir ? 'y sube pesos' : null].filter(Boolean).join(' ')],
      ['comida', 'comida', '#F5B54A', 'Registro de la comida', comida.activo ? 'El menú pasa solo al diario' : 'Apagado'],
      ...(nativo ? [['copiaauto', 'copia', '#7FB4FF', 'Copia automática', copiaAuto.activa === false ? 'Apagada' : copiaAuto.error ? 'La última no se pudo guardar' : copiaAuto.ultima ? 'Cada semana, la última ' + hace(diasAuto) : 'Cada semana', !!copiaAuto.error]] : []),
      ...(nativo ? [['claude', 'rayo', '#C4A7FF', 'Conectar con Claude', estadoClaudeTexto(claude), !!(claude && claude.conectado && claude.fallo)]] : []),
    ]],
    ['Entreno y avisos', [
      ['entreno', 'pesa', '#2BD9C6', 'Descanso, racha y descarga', mayus(textoDescanso(p.descanso || 90)) + ', ' + (p.objetivoDiasSemana || 3) + (p.objetivoDiasSemana === 1 ? ' día' : ' días') + ' por semana'],
      ['recordatorios', 'reloj', '#FF9F7A', 'Recordatorios para entrenar', rec.activos ? rec.dias.map((d) => DIAS_SEMANA_CORTOS[d]).join(' ') + ' a las ' + rec.hora : 'Apagados'],
      ['avisos', 'aviso', '#F5B54A', 'Pantalla y avisos', p.pantallaEncendida ? 'La pantalla no se apaga' : 'Aviso del descanso y pantalla'],
    ]],
    ['Copias y compartir', [
      ['compartir', 'enviar', '#7FB4FF', 'Compartir y copias', p.ultimaCopia ? 'Última copia completa ' + hace(diasCopia) : 'Pasar tu rutina o cambiar de móvil'],
      ['descargar', 'descargar', '#5EE6A5', 'Descargar mi rutina', 'Excel, Word o texto'],
      ['amigos', 'persona', '#C4A7FF', 'Rutina para tus amigos', 'Con la que empezarán ellos'],
      ...(nativo ? [] : [['web', 'info', '#2BD9C6', 'Versión web', p.ultimaCopia && diasCopia <= DIAS_SIN_COPIA ? 'Tus datos están en este navegador' : 'Haz una copia de tus datos', !p.ultimaCopia || diasCopia > DIAS_SIN_COPIA]]),
      ...(nRescate ? [['rescate', 'copiar', '#9BB0AB', 'Copias de rescate', nRescate === 1 ? 'Una guardada' : nRescate + ' guardadas']] : []),
    ]],
  ];
  const titulo = sec ? GRUPOS.flatMap((g) => g[1]).find((x) => x[0] === sec) : null;

  return (
    <div ref={raiz} data-testid="ajustes" style={{ padding: '6px 16px 34px', maxWidth: 460, margin: '0 auto' }}>
      {!sec ? (
        <>
          <div className="font-display" style={{ color: T.text, fontSize: 32, fontWeight: 800, letterSpacing: '-0.03em', marginBottom: 4 }}>Ajustes</div>
          {GRUPOS.map(([nombre, filas]) => (
            <div key={nombre}>
              <div className="font-body" style={{ color: T.muted, fontSize: 15, fontWeight: 650, margin: '20px 4px 8px' }}>{nombre}</div>
              <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                {filas.map(([k, icono, color, t, estado, aviso], i) => (
                  <div key={k} style={{ borderTop: i ? '1px solid var(--line)' : 0 }}><FilaAjuste icono={icono} color={color} titulo={t} estado={estado} aviso={aviso} onClick={() => abrir(k)} /></div>
                ))}
              </div>
            </div>
          ))}
          <button onClick={() => askConfirm({ title: '¿Restablecer todo?', text: 'Se volverán a poner los datos originales de la app y se perderá tu progreso guardado. Antes se guarda una copia por si te arrepientes (botón «Deshacer la última importación»).', confirmLabel: 'Restablecer', onConfirm: () => { resetAll(); onClose(); } })} className="font-body btn btn-danger" style={{ width: '100%', marginTop: 24 }}>
            <Icono n="papelera" size={18} />Restablecer todos los datos
          </button>
          {VERSION && <div className="font-body num" style={{ color: T.muted, fontSize: 13.5, textAlign: 'center', marginTop: 16 }}>Mi Rutina, versión {VERSION}</div>}
          <div data-testid="total-ejercicios" className="font-body num" style={{ color: T.muted, fontSize: 13.5, textAlign: 'center', marginTop: VERSION ? 4 : 16 }}>{EJERCICIOS.length} ejercicios en la app</div>
        </>
      ) : (
        <>
          <button type="button" onClick={volver} className="font-body" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: 'none', border: 0, color: 'var(--ac)', fontWeight: 700, fontSize: 15.5, padding: '6px 8px 6px 0', minHeight: 44, cursor: 'pointer' }}><Icono n="chevron" size={18} grosor={2.2} style={{ transform: 'rotate(180deg)' }} />Todos los ajustes</button>
          <div className="font-display" style={{ color: T.text, fontSize: 28, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.12, margin: '6px 0 14px' }}>{titulo ? titulo[3] : 'Ajustes'}</div>
          {sec === 'datos' && <FormularioCard onDone={onClose} />}
          {sec === 'apariencia' && <AparienciaCard />}
          {sec === 'auto' && <AutoAjustesCard />}
          {sec === 'comida' && <ComidaAutoCard />}
          {sec === 'copiaauto' && <CopiaAutoCard />}
          {sec === 'claude' && <ConectarClaudeCard />}
          {sec === 'entreno' && <EntrenoAjustesCard />}
          {sec === 'recordatorios' && <RecordatoriosCard />}
          {sec === 'avisos' && <PantallaAvisosCard />}
          {sec === 'amigos' && <DatosAmigosCard />}
          {sec === 'rescate' && <RescueCard />}
          {sec === 'web' && <WebInfoCard onCopia={() => setModal('backup')} />}
          {sec === 'compartir' && (
            <>
              <div className="font-body" style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.5, marginBottom: 14 }}>Tus datos se guardan solos cada vez que cambias algo. Esto es para pasarlos a un amigo o a otro móvil.</div>
              <Accion icono="enviar" titulo="Compartir mi rutina" texto="Un código para que otra persona la use en su móvil" onClick={() => setModal('compartir')} />
              <Accion icono="copia" titulo="Copia de seguridad completa" texto="Todo lo que hay en la app, para cambiar de móvil" onClick={() => setModal('backup')} />
              <Accion icono="descargar" titulo="Importar rutina o restaurar copia" texto="Pega el código que te han enviado o el de tu copia" onClick={() => setModal('importar')} />
              <Accion icono="grafica" titulo="Importar rutina desde Excel o CSV" texto="Una hoja con una fila por serie" onClick={() => setModal('archivo')} />
              <RestaurarJsonRow />
              {hasBackup && <Accion icono="copiar" titulo="Deshacer la última importación" texto="Vuelve a como estaba la app justo antes" onClick={() => askConfirm({ title: '¿Volver al estado anterior?', text: 'Se restaurará cómo estaba la app justo antes de la última importación o restablecimiento.', confirmLabel: 'Restaurar', danger: false, onConfirm: restoreBackup })} />}
            </>
          )}
          {sec === 'descargar' && (
            <>
              <div className="font-body" style={{ color: T.muted, fontSize: 14.5, lineHeight: 1.5, marginBottom: 14 }}>Todo tu plan en un archivo. En el móvil se abre el menú de compartir: desde ahí puedes guardarlo en Drive, en Archivos o enviarlo.</div>
              <ExportRow titulo="Excel" ext=".xlsx" color="#5EE6A5" desc="Una hoja con la rutina (una fila por serie) y otra con tu peso. Se puede volver a importar." filename="mi_rutina.xlsx" mime="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" build={async () => ({ text: bytesToBase64(buildXlsx(state)), base64: true })} />
              <ExportRow titulo="Word" ext=".docx" color="#7FB4FF" desc="Documento con una tabla por día. Lo abren Word, LibreOffice y Google Docs." filename="mi_rutina.docx" mime="application/vnd.openxmlformats-officedocument.wordprocessingml.document" build={async () => ({ text: await buildDocxBase64(state), base64: true })} />
              <ExportRow titulo="Texto" ext=".txt" color="#C9D6D2" desc="Todo junto y ordenado: días, ejercicios, series, objetivos, cardio, suplementos, diana, peso y nutrición." filename="mi_rutina.txt" mime="text/plain;charset=utf-8" build={async () => ({ text: buildTxt(state) })} />
            </>
          )}
        </>
      )}

      {modal === 'compartir' && <CodeModal modo="share" onClose={() => setModal(null)} />}
      {modal === 'backup' && <CodeModal modo="backup" onClose={() => setModal(null)} />}
      {modal === 'importar' && <ImportModal onClose={() => setModal(null)} />}
      {modal === 'archivo' && <ImportarArchivoModal onClose={() => setModal(null)} />}
    </div>
  );
}

/* ---------- Copias de rescate (datos guardados que no se pudieron leer o versiones anteriores) ---------- */

export function RescueCard() {
  const { showToast } = useGym();
  const [keys, setKeys] = useState(() => listRescueKeys());
  if (!keys.length) return null;
  const etiqueta = (k) => {
    const p = k.slice(RECOVERY_PREFIX.length).split('_');
    const fecha = new Date(Number(p[0]));
    const tipo = p.slice(2).join('_');
    const t = tipo === 'ilegible' ? 'datos dañados' : tipo === 'error' ? 'datos que no se pudieron convertir' : tipo.indexOf('premigracion') === 0 ? 'antes de actualizar la app' : tipo;
    return (isNaN(fecha.getTime()) ? '' : fecha.toLocaleString('es-ES')) + ' · ' + t;
  };
  return (
    <Card style={{ marginBottom: 18 }}>
        <div className="font-body" style={{ color: T.muted, fontSize: 13, lineHeight: 1.5, marginBottom: 6 }}>
          La app guarda aquí una copia de tus datos antes de actualizarlos de versión o si alguna vez no se pudieron leer. Normalmente no hace falta tocarlas; descárgalas solo si se ha perdido algo.
        </div>
        {keys.map((k) => (
          <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 0', borderTop: '1px solid var(--line)', flexWrap: 'wrap' }}>
            <span className="font-body" style={{ flex: 1, minWidth: 150, color: T.text, fontSize: 13.5 }}>{etiqueta(k)}</span>
            <button onClick={async () => {
              let raw = null; try { raw = localStorage.getItem(k); } catch (e) { raw = null; }
              toastResult(showToast, raw !== null && (await Native.saveFile('rescate_mi_rutina.json', raw, 'application/json;charset=utf-8')), 'Copia preparada ✓', 'No se pudo guardar la copia');
            }} className="font-body btn btn-ghost" style={{ padding: '7px 10px', fontSize: 13.5 }}>Descargar</button>
          </div>
        ))}
        <button onClick={() => setKeys(listRescueKeys())} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 8, fontSize: 13 }}>Actualizar lista</button>
    </Card>
  );
}
