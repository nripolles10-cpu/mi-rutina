import React, { useState, useEffect, useCallback, useRef } from 'react';
import { AvisoCopiaWeb } from './components/AvisoCopia.jsx';
import { Bienvenida } from './components/Bienvenida.jsx';
import { GlobalStyle } from './components/GlobalStyle.jsx';
import { TimerModal } from './components/TimerModal.jsx';
import { ConfirmDialog, GymContext, Toast } from './components/ui.jsx';
import { aplicarCatalogo } from './data/catalog.js';
import { T, aplicarTema } from './data/theme.js';
import defaultData from './data/defaultData.json';
import { Native, NOTIF_ID_DESCANSO } from './native/index.js';
import { handleBack, useBackHandler } from './native/back.js';
import { migrateState, normalizarEntrenosHechos, takePendingPhotos } from './state/migrate.js';
import { BACKUP_KEY, readInitialState } from './state/storage.js';
import { AjustesScreen } from './tabs/Ajustes.jsx';
import { ComidaTab } from './tabs/ComidaTab.jsx';
import { DianaFisicaTab } from './tabs/DianaTab.jsx';
import { ExtrasTab, RECURSOS, recursoDe } from './tabs/ExtrasTab.jsx';
import { HoyTab } from './tabs/HoyTab.jsx';
import { MasTab } from './tabs/MasTab.jsx';
import { Icono } from './components/Icono.jsx';
import { ProgresoTab } from './tabs/ProgresoTab.jsx';
import { EntrenoTab } from './tabs/EntrenoTab.jsx';
import { stateFromDefaults } from './utils/defaults.js';
import { clone, fmt, fmtMS, uid, ymd } from './utils/format.js';
import { nombreDe } from './utils/nombres.js';
import { idZonaNueva } from './utils/medidasZonas.js';
import { aplicarObjetivoPeso, pesoActualDe } from './utils/peso.js';
import { anadirEjercicio, cambiarEjercicio } from './utils/elegir.js';
import { avisosDeEntreno, cambiarEntreno, cambiarGimnasio, cerrarDia, diaDeLaFecha, enOtroGimnasio, estaMontando, marcarVistos, quitarEntreno, revisarEntrenos, saltarEjercicio, autoDe } from './utils/auto.js';
import { RECORDATORIO_ID_BASE, duplicarDia as duplicarDiaPuro, duplicarEjercicio as duplicarEjercicioPuro, estadoRegistroHoy, firmaSets, marcasDeHoy, proximosRecordatorios, tieneReps, pesosDeHoy, quitarIndice } from './utils/entreno.js';
import { gimDe, gimnasioDe, hayGimnasios, nombreGim } from './utils/gimnasios.js';
import { copiarDiaA, crearGimnasio as crearGimnasioPuro, elegirPara, quitarGimnasio as quitarGimnasioPuro, renombrarGimnasio as renombrarGimnasioPuro } from './utils/gimnasiosCambios.js';
import { confirmarComidas, quitarComidas, revisarComidas } from './utils/comidaAuto.js';
import { revisarMenu } from './utils/menu.js';
import { aplicarSubidas } from './utils/subidas.js';
import { marcaCopia, textoCopia, tocaCopia } from './utils/copias.js';
import { NOMBRE_RESUMEN, cuerpoResumen, resumenParaClaude } from './utils/resumenClaude.js';
import { applyImport, hashStr } from './utils/share.js';
import { bestSerie1, computeScore, normalizeSet, serieUno } from './utils/training.js';

const NOTIF_DESCANSO = { id: NOTIF_ID_DESCANSO, title: 'Descanso terminado', body: 'Empieza la siguiente serie' };

export function App() {
  const [state, setState] = useState(null);
  const [toast, setToast] = useState(null);
  const [screen, setScreen] = useState('main');
  const [confirmDlg, setConfirmDlg] = useState(null);
  const [fotos, setFotosState] = useState(() => Native.loadFotos());
  const [hasBackup, setHasBackup] = useState(() => { try { return !!localStorage.getItem(BACKUP_KEY); } catch (e) { return false; } });
  const [timer, setTimer] = useState(null);
  const [timerOpen, setTimerOpen] = useState(false);
  const [persistencia, setPersistencia] = useState(null); // versión web: ¿el navegador protege los datos contra borrado?
  const pedirPersistencia = useCallback(async () => { const r = await Native.pedirAlmacenamientoPersistente(); setPersistencia(r); return r; }, []);
  const [nowMs, setNowMs] = useState(Date.now());
  const timerRef = useRef(null);
  const backupRef = useRef(null);
  const saveTimer = useRef(null);
  const stateRef = useRef(null);
  const warnedRef = useRef(false);
  const fotosRef = useRef(fotos);
  const noSaveRef = useRef(false); // true si al arrancar no se pudo rescatar lo guardado: no se escribe encima
  const toastTimer = useRef(null);
  useEffect(() => { stateRef.current = state; }, [state]);

  // accion (opcional): { label, fn } → botón dentro del aviso (por ejemplo "↩ Deshacer")
  const showToast = useCallback((msg, kind, ms, accion) => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ msg, kind, accion: accion || null });
    toastTimer.current = setTimeout(() => { toastTimer.current = null; setToast(null); }, ms || (accion ? 6000 : 2800));
  }, []);
  const hideToast = useCallback(() => { if (toastTimer.current) clearTimeout(toastTimer.current); toastTimer.current = null; setToast(null); }, []);
  const askConfirm = useCallback((opts) => setConfirmDlg(opts), []);

  /* ---------- guardado ---------- */
  const writeOut = useCallback((data) => {
    if (noSaveRef.current) return;
    const ok = Native.saveState(data);
    if (!ok && !warnedRef.current) { warnedRef.current = true; showToast('No se pudo guardar: el almacenamiento está lleno o bloqueado', 'warn'); }
  }, [showToast]);

  const setFotosMap = (m) => { fotosRef.current = m; setFotosState(m); };

  useEffect(() => {
    Native.onSaveError((msg) => showToast(msg, 'warn', 7000));
    const res = readInitialState();
    // Cada día se empieza en Hoy; si vuelves el mismo día (por ejemplo entre series), sigues donde estabas
    const hoyK = ymd(new Date());
    const m0 = res.state.meta || {};
    const initial = { ...res.state, meta: { ...m0, activeTab: m0.tabFecha === hoyK ? m0.activeTab : 'hoy', tabFecha: hoyK } };
    noSaveRef.current = !!res.sinGuardar;
    stateRef.current = initial;
    setState(initial);
    writeOut(initial);
    const avisos = Native.problemasArranque();
    if (res.aviso) avisos.unshift(res.aviso);
    if (avisos.length) showToast(avisos.join(' '), 'warn', 9000);
    // Fotos que traían los datos de la app antigua: se guardan aparte, una a una
    const pend = takePendingPhotos();
    if (pend) {
      (async () => {
        let m = fotosRef.current;
        for (const id of Object.keys(pend)) { const r = await Native.savePhoto(id, pend[id], m); if (r.ok) m = r.mapa; }
        setFotosMap(m);
      })();
    }
    Native.ocultarSplash();
    if (!Native.isNative()) pedirPersistencia();
  }, []);

  const scheduleSave = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => { saveTimer.current = null; if (stateRef.current) writeOut(stateRef.current); }, 250);
  }, [writeOut]);

  // Al salir de la app o minimizarla se guarda al instante, sin esperar al temporizador
  const flush = useCallback(() => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    if (stateRef.current) writeOut(stateRef.current);
    return Native.flush();
  }, [writeOut]);
  useEffect(() => {
    const onVis = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onVis);
    window.addEventListener('pagehide', flush);
    const quitarEstado = Native.onAppStateChange((activa) => { if (!activa) flush(); });
    return () => { document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', flush); quitarEstado(); };
  }, [flush]);

  // Si la app se cierra con un guardado pendiente, se guarda al instante (y no queda un temporizador suelto)
  useEffect(() => () => {
    if (saveTimer.current) {
      clearTimeout(saveTimer.current); saveTimer.current = null;
      if (stateRef.current) writeOut(stateRef.current);
    }
  }, [writeOut]);

  const persistNow = useCallback((next) => {
    if (saveTimer.current) { clearTimeout(saveTimer.current); saveTimer.current = null; }
    stateRef.current = next;
    writeOut(next);
  }, [writeOut]);

  // Aplica un cambio al estado. El siguiente estado se calcula FUERA del actualizador de React a partir de stateRef
  // (que siempre tiene el último estado, porque todas las vías que cambian el estado lo actualizan a la vez).
  // El segundo parámetro (opts) se mantiene por compatibilidad y ya no se usa: se quitó deshacer/rehacer.
  const commit = useCallback((fn, opts) => {
    const prev = stateRef.current;
    if (!prev) return false;
    const next = fn(prev);
    if (!next || next === prev) return false;
    stateRef.current = next;
    setState(next);
    scheduleSave();
    return true;
  }, [scheduleSave]);

  // Cambio con "↩ Deshacer" durante unos segundos (sustituye a los antiguos botones de la cabecera).
  // Solo deshace si no ha habido otro cambio después, para no pisar nada.
  const commitDeshacible = useCallback((fn, msg) => {
    const prev = stateRef.current;
    if (!commit(fn)) return false;
    const hecho = stateRef.current;
    showToast(msg, undefined, 6000, { label: '↩ Deshacer', fn: () => {
      hideToast();
      if (stateRef.current !== hecho) { showToast('Ya has hecho otros cambios: no se puede deshacer', 'warn'); return; }
      stateRef.current = prev; setState(prev); scheduleSave();
      showToast('Deshecho ✓');
    } });
    return true;
  }, [commit, showToast, hideToast, scheduleSave]);

  /* ---------- botón Atrás de Android y Escape en el PC ---------- */
  // Sin nada abierto encima: de un día a la lista, de Diana o un recurso a Más, y de cualquier pestaña a Hoy
  const pestana = state ? state.meta.activeTab : 'hoy';
  useBackHandler(pestana !== 'hoy', () => {
    if (pestana === 'rutina' && dentroDia) { setDentroDia(false); return; }
    setActiveTab(pestana === 'fisico' || pestana === 'extras' ? 'mas' : 'hoy');
  });
  useBackHandler(screen === 'settings', () => setScreen('main'));
  useEffect(() => {
    const quitar = Native.onBackButton(() => { if (!handleBack()) Native.exitApp(); });
    const onKey = (e) => { if (e.key === 'Escape') handleBack(); };
    window.addEventListener('keydown', onKey);
    return () => { quitar(); window.removeEventListener('keydown', onKey); };
  }, []);

  /* ---------- pantalla encendida (Ajustes) ---------- */
  const pantallaEncendida = !!(state && state.preferencias && state.preferencias.pantallaEncendida);
  useEffect(() => {
    if (!state) return undefined;
    Native.keepAwake(pantallaEncendida);
    const quitar = Native.onAppStateChange((activa) => { if (activa) Native.keepAwake(pantallaEncendida); });
    return quitar;
  }, [pantallaEncendida, !!state]);

  /* ---------- fotos (almacén aparte, fuera del estado principal) ---------- */
  // Las fotos solo se muestran si se han podido guardar (si no, al reabrir la app habrían desaparecido)
  const setFoto = useCallback(async (id, dataUrl) => {
    const r = await Native.savePhoto(id, dataUrl, fotosRef.current);
    if (!r.ok) { showToast('No se pudo guardar la foto: almacenamiento lleno o bloqueado', 'warn'); return false; }
    setFotosMap(r.mapa);
    return true;
  }, [showToast]);
  const delFoto = useCallback(async (id) => {
    const r = await Native.deletePhoto(id, fotosRef.current);
    if (!r.ok) { showToast('No se pudo quitar la foto: almacenamiento bloqueado', 'warn'); return; }
    setFotosMap(r.mapa);
  }, [showToast]);

  /* ---------- acciones de la rutina ---------- */
  const updateExercise = useCallback((id, patch, key) => {
    commit((prev) => (prev.exercises[id] ? { ...prev, exercises: { ...prev.exercises, [id]: { ...prev.exercises[id], ...patch } } } : prev), { key });
  }, [commit]);
  // Foto de la app elegida a mano para un ejercicio (id del catálogo). null: la suya o la que le toca por su nombre
  const ponerImagen = useCallback((id, imagen) => {
    commitDeshacible((prev) => (prev.exercises[id] ? { ...prev, exercises: { ...prev.exercises, [id]: { ...prev.exercises[id], imagen } } } : prev), 'Foto cambiada ✓');
  }, [commitDeshacible]);
  const updateCardio = useCallback((id, patch, key) => {
    commit((prev) => ({ ...prev, cardio: prev.cardio.map((c) => (c.id === id ? { ...c, ...patch } : c)) }), { key });
  }, [commit]);
  const addCardio = useCallback(() => {
    commit((prev) => ({ ...prev, cardio: prev.cardio.concat([{ id: 'cardio_' + uid(), name: 'Nuevo cardio', frecuencia: '', detalle: '' }]) }));
  }, [commit]);
  const removeCardio = useCallback((id) => {
    commit((prev) => ({ ...prev, cardio: prev.cardio.filter((c) => c.id !== id) }));
    showToast('Cardio quitado');
  }, [commit, showToast]);

  // Desde el listado de ejercicios (utils/elegir.js)
  const anadirDeCatalogo = useCallback((dayId, e) => {
    const r = anadirEjercicio(stateRef.current, dayId, e);
    commit(() => r.state);
    showToast(r.recuperado ? e.nombre + ' vuelve con tu historial ✓' : e.nombre + ' añadido ✓');
  }, [commit, showToast]);
  const cambiarPorOtro = useCallback((dayId, exId, e) => {
    const r = cambiarEjercicio(stateRef.current, dayId, exId, e);
    commitDeshacible(() => r.state, 'Cambiado por ' + e.nombre + (r.recuperado ? ', con tu historial' : '') + ' ✓');
  }, [commitDeshacible]);
  const removeFromDay = useCallback((dayId, exId) => {
    commit((prev) => ({ ...prev, days: prev.days.map((d) => (d.id === dayId ? { ...d, ids: d.ids.filter((i) => i !== exId) } : d)) }));
    showToast('Ejercicio quitado del día');
  }, [commit, showToast]);
  const moveExercise = useCallback((dayId, exId, dir) => {
    commit((prev) => ({
      ...prev,
      days: prev.days.map((d) => {
        if (d.id !== dayId) return d;
        const ids = d.ids.slice();
        const i = ids.indexOf(exId), j = i + dir;
        if (i === -1 || j < 0 || j >= ids.length) return d;
        const tmp = ids[i]; ids[i] = ids[j]; ids[j] = tmp;
        return { ...d, ids };
      }),
    }));
  }, [commit]);
  const addSerie = useCallback((exId) => {
    commit((prev) => {
      const ex = prev.exercises[exId]; if (!ex || ex.currentSets.length >= 8) return prev;
      return { ...prev, exercises: { ...prev.exercises, [exId]: { ...ex, currentSets: ex.currentSets.concat([normalizeSet({ tipo: 'backoff' }, 1)]) } } };
    });
  }, [commit]);
  const removeSerieAt = useCallback((exId, idx) => {
    commit((prev) => {
      const ex = prev.exercises[exId]; if (!ex || ex.currentSets.length <= 1) return prev;
      // Las series en azul de después bajan un puesto para seguir apuntando a la misma serie
      const hoyK = ymd(new Date());
      const marcas = ex.marcasHoy && ex.marcasHoy.fecha === hoyK
        ? { fecha: hoyK, sets: quitarIndice(marcasDeHoy(ex, hoyK), idx), pesos: quitarIndice(pesosDeHoy(ex, hoyK), idx) }
        : null;
      return { ...prev, exercises: { ...prev.exercises, [exId]: { ...ex, currentSets: ex.currentSets.filter((_, i) => i !== idx), ...(marcas ? { marcasHoy: marcas } : {}) } } };
    });
  }, [commit]);

  // Con dos gimnasios: el que se está viendo en Entreno (mientras no toques nada, el de hoy). Dura la sesión.
  const [gimVista, setGimVista] = useState(null);
  const setActiveDay = useCallback((dayId) => {
    const st = stateRef.current;
    if (hayGimnasios(st)) setGimVista(gimDe(st, st.days.find((d) => d.id === dayId)));
    commit((prev) => ({ ...prev, meta: { ...prev.meta, activeDay: dayId } }));
  }, [commit]);
  const setActiveTab = useCallback((tab) => { commit((prev) => ({ ...prev, meta: { ...prev.meta, activeTab: tab, tabFecha: ymd(new Date()) } })); }, [commit]);
  // Entreno → Rutina: dentro de un día o en la lista. Dura la sesión (al abrir la app se empieza en la lista).
  const [dentroDia, setDentroDia] = useState(false);
  // Suplementos, 1RM, Discos y Glosario: cada uno con su pantalla, dentro de Más
  const abrirRecurso = useCallback((id) => { commit((prev) => ({ ...prev, meta: { ...prev.meta, activeTab: 'extras', recurso: id, tabFecha: ymd(new Date()) } })); }, [commit]);
  const toggleEditMode = useCallback(() => { commit((prev) => ({ ...prev, meta: { ...prev.meta, editMode: !prev.meta.editMode } })); }, [commit]);
  const setPreferencia = useCallback((patch) => {
    commit((prev) => ({ ...prev, preferencias: { ...(prev.preferencias || {}), ...patch } }));
  }, [commit]);

  const updateDay = useCallback((dayId, patch, key) => {
    commit((prev) => ({ ...prev, days: prev.days.map((d) => (d.id === dayId ? { ...d, ...patch } : d)) }), { key });
  }, [commit]);
  const addDay = useCallback((label, equipo, gym) => {
    const id = 'day_' + uid();
    commit((prev) => ({ ...prev, days: prev.days.concat([{ id, label, equipo: equipo || '', nota: '', ids: [], ...(hayGimnasios(prev) ? { gym: gimDe(prev, { gym }) } : {}) }]), meta: { ...prev.meta, activeDay: id } }));
    showToast('Día creado ✓');
  }, [commit, showToast]);
  const removeDay = useCallback((dayId) => {
    commit((prev) => {
      const days = prev.days.filter((d) => d.id !== dayId);
      let activeDay = prev.meta.activeDay;
      if (activeDay === dayId) {
        const gym = gimDe(prev, prev.days.find((d) => d.id === dayId));
        const suyos = prev.days.filter((d) => gimDe(prev, d) === gym); // el de al lado, en el mismo gimnasio
        const i = suyos.findIndex((d) => d.id === dayId);
        const otro = suyos[i + 1] || suyos[i - 1] || days[0];
        activeDay = otro ? otro.id : null;
      }
      return { ...prev, days, meta: { ...prev.meta, activeDay } };
    });
    showToast('Día eliminado');
  }, [commit, showToast]);
  const moveDay = useCallback((dayId, dir) => {
    commit((prev) => {
      const days = prev.days.slice();
      const i = days.findIndex((d) => d.id === dayId);
      let j = i + dir;
      while (days[j] && gimDe(prev, days[j]) !== gimDe(prev, days[i])) j += dir; // solo entre los de su gimnasio
      if (i === -1 || j < 0 || j >= days.length) return prev;
      const tmp = days[i]; days[i] = days[j]; days[j] = tmp;
      return { ...prev, days };
    });
  }, [commit]);

  /* ---------- dos gimnasios (utils/gimnasios.js) ---------- */
  const crearGimnasio = useCallback((datos) => {
    const r = crearGimnasioPuro(stateRef.current, datos);
    if (!r.ok) return;
    // Vacío: se abre el candado para poder montar los días
    commit(() => (datos.copiar ? r.state : { ...r.state, meta: { ...r.state.meta, editMode: true } }));
    setGimVista(r.id); setDentroDia(false);
    showToast('Gimnasio creado ✓ Tu rutina de siempre sigue igual', undefined, 4500);
  }, [commit, showToast]);
  const renombrarGimnasio = useCallback((id, nombre) => { commit((prev) => renombrarGimnasioPuro(prev, id, nombre)); }, [commit]);
  const quitarGimnasio = useCallback((id) => {
    setGimVista(null); setDentroDia(false);
    commitDeshacible((prev) => quitarGimnasioPuro(prev, id), 'Gimnasio quitado');
  }, [commitDeshacible]);
  const copiarDiaAqui = useCallback((dayId, gym) => {
    const r = copiarDiaA(stateRef.current, dayId, gym);
    if (r.ok) commitDeshacible(() => r.state, 'Día copiado ✓ Sus pesos van aparte');
  }, [commitDeshacible]);
  // Dónde entrenas y qué haces en una fecha (en Hoy y en la tira de la semana)
  const elegirEntreno = useCallback((fecha, que) => {
    commit((prev) => elegirPara(prev, fecha, que));
    if (fecha === ymd(new Date())) setGimVista(null);
  }, [commit]);
  // Hoy entrenas en este gimnasio: vale igual desde Hoy que tocándolo en Entreno (ahí avisa, porque el cambio no se ve).
  // Si llevas un entreno a medias en otro, primero pregunta.
  const entrenarEn = useCallback((gym, avisar) => {
    const st = stateRef.current, hoyK = ymd(new Date());
    const nombre = nombreGim(st, gym), e = enOtroGimnasio(st, hoyK, gym);
    if (!nombre || (e && e.hecho)) return;
    const cambiar = () => {
      const nuevo = cambiarGimnasio(stateRef.current, hoyK, gym), dia = diaDeLaFecha(nuevo, hoyK);
      setGimVista(null);
      if (!e && !avisar) { commit(() => nuevo); return; }
      commitDeshacible(() => nuevo, 'Hoy, ' + nombre + (dia ? ': ' + dia.label : '') + ' ✓');
    };
    if (!e) { cambiar(); return; }
    const n = e.ejercicios;
    askConfirm({
      title: '¿Hoy entrenas en ' + nombre + '?', danger: false, confirmLabel: 'Sí, cambiar',
      text: 'Ya has empezado ' + (e.day ? e.day.label + ' en ' + nombreGim(st, gimDe(st, e.day)) : 'en otro gimnasio') + (n ? ' (' + n + (n === 1 ? ' ejercicio' : ' ejercicios') + ')' : '') + '. Si cambias, ese entreno deja de contar hoy. Los pesos que has puesto se quedan.',
      onConfirm: cambiar,
    });
  }, [askConfirm, commit, commitDeshacible]);

  /* ---------- registro del día, peso, ajustes ---------- */
  // Confirma una serie de hoy (la pone en azul). Solo cuenta si tiene repeticiones.
  const confirmarSerie = useCallback((id, idx) => {
    commit((prev) => {
      const ex = prev.exercises[id];
      const hoyK = ymd(new Date());
      if (!ex || !ex.currentSets[idx] || !tieneReps(ex.currentSets[idx])) return prev;
      const marcadas = marcasDeHoy(ex, hoyK);
      if (marcadas.includes(idx)) return prev;
      return { ...prev, exercises: { ...prev.exercises, [id]: { ...ex, marcasHoy: { fecha: hoyK, sets: marcadas.concat([idx]), pesos: pesosDeHoy(ex, hoyK) } } } };
    });
  }, [commit]);

  // Cambia el peso de una serie. Se marca en azul ese mismo día (recordatorio), sin bloquear nada.
  const actualizarPeso = useCallback((id, idx, peso) => {
    commit((prev) => {
      const ex = prev.exercises[id];
      if (!ex || !ex.currentSets[idx]) return prev;
      const hoyK = ymd(new Date());
      const conPeso = peso !== null && peso !== undefined && peso !== '';
      const pesos = pesosDeHoy(ex, hoyK);
      const nuevos = conPeso ? (pesos.includes(idx) ? pesos : pesos.concat([idx])) : pesos.filter((i) => i !== idx);
      const sets = ex.currentSets.map((x, i) => (i === idx ? { ...x, weight: peso } : x));
      if (estaMontando(prev, id, hoyK)) return { ...prev, exercises: { ...prev.exercises, [id]: { ...ex, currentSets: sets } } };
      return { ...prev, exercises: { ...prev.exercises, [id]: { ...ex, currentSets: sets, marcasHoy: { fecha: hoyK, sets: marcasDeHoy(ex, hoyK), pesos: nuevos } } } };
    });
  }, [commit]);

  // Guarda el registro de hoy de un ejercicio. Reglas:
  // · solo si TODAS sus series están en azul (confirmadas hoy);
  // · si ya está guardado hoy y no has cambiado nada, no hace nada;
  // · si ya había un registro de hoy, lo sustituye (nunca hay dos del mismo día).
  // Devuelve true si guardó.
  const saveEntry = useCallback((id) => {
    const prev = stateRef.current; const ex = prev.exercises[id];
    if (!ex) return false;
    const hoyK = ymd(new Date());
    const est = estadoRegistroHoy(ex, hoyK);
    if (est.yaGuardado) { showToast('Ya tienes guardado el registro de hoy de ' + nombreDe(prev, id) + ' ✓'); return false; }
    if (!est.listo) {
      const n = est.pendientes.length;
      showToast('Te falta' + (n === 1 ? '' : 'n') + ' ' + n + (n === 1 ? ' serie' : ' series') + ' por confirmar (en azul) en ' + nombreDe(prev, id), 'warn');
      return false;
    }
    const sets = clone(ex.currentSets);
    const newEntry = { date: new Date().toISOString(), sets };
    const hist = ex.history || [];
    const iHoy = hist.findIndex((h) => h && !h.seed && h.date && ymd(new Date(h.date)) === hoyK);
    const anteriores = iHoy === -1 ? hist : hist.filter((_, i) => i !== iHoy);
    const nuevoHist = iHoy === -1 ? hist.concat([newEntry]) : hist.map((h, i) => (i === iHoy ? newEntry : h));
    const prevBest = anteriores.reduce((m, h) => Math.max(m, computeScore(serieUno(h.sets))), 0);
    const newScore = computeScore(serieUno(sets));
    const last = anteriores.length ? anteriores[anteriores.length - 1] : null;
    const prevLatestScore = last ? computeScore(serieUno(last.sets)) : null;
    const isPR = newScore > 0 && newScore > prevBest;
    const isDown = prevLatestScore !== null && newScore > 0 && newScore < prevLatestScore;
    const next = { ...prev, exercises: { ...prev.exercises, [id]: { ...ex, history: nuevoHist, guardadoHoy: { fecha: hoyK, firma: firmaSets(ex.currentSets) } } } };
    setState(next); persistNow(next);
    if (isPR) showToast('¡Nuevo récord en ' + nombreDe(prev, id) + '!', 'pr');
    else if (isDown) showToast('Anotado — ha bajado un poco en ' + nombreDe(prev, id), 'warn');
    else showToast('Progreso guardado ✓');
    return true;
  }, [persistNow, showToast]);

  // Terminar el entreno de un día: guarda el registro de hoy de los ejercicios que aún no lo tienen
  // (así cuenta en el calendario y en la racha) y marca el día como hecho. Devuelve cuántos ha guardado.
  const terminarEntreno = useCallback((dayId, ids) => {
    const prev = stateRef.current;
    const hoyK = ymd(new Date());
    if (autoDe(prev).activo) {
      // Con el registro automático, terminar guarda el entreno entero: lo que no hayas tocado, con sus pesos de siempre
      const listo = cerrarDia(prev, hoyK, dayId, new Date(), 'cerrado');
      setState(listo); persistNow(listo);
      showToast('¡Entreno terminado y guardado!', 'pr');
      return (ids || []).length;
    }
    const exercises = { ...prev.exercises };
    let guardados = 0;
    (ids || []).forEach((id) => {
      const ex = exercises[id];
      if (!ex) return;
      // Solo guarda los ejercicios con todas sus series en azul y que no estén ya guardados hoy
      const est = estadoRegistroHoy(ex, hoyK);
      if (est.yaGuardado || !est.listo) return;
      const hist = ex.history || [];
      const iHoy = hist.findIndex((h) => h && !h.seed && h.date && ymd(new Date(h.date)) === hoyK);
      const entrada = { date: new Date().toISOString(), sets: clone(ex.currentSets) };
      const nuevoHist = iHoy === -1 ? hist.concat([entrada]) : hist.map((h, i) => (i === iHoy ? entrada : h));
      exercises[id] = { ...ex, history: nuevoHist, guardadoHoy: { fecha: hoyK, firma: firmaSets(ex.currentSets) } };
      guardados += 1;
    });
    const next = { ...prev, exercises, entrenosHechos: normalizarEntrenosHechos({ ...(prev.entrenosHechos || {}), [hoyK]: dayId }) };
    setState(next); persistNow(next);
    showToast('¡Entreno terminado!' + (guardados ? ' Guardados ' + guardados + (guardados === 1 ? ' ejercicio' : ' ejercicios') : ''), 'pr');
    return guardados;
  }, [persistNow, showToast]);
  // Marca hoy como entrenado (lo usa el modo en vivo al acabar todos los ejercicios)
  const marcarEntrenoHecho = useCallback((dayId) => {
    commit((prev) => ({ ...prev, entrenosHechos: normalizarEntrenosHechos({ ...(prev.entrenosHechos || {}), [ymd(new Date())]: dayId }) }));
  }, [commit]);

  /* ---------- registro automático del entreno (utils/auto.js) ---------- */
  const revisar = useCallback(() => {
    const prev = stateRef.current;
    if (!prev) return;
    const r = revisarEntrenos(prev, new Date());
    // Primero se apunta lo comido estos días y después, si toca, cambia el menú
    const conPesos = aplicarSubidas(r.state, new Date()); // solo si lo has activado
    const conMenu = revisarMenu(revisarComidas(conPesos, new Date()), new Date());
    if (conMenu !== prev) commit((s) => (s === prev ? conMenu : s));
    if (conMenu.comida.plan !== prev.comida.plan) showToast('Tienes menú nuevo. La compra ya está al día ✓', undefined, 6000);
    if (r.records.length) showToast('¡Nuevo récord en ' + r.records.join(' y ') + '!', 'pr');
    else if (conPesos !== r.state && conPesos.exercises !== r.state.exercises) showToast('Te he subido los pesos que tocaban ✓', undefined, 5000);
    else if (r.nuevo) showToast('Entreno de hoy detectado: se va guardando solo ✓');
  }, [commit, showToast]);
  // Un segundo y medio después del último cambio en los ejercicios se guarda lo de hoy, sin tocar nada
  const ejercicios = state && state.exercises;
  useEffect(() => {
    if (!ejercicios) return undefined;
    const t = setTimeout(revisar, 1500);
    return () => clearTimeout(t);
  }, [ejercicios, revisar]);
  // Al salir de la app se guarda antes de cerrar; al volver (y cada pocos minutos) se comprueba si ha llegado la hora
  useEffect(() => {
    const onVis = () => { revisar(); if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onVis);
    const quitar = Native.onAppStateChange((activa) => { revisar(); if (!activa) flush(); });
    const iv = setInterval(revisar, 5 * 60000);
    return () => { document.removeEventListener('visibilitychange', onVis); quitar(); clearInterval(iv); };
  }, [revisar, flush]);
  const heEntrenado = useCallback((fecha, dayId) => {
    commitDeshacible((prev) => cerrarDia(prev, fecha, dayId, new Date(), 'cerrado'), 'Entreno registrado ✓');
  }, [commitDeshacible]);
  // Ese día hiciste otro entreno: se quita lo que se apuntó del anterior
  const hiceOtro = useCallback((fecha, dayId) => {
    commitDeshacible((prev) => cambiarEntreno(prev, fecha, dayId, new Date()), 'Entreno cambiado ✓');
  }, [commitDeshacible]);
  const noHeIdo = useCallback((fecha) => {
    commitDeshacible((prev) => quitarEntreno(prev, fecha), 'Quitado: ese día no cuenta como entreno');
  }, [commitDeshacible]);
  const alternarSaltado = useCallback((id) => { commit((prev) => saltarEjercicio(prev, id, ymd(new Date()))); }, [commit]);
  const verApuntados = useCallback(() => { commit((prev) => confirmarComidas(marcarVistos(prev), new Date())); }, [commit]);
  const noLoComi = useCallback((fecha) => {
    commitDeshacible((prev) => quitarComidas(prev, fecha), 'Quitado del diario');
  }, [commitDeshacible]);
  // Botones del aviso de la noche
  useEffect(() => Native.onAvisoEntreno(({ accion, extra }) => {
    const st = stateRef.current;
    if (!st || !(st.days || []).some((d) => d.id === extra.dayId)) return;
    if (accion === 'si') heEntrenado(extra.fecha, extra.dayId);
    else if (accion === 'no') noHeIdo(extra.fecha);
    else commit((prev) => ({ ...prev, meta: { ...prev.meta, activeTab: 'hoy' } }));
  }), [heEntrenado, noHeIdo, commit]);
  // El aviso se reprograma cuando cambian los días, los entrenos hechos o los ajustes
  const claveAvisos = state ? JSON.stringify([state.preferencias.auto, state.entrenosHechos, state.entrenosNo, state.gimnasios, state.elegido, state.days.map((d) => [d.id, d.label, d.semana, d.gym])]) : '';
  const reprogramarAvisos = useCallback(() => (stateRef.current && Native.isNative()
    ? Native.programarAvisosEntreno(avisosDeEntreno(stateRef.current, new Date())) : Promise.resolve(null)), []);
  useEffect(() => {
    if (!claveAvisos || !Native.isNative()) return undefined;
    const t = setTimeout(reprogramarAvisos, 800);
    return () => clearTimeout(t);
  }, [claveAvisos, reprogramarAvisos]);
  // También al volver a la app: por si acabas de dar el permiso en los ajustes del móvil o llevas semanas sin cerrarla
  useEffect(() => Native.onAppStateChange((activa) => { if (activa) reprogramarAvisos(); }), [reprogramarAvisos]);

  /* ---------- copia de seguridad automática (una por semana, se guardan las 4 últimas) ---------- */
  const copiando = useRef(false);
  const hacerCopiaAuto = useCallback(async (forzar) => {
    const st = stateRef.current;
    const c = st && st.preferencias && st.preferencias.copiaAuto;
    if (!c || copiando.current || noSaveRef.current || !Native.isNative() || (!forzar && (!c.activa || !tocaCopia(c.ultima, Date.now())))) return null;
    copiando.current = true;
    try {
      const r = await Native.guardarCopia('mi-rutina-' + marcaCopia(new Date()) + '.json', await textoCopia(st, (tam) => Native.photosAsDataUrls(fotosRef.current, tam)));
      const archivos = r.ok ? c.archivos.concat([r.ruta]) : c.archivos;
      const viejos = archivos.slice(0, Math.max(0, archivos.length - 4));
      for (const f of viejos) await Native.borrarCopia(f);
      commit((prev) => ({ ...prev, preferencias: { ...prev.preferencias, copiaAuto: {
        ...prev.preferencias.copiaAuto, archivos: archivos.slice(-4), ultima: r.ok ? new Date().toISOString() : c.ultima, error: r.ok ? null : (r.error || 'error') } } }));
      return r;
    } finally { copiando.current = false; }
  }, [commit]);
  useEffect(() => {
    if (!ejercicios) return undefined;
    const t = setTimeout(() => hacerCopiaAuto(false), 6000);
    const quitar = Native.onAppStateChange((activa) => { if (activa) hacerCopiaAuto(false); });
    return () => { clearTimeout(t); quitar(); };
  }, [!!ejercicios, hacerCopiaAuto]);

  /* ---------- Conectar con Claude: un resumen en tu Google Drive, al abrir la app y al salir ----------
     Solo lee el estado: lo que se recuerda del enlace lo guarda Android aparte, así que tus datos no cambian. */
  const [claude, setClaude] = useState(null); // { conectado, cuando, huella, fallo }, o null mientras no se sabe
  const claudeRef = useRef(null);
  const ponerClaude = useCallback((e) => { claudeRef.current = e; setClaude(e); return e; }, []);
  const enviarAClaude = useCallback(async (forzar) => {
    const st = stateRef.current, e = claudeRef.current;
    if (!st || !e || !e.conectado || noSaveRef.current) return e;
    const ahora = new Date();
    const huella = hashStr(cuerpoResumen(st, ahora));
    if (!forzar && !e.fallo && e.huella === huella) return e; // nada nuevo que contar
    return ponerClaude(await Native.escribirClaude(resumenParaClaude(st, ahora), huella));
  }, [ponerClaude]);
  const conectarClaude = useCallback(async () => {
    const st = stateRef.current, ahora = new Date();
    const r = await Native.conectarClaude(NOMBRE_RESUMEN, resumenParaClaude(st, ahora), hashStr(cuerpoResumen(st, ahora)));
    ponerClaude(r);
    return r;
  }, [ponerClaude]);
  const desconectarClaude = useCallback(async () => ponerClaude(await Native.desconectarClaude()), [ponerClaude]);
  useEffect(() => {
    if (!ejercicios || !Native.isNative()) return undefined;
    let t = setTimeout(async () => { ponerClaude(await Native.estadoClaude()); enviarAClaude(false); }, 3000);
    const quitar = Native.onAppStateChange((activa) => {
      clearTimeout(t);
      if (activa) t = setTimeout(async () => { if (!claudeRef.current) ponerClaude(await Native.estadoClaude()); enviarAClaude(false); }, 3000);
      else enviarAClaude(false);
    });
    return () => { clearTimeout(t); quitar(); };
  }, [!!ejercicios, enviarAClaude, ponerClaude]);

  const logPeso = useCallback((kg) => {
    const prevState = stateRef.current;
    const p = prevState.peso;
    let reached = false;
    if (p.objetivoKg && p.direccion && !p.objetivoAlcanzado) reached = p.direccion === 'bajar' ? kg <= p.objetivoKg : kg >= p.objetivoKg;
    commit((prev) => ({ ...prev, peso: { ...prev.peso, historial: prev.peso.historial.concat([{ id: uid(), date: new Date().toISOString(), kg }]), objetivoAlcanzado: prev.peso.objetivoAlcanzado || reached } }));
    showToast(reached ? '¡Objetivo de peso alcanzado! ' + fmt(kg, 2) + ' kg' : 'Peso registrado ✓', reached ? 'pr' : undefined);
  }, [commit, showToast]);

  const guardarFormulario = useCallback((draft) => {
    commit((prev) => {
      // Si cambias el "peso actual" en Ajustes, se anota como una pesada nueva: así es el mismo peso que ve Progreso y la calculadora
      const nuevoKg = typeof draft.pesoInicialKg === 'number' && isFinite(draft.pesoInicialKg) ? draft.pesoInicialKg : null;
      let historial = prev.peso.historial;
      if (nuevoKg !== null && nuevoKg !== pesoActualDe(prev)) historial = historial.concat([{ id: uid(), date: new Date().toISOString(), kg: nuevoKg }]);
      const base = { ...prev, formulario: { ...prev.formulario, ...draft }, peso: { ...prev.peso, historial } };
      // El objetivo de peso es el mismo dato que se edita en Progreso (aplicarObjetivoPeso lo mantiene sincronizado)
      const objetivo = draft.objetivoPesoKg === undefined ? prev.peso.objetivoKg : draft.objetivoPesoKg;
      return aplicarObjetivoPeso(base, objetivo === undefined ? null : objetivo);
    });
    showToast('Datos guardados ✓');
  }, [commit, showToast]);

  // Objetivo de peso desde la tarjeta de Progreso (o la calculadora). kg = null lo quita.
  const setObjetivoPeso = useCallback((kg) => {
    const ok = commitDeshacible((prev) => aplicarObjetivoPeso(prev, kg), kg === null ? 'Objetivo de peso quitado' : 'Objetivo: ' + fmt(kg, 2) + ' kg ✓');
    if (!ok) showToast('El objetivo no ha cambiado');
  }, [commitDeshacible, showToast]);

  /* ---------- importar / restaurar / reiniciar (antes guardan una copia del estado anterior) ---------- */
  const backupPrev = (prev) => {
    backupRef.current = prev;
    try { localStorage.setItem(BACKUP_KEY, JSON.stringify(prev)); } catch (e) { /* sin espacio: queda solo en memoria */ }
    setHasBackup(true);
  };
  const replaceState = (next) => { stateRef.current = next; setState(next); persistNow(next); };

  const importObj = useCallback(async (obj, mode, gym) => {
    const prev = stateRef.current;
    backupPrev(prev);
    replaceState(applyImport(prev, obj, mode, gym)); setGimVista(null);
    if (mode === 'todo' && obj.fotos) {
      let m = fotosRef.current;
      for (const id of Object.keys(obj.fotos)) { const r = await Native.savePhoto(id, obj.fotos[id], m); if (r.ok) m = r.mapa; }
      setFotosMap(m);
    }
    showToast('Importación completada ✓');
  }, [persistNow, showToast]);
  // Restaura una copia completa en JSON (ya validada). Antes guarda la copia automática del estado actual.
  const restaurarCopiaJson = useCallback(async (nuevo, fotosCopia) => {
    backupPrev(stateRef.current);
    replaceState(nuevo); setGimVista(null);
    if (fotosCopia) {
      let m = fotosRef.current, fallos = 0;
      for (const id of Object.keys(fotosCopia)) { const r = await Native.savePhoto(id, fotosCopia[id], m); if (r.ok) m = r.mapa; else fallos += 1; }
      setFotosMap(m);
      if (fallos) { showToast('Copia restaurada, pero ' + fallos + (fallos === 1 ? ' foto no se pudo guardar' : ' fotos no se pudieron guardar'), 'warn', 7000); return; }
    }
    showToast('Copia restaurada ✓');
  }, [persistNow, showToast]);
  const restoreBackup = useCallback(() => {
    let snap = backupRef.current;
    if (!snap) { try { snap = JSON.parse(localStorage.getItem(BACKUP_KEY)); } catch (e) { snap = null; } }
    if (!snap) { showToast('No hay copia anterior disponible', 'warn'); return; }
    replaceState(migrateState(snap));
    showToast('Estado anterior restaurado ✓');
  }, [persistNow, showToast]);
  const resetAll = useCallback(() => {
    backupPrev(stateRef.current);
    replaceState(stateFromDefaults(defaultData));
    showToast('Datos restablecidos');
  }, [persistNow, showToast]);

  /* ---------- objetivos ---------- */
  const suggestObjetivo = useCallback((id) => {
    const ex = stateRef.current.exercises[id]; if (!ex) return;
    const record = bestSerie1(ex);
    if (record === null) { showToast('Necesitas un peso registrado en la serie 1 antes de sugerir un objetivo.', 'warn'); return; }
    const objetivoKg = Math.round(record * 1.125 * 2) / 2; // +12,5%, redondeado a 0,5 kg
    updateExercise(id, { objetivo: { text: fmt(objetivoKg, 2) + ' kg (sugerido, +12,5%)', value: objetivoKg, sugerido: true } });
    showToast('Objetivo sugerido ✓');
  }, [updateExercise, showToast]);

  /* ---------- Fase 3: duplicar, registro diario, medidas, fotos de progreso, recordatorios ---------- */
  const duplicarDia = useCallback((dayId) => {
    const r = duplicarDiaPuro(stateRef.current, dayId);
    if (r.ok) commitDeshacible(() => r.state, 'Día duplicado ✓');
  }, [commitDeshacible]);
  const duplicarEjercicio = useCallback((dayId, exId) => {
    const r = duplicarEjercicioPuro(stateRef.current, dayId, exId);
    if (r.ok) commitDeshacible(() => r.state, 'Puesto otra vez en este día ✓');
  }, [commitDeshacible]);

  // Pasos, sueño y energía de un día (fecha AAAA-MM-DD)
  const setRegistroDia = useCallback((fecha, patch) => {
    commit((prev) => {
      const reg = { ...(prev.registro || {}) };
      const dia = { pasos: null, sueno: null, energia: null, ...(reg[fecha] || {}), ...patch };
      if (dia.pasos === null && dia.sueno === null && dia.energia === null) delete reg[fecha]; else reg[fecha] = dia;
      return { ...prev, registro: reg };
    });
  }, [commit]);

  // Registros de un ejercicio (historial): cambiar fecha y series, o borrarlo. Se identifica por su fecha exacta.
  const editRegistroEjercicio = useCallback((id, fechaOriginal, nuevaFecha, sets) => {
    commitDeshacible((prev) => {
      const ex = prev.exercises[id];
      if (!ex) return prev;
      const hist = (ex.history || []).map((h) => (h && !h.seed && h.date === fechaOriginal ? { ...h, date: new Date(nuevaFecha + 'T12:00:00').toISOString(), sets } : h));
      return { ...prev, exercises: { ...prev.exercises, [id]: { ...ex, history: hist } } };
    }, 'Registro actualizado ✓');
  }, [commitDeshacible]);
  const borrarRegistroEjercicio = useCallback((id, fechaOriginal) => {
    commitDeshacible((prev) => {
      const ex = prev.exercises[id];
      if (!ex) return prev;
      return { ...prev, exercises: { ...prev.exercises, [id]: { ...ex, history: (ex.history || []).filter((h) => !(h && !h.seed && h.date === fechaOriginal)) } } };
    }, 'Registro borrado');
  }, [commitDeshacible]);
  // Zonas de medidas: añadir, renombrar y quitar (quitar borra también sus medidas, con ↩ Deshacer)
  const addZonaMedida = useCallback((nombre, unidad) => {
    const cur = stateRef.current;
    const zonas = (cur.medidas && cur.medidas.zonas) || [];
    const id = idZonaNueva(nombre, zonas, uid);
    return commitDeshacible((prev) => ({ ...prev, medidas: { ...prev.medidas, zonas: zonas.concat([{ id, label: nombre, unidad }]) } }), '"' + nombre + '" añadida ✓');
  }, [commitDeshacible]);
  const renombrarZonaMedida = useCallback((id, nombre, unidad) => {
    commit((prev) => ({ ...prev, medidas: { ...prev.medidas, zonas: prev.medidas.zonas.map((z) => (z.id === id ? { ...z, label: nombre, unidad } : z)) } }));
  }, [commit]);
  const quitarZonaMedida = useCallback((id) => {
    const cur = stateRef.current;
    const nombre = ((cur.medidas.zonas || []).find((z) => z.id === id) || {}).label || id;
    const n = (cur.medidas.historial || []).filter((m) => m.tipo === id).length;
    commitDeshacible((prev) => ({ ...prev, medidas: { ...prev.medidas,
      zonas: prev.medidas.zonas.filter((z) => z.id !== id),
      historial: prev.medidas.historial.filter((m) => m.tipo !== id) } }), '"' + nombre + '" quitada' + (n ? ' · ' + n + ' medida(s) borradas' : ''));
  }, [commitDeshacible]);
  const addMedida = useCallback((tipo, valor, fecha) => {
    commit((prev) => ({ ...prev, medidas: { ...prev.medidas, historial: (prev.medidas.historial || []).concat([{ id: uid(), tipo, valor, date: fecha ? new Date(fecha + 'T12:00:00').toISOString() : new Date().toISOString() }]) } }));
  }, [commit]);
  const editMedida = useCallback((id, valor, fecha) => {
    commit((prev) => ({ ...prev, medidas: { ...prev.medidas, historial: prev.medidas.historial.map((m) => (m.id === id ? { ...m, valor, date: new Date(fecha + 'T12:00:00').toISOString() } : m)) } }));
  }, [commit]);
  const delMedida = useCallback((id) => {
    commit((prev) => ({ ...prev, medidas: { ...prev.medidas, historial: prev.medidas.historial.filter((m) => m.id !== id) } }));
  }, [commit]);

  // Fotos de progreso: la imagen va al mismo almacén que las de los ejercicios (clave "prog_<id>"); en los datos, la fecha y una nota
  const addFotoProgreso = useCallback(async (dataUrl, nota) => {
    const id = 'f' + uid();
    const r = await Native.savePhoto('prog_' + id, dataUrl, fotosRef.current);
    if (!r.ok) { showToast('No se pudo guardar la foto: almacenamiento lleno o bloqueado', 'warn'); return false; }
    setFotosMap(r.mapa);
    commit((prev) => ({ ...prev, fotosProgreso: (prev.fotosProgreso || []).concat([{ id, date: new Date().toISOString(), nota: nota || '' }]) }));
    showToast('Foto de progreso guardada ✓');
    return true;
  }, [commit, showToast]);
  // Cambia la fecha y la nota de una foto de progreso (la imagen no se toca)
  const editFotoProgreso = useCallback((id, fecha, nota) => {
    commit((prev) => ({ ...prev, fotosProgreso: (prev.fotosProgreso || []).map((f) => (f.id === id ? { ...f, date: new Date(fecha + 'T12:00:00').toISOString(), nota: String(nota || '').slice(0, 60) } : f)) }));
  }, [commit]);
  const delFotoProgreso = useCallback(async (id) => {
    const r = await Native.deletePhoto('prog_' + id, fotosRef.current);
    if (r.ok) setFotosMap(r.mapa);
    commit((prev) => ({ ...prev, fotosProgreso: (prev.fotosProgreso || []).filter((f) => f.id !== id) }));
  }, [commit]);

  // Recordatorios de entrenamiento: se programan avisos sueltos para las próximas semanas y se renuevan al abrir la app
  const programarRecordatorios = useCallback(async (cfg, silencioso) => {
    const prevIds = (stateRef.current.preferencias.recordatorios || {}).ids || [];
    // por si acaso, se cancelan también todos los ids posibles de recordatorios
    const todos = prevIds.length ? prevIds : Array.from({ length: 64 }, (_, i) => RECORDATORIO_ID_BASE + i);
    const avisos = cfg.activos ? proximosRecordatorios(cfg.dias, cfg.hora) : [];
    const r = await Native.programarRecordatorios(avisos, todos);
    const ids = r.ok ? avisos.map((a) => a.id) : [];
    commit((prev) => ({ ...prev, preferencias: { ...prev.preferencias, recordatorios: { activos: !!cfg.activos, dias: cfg.dias, hora: cfg.hora, ids } } }));
    if (!silencioso) {
      if (!cfg.activos) showToast('Recordatorios desactivados');
      else if (r.ok) showToast('Recordatorios programados ✓ (' + avisos.length + ' avisos en las próximas semanas)');
      else if (r.motivo === 'permiso') showToast('Sin permiso de notificaciones: actívalo en Ajustes del móvil → Apps → Mi Rutina → Notificaciones.', 'warn', 8000);
      else if (r.motivo === 'web') showToast('Los recordatorios solo funcionan en la app de Android.', 'warn', 6000);
      else showToast('No se pudieron programar los recordatorios', 'warn');
    }
    return r;
  }, [commit, showToast]);
  // Al abrir la app (y al volver a ella) se renuevan, para que siempre haya avisos para las próximas semanas
  const recordatoriosActivos = !!(state && state.preferencias && state.preferencias.recordatorios && state.preferencias.recordatorios.activos);
  useEffect(() => {
    if (!recordatoriosActivos || !Native.isNative()) return undefined;
    const renovar = () => { const c = stateRef.current.preferencias.recordatorios; if (c && c.activos) programarRecordatorios(c, true); };
    renovar();
    const quitar = Native.onAppStateChange((activa) => { if (activa) renovar(); });
    return quitar;
  }, [recordatoriosActivos]);

  /* ---------- temporizador de descanso ----------
     Cuenta con la hora real (Date.now). En el móvil además programa una notificación para el final,
     que suena aunque la pantalla esté bloqueada o la app cerrada. */
  const programarAviso = useCallback(async (end) => {
    const r = await Native.scheduleNotification({ ...NOTIF_DESCANSO, at: end });
    let exacto = null;
    if (r.ok) { const st = await Native.notificationStatus(); exacto = st.exacto; }
    const t = timerRef.current;
    if (t && t.end === end) {
      const nt = { ...t, notif: { ok: !!r.ok, motivo: r.motivo || null, exacto } };
      timerRef.current = nt; setTimer(nt);
      if (r.motivo === 'permiso') showToast('Sin permiso de notificaciones: el aviso solo sonará con la app abierta. Actívalo en Ajustes del móvil → Apps → Mi Rutina → Notificaciones.', 'warn', 8000);
    }
  }, [showToast]);
  const startTimer = useCallback((sec) => {
    Native.unlockAudio(); // se llama dentro del toque: así el pitido final puede sonar
    const end = Date.now() + sec * 1000;
    const t = { end, total: sec, notif: null };
    timerRef.current = t; setTimer(t); setNowMs(Date.now());
    programarAviso(end);
  }, [programarAviso]);
  const addTimer = useCallback((sec) => {
    const t = timerRef.current; if (!t) return;
    const end = Math.max(Date.now() + 1000, t.end + sec * 1000);
    const nt = { ...t, end, total: Math.max(5, t.total + sec) };
    timerRef.current = nt; setTimer(nt);
    programarAviso(end);
  }, [programarAviso]);
  const stopTimer = useCallback(() => { Native.cancelNotification(NOTIF_DESCANSO.id); timerRef.current = null; setTimer(null); }, []);
  useEffect(() => {
    if (!timer) return undefined;
    let done = false;
    const check = () => {
      const now = Date.now();
      setNowMs(now);
      const t = timerRef.current;
      if (!done && t && now >= t.end) {
        done = true;
        const conNotificacion = !!(t.notif && t.notif.ok);
        timerRef.current = null; setTimer(null); setTimerOpen(false);
        Native.vibrate(800);
        if (!conNotificacion) Native.beep(); // si hay notificación, ya suena ella (no se duplica el sonido)
        showToast('¡Descanso terminado! Empieza la siguiente serie', 'pr');
      }
    };
    const iv = setInterval(check, 250);
    const onVis = () => { if (document.visibilityState === 'visible') check(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(iv); document.removeEventListener('visibilitychange', onVis); };
  }, [timer, showToast]);

  if (!state) {
    return <div style={{ background: T.bg, height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><div className="font-display" style={{ color: T.text, fontSize: 24, fontWeight: 700, letterSpacing: '-0.01em' }}>CARGANDO TU RUTINA…</div></div>;
  }

  // Los músculos del usuario son el catálogo que usa toda la pantalla (selector, colores, Diana…)
  aplicarCatalogo(state.musculos);
  // Tema de color y tamaño de letra (Ajustes → Apariencia)
  aplicarTema(state.preferencias && state.preferencias.tema, state.preferencias && state.preferencias.letra);

  const ctx = {
    state, commit, fotos, setFoto, delFoto, ponerImagen, showToast, askConfirm,
    updateExercise, updateCardio, addCardio, removeCardio,
    setActiveDay, setActiveTab, toggleEditMode, updateDay, addDay, removeDay, moveDay,
    anadirDeCatalogo, cambiarPorOtro, removeFromDay, moveExercise, addSerie, removeSerieAt,
    saveEntry, confirmarSerie, actualizarPeso, terminarEntreno, marcarEntrenoHecho, logPeso, guardarFormulario, resetAll, importObj, restoreBackup, restaurarCopiaJson, hasBackup,
    suggestObjetivo, setPreferencia, setObjetivoPeso, commitDeshacible, persistencia, pedirPersistencia,
    duplicarDia, duplicarEjercicio, setRegistroDia, addMedida, editMedida, delMedida, addZonaMedida, renombrarZonaMedida, quitarZonaMedida, editRegistroEjercicio, borrarRegistroEjercicio, addFotoProgreso, delFotoProgreso, editFotoProgreso, programarRecordatorios,
    timer, nowMs, startTimer, addTimer, stopTimer, hoy: ymd(new Date()),
    dentroDia, setDentroDia, gimVisto: gimVista && gimDe(state, { gym: gimVista }) === gimVista ? gimVista : gimnasioDe(state, ymd(new Date())), setGimVista,
    crearGimnasio, renombrarGimnasio, quitarGimnasio, copiarDiaAqui, elegirEntreno, entrenarEn, heEntrenado, hiceOtro, noHeIdo, alternarSaltado, verApuntados, noLoComi, reprogramarAvisos, hacerCopiaAuto, claude, enviarAClaude, conectarClaude, desconectarClaude, abrirRecurso, revisarAhora: revisar, abrirAjustes: () => setScreen('settings'), abrirDescanso: () => setTimerOpen(true),
  };

  const TABS = [
    { id: 'hoy', label: 'Hoy', icono: 'hoy' },
    { id: 'rutina', label: 'Entreno', icono: 'pesa' },
    { id: 'comida', label: 'Comida', icono: 'comida' },
    { id: 'progreso', label: 'Progreso', icono: 'grafica' },
    { id: 'mas', label: 'Más', icono: 'mas' },
  ];
  const TITULOS = { rutina: 'Entreno', comida: 'Comida', progreso: 'Progreso', mas: 'Más', fisico: 'Diana', extras: RECURSOS[recursoDe(state)][0] };
  const editando = !!state.meta.editMode;
  const tab = state.meta.activeTab;
  const deMas = tab === 'fisico' || tab === 'extras';

  const enPortada = tab === 'hoy';
  const boton = enPortada ? { background: 'rgba(11,22,21,0.72)' } : undefined;
  const botones = (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
      <button onClick={toggleEditMode} title={editando ? 'Bloquear edición' : 'Desbloquear edición'} aria-label={editando ? 'Bloquear edición' : 'Desbloquear edición'} aria-pressed={editando} className="font-body hbtn"
        style={editando ? { background: '#F5B54A', color: '#2A1B00' } : boton}><Icono n={editando ? 'abierto' : 'candado'} size={20} /></button>
      <button onClick={() => setTimerOpen(true)} title="Descanso entre series" aria-label="Descanso entre series" className="font-body hbtn num" style={timer ? { width: 'auto', padding: '0 14px', gap: 6, fontSize: 15, background: 'var(--ac)', color: '#06201B' } : boton}><Icono n="reloj" size={20} />{timer ? fmtMS(timer.end - nowMs) : ''}</button>
      <button onClick={() => setScreen('settings')} title="Ajustes" aria-label="Ajustes" className="font-body hbtn" style={boton}><Icono n="ajustes" size={20} /></button>
    </div>
  );

  return (
    <GymContext.Provider value={ctx}>
      <GlobalStyle />
      <div style={{ height: '100%', maxWidth: 460, margin: '0 auto', position: 'relative', display: 'flex', flexDirection: 'column', overflow: 'hidden', color: T.text }} className="font-body">
        <Toast toast={toast} />
        <ConfirmDialog dlg={confirmDlg} onClose={() => setConfirmDlg(null)} />
        {!String(state.formulario.nombre || '').trim() && <Bienvenida />}
        {timerOpen && <TimerModal timer={timer} nowMs={nowMs} startTimer={startTimer} addTimer={addTimer} stopTimer={stopTimer} onClose={() => setTimerOpen(false)} />}

        {screen === 'settings' ? (
          <div className="gt-scroll" style={{ overflowY: 'auto', flex: 1, paddingBottom: 'calc(var(--safe-bottom) + var(--kb-pad, 0px))' }}>
            <div style={{ padding: 'calc(14px + var(--safe-top)) 16px 0', display: 'flex', justifyContent: 'flex-end' }}>
              <button onClick={() => setScreen('main')} className="font-body btn btn-ghost" style={{ padding: '8px 14px', borderRadius: 999 }}>✕ Cerrar</button>
            </div>
            <AjustesScreen onClose={() => setScreen('main')} />
          </div>
        ) : (
          <>
            {!enPortada && (
              <div style={{ padding: 'calc(14px + var(--safe-top)) 16px 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  {deMas && <button onClick={() => setActiveTab('mas')} aria-label="Volver a Más" className="hbtn"><Icono n="chevron" size={20} style={{ transform: 'rotate(180deg)' }} /></button>}
                  <h1 className="font-display" style={{ margin: 0, fontSize: deMas ? (TITULOS[tab].length > 9 ? 'min(22px, 5.1vw)' : 'min(24px, 6.2vw)') : 'min(29px, 7.4vw)', fontWeight: 780, letterSpacing: '-0.025em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{TITULOS[tab]}</h1>
                </div>
                {botones}
              </div>
            )}

            <div key={tab} className="gt-scroll" style={{ padding: '0 16px calc(24px + var(--kb-pad, 0px))', overflowY: 'auto', overflowX: 'hidden', flex: 1, minHeight: 0 }}>
              {!enPortada && <AvisoCopiaWeb />}
              {tab === 'hoy' && <HoyTab botones={botones} />}
              {tab === 'rutina' && <EntrenoTab />}
              {tab === 'progreso' && <ProgresoTab />}
              {tab === 'fisico' && <DianaFisicaTab />}
              {tab === 'comida' && <ComidaTab />}
              {tab === 'extras' && <ExtrasTab />}
              {tab === 'mas' && <MasTab />}
            </div>

            <nav style={{ flexShrink: 0, background: 'var(--caja)', borderTop: '1px solid var(--line)', display: 'flex', padding: '6px 4px calc(6px + var(--safe-bottom))' }}>
              {TABS.map((t) => {
                const active = tab === t.id || (t.id === 'mas' && deMas);
                return (
                  <button key={t.id} onClick={() => setActiveTab(t.id)} aria-current={active ? 'page' : undefined} style={{ flex: 1, minWidth: 0, minHeight: 54, background: 'transparent', border: 'none', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 3, padding: 0, cursor: 'pointer', color: active ? 'var(--ac)' : 'var(--dim)' }}>
                    <Icono n={t.icono} size={24} grosor={active ? 2.2 : 1.8} />
                    <span className="font-body" style={{ fontSize: 13, fontWeight: 650 }}>{t.label}</span>
                  </button>
                );
              })}
            </nav>
          </>
        )}
      </div>
    </GymContext.Provider>
  );
}
