import React, { useMemo, useState } from 'react';
import { Chip, Cuantos, Label, Modal, useGym } from './ui.jsx';
import { Icono } from './Icono.jsx';
import { CATS, CAT_IDS, catInfo, idsParaElegir } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { IMG_EJERCICIOS } from '../data/imagenes.js';
import { EJERCICIOS, buscarOParecidos, ejercicioDe } from '../data/ejercicios.js';
import { plano } from '../data/buscador.js';
import { LupaFoto } from './Foto.jsx';

/* =========================================================================
   ELEGIR EJERCICIO: listado completo por músculo, con buscador (vale cualquiera de sus nombres; si no está, propone los
   que más se parecen) y con filtros: en casa, calistenia, a los dos lados o a uno.
   Los que ya están en ese día salen marcados y se pueden repetir (cada vez lleva sus series, su peso y su historial).
   menos: el que se está cambiando por otro, que no sale. onElegir recibe { id, nombre, cat, uni }; los creados a mano van sin id.
   ========================================================================= */
const LADOS = { dos: 'Los dos lados', uno: 'Un brazo o una pierna' };
const FILTROS = [
  ['todos', 'Todos', () => true], ['casa', 'En casa', (e) => e.casa], ['calistenia', 'Calistenia', (e) => e.calistenia],
  ['dos', LADOS.dos, (e) => !e.uni], ['uno', LADOS.uno, (e) => e.uni],
];
// Cuántos hay con cada filtro y, dentro de un filtro, en cada músculo
const cuantosCon = (k) => EJERCICIOS.filter(FILTROS.find((f) => f[0] === k)[2]);
const CARDIO = /\b(?:cardio|comba|saltar|correr|carrera|trotar|cinta|caminadora|bici|bicicleta estatica|spinning|eliptica|escaladora|natacion|nadar|andar|caminar|caminata)\b/;

export function ElegirEjercicio({ titulo, boton, dayId, menos, catInicial, onElegir, onClose }) {
  const { state } = useGym();
  const [texto, setTexto] = useState('');
  const [musculo, setMusculo] = useState(catInicial || 'todos');
  const [filtro, setFiltro] = useState('todos');
  const [aMano, setAMano] = useState(false);

  const day = state.days.find((d) => d.id === dayId);
  const deCatalogo = (id) => (ejercicioDe((state.exercises[id] || {}).name) || {}).id;
  const veces = {}; // los que ya tienes en este día: { idDelCatálogo: cuántas veces }
  ((day && day.ids) || []).forEach((id) => { const c = deCatalogo(id); if (c) veces[c] = (veces[c] || 0) + 1; });
  const { grupos, parecidos } = useMemo(() => {
    const fuera = menos ? deCatalogo(menos) : null;
    const r = buscarOParecidos(texto);
    const lista = r.lista.filter((e) => e.id !== fuera && FILTROS.find((f) => f[0] === filtro)[2](e));
    // No hay ninguno que se llame así: los que más se parecen, del más al menos parecido
    if (r.parecidos) return { grupos: lista.length ? [['parecidos', lista]] : [], parecidos: true };
    const por = {};
    // Si escribes, se busca en todos los músculos. Los de un músculo que borraste de tu lista van a "Otros".
    lista.forEach((e) => { const c = CATS[e.cat] ? e.cat : 'otros'; if (texto.trim() || musculo === 'todos' || musculo === c) (por[c] = por[c] || []).push(e); });
    return { grupos: idsParaElegir().concat(['otros']).filter((c) => por[c]).map((c) => [c, por[c]]), parecidos: false };
  }, [menos, state.exercises, texto, musculo, filtro]);
  const conFiltro = useMemo(() => cuantosCon(filtro), [filtro]);
  const deMusculo = (k) => conFiltro.filter((e) => e.cat === k).length;
  const esCardio = (parecidos || !grupos.length) && CARDIO.test(plano(texto));

  if (aMano) {
    return (
      <Modal title="Crear un ejercicio" onClose={() => setAMano(false)}>
        <AMano nombreInicial={texto} catInicial={musculo === 'todos' ? CAT_IDS[0] : musculo} boton={boton} onElegir={onElegir} />
      </Modal>
    );
  }
  return (
    <Modal title={titulo} onClose={onClose}>
      <div data-testid="catalogo-ejercicios">
        <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar: press, jalón, búlgara…" aria-label="Buscar ejercicio" className="font-body inp" style={{ fontSize: 16, minHeight: 50 }} />
        <div style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '12px -16px 0', padding: '0 16px' }} className="sin-barra">
          {FILTROS.map(([k, t]) => <Chip key={k} active={filtro === k} onClick={() => setFiltro(k)}>{t}<Cuantos n={cuantosCon(k).length} /></Chip>)}
        </div>
        {!texto.trim() && (
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '8px -16px 0', padding: '0 16px' }} className="sin-barra" role="group" aria-label="Músculo">
            <Chip active={musculo === 'todos'} onClick={() => setMusculo('todos')}>Todo el cuerpo<Cuantos n={conFiltro.length} /></Chip>
            {idsParaElegir().map((k) => <Chip key={k} active={musculo === k} onClick={() => setMusculo(k)} accent={catInfo(CATS, k).color}>{catInfo(CATS, k).label}<Cuantos n={deMusculo(k)} /></Chip>)}
          </div>
        )}
        {!texto.trim() && <p data-testid="total-ejercicios" style={{ color: T.muted, fontSize: 15, lineHeight: 1.4, margin: '12px 0 0' }}><b className="num" style={{ color: T.text }}>{EJERCICIOS.length}</b> ejercicios en la app</p>}
        <button type="button" onClick={() => setAMano(true)} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 12 }}>Crear uno que no está en la lista</button>
        {esCardio && <div style={{ color: T.text, fontSize: 15, lineHeight: 1.5, background: 'var(--caja)', borderRadius: 18, padding: '14px 16px', marginTop: 14 }}>¿Es cardio? Se lleva aparte, en <b>Entreno → Cardio</b>.</div>}
        {!grupos.length && !esCardio && (
          <div style={{ color: T.muted, fontSize: 15, lineHeight: 1.5, textAlign: 'center', padding: '28px 12px' }}>
            {filtro === 'todos' ? 'No hay ninguno así. Prueba con otra palabra o créalo tú.' : 'Con «' + FILTROS.find((f) => f[0] === filtro)[1] + '» no hay ninguno' + (texto.trim() ? ' así.' : ' de este músculo.')}
            {filtro !== 'todos' && <button type="button" onClick={() => setFiltro('todos')} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 14 }}>Quitar el filtro</button>}
          </div>
        )}
        {grupos.map(([c, lista]) => {
          const m = c === 'parecidos' ? { label: 'Los que más se parecen' } : c === 'otros' ? { label: 'Otros', color: '#94A3B8' } : catInfo(CATS, c);
          return (
            <section key={c}>
              <h3 style={{ margin: '22px 0 10px', fontSize: 18, fontWeight: 750, letterSpacing: '-0.01em', display: 'flex', alignItems: 'baseline', gap: 8 }}>{m.label}{!parecidos && <span className="num" style={{ color: T.muted, fontSize: 14, fontWeight: 600 }}>{lista.length}</span>}</h3>
              {parecidos && <p style={{ color: T.muted, fontSize: 15, lineHeight: 1.45, margin: '-4px 0 12px' }}>No hay ninguno que se llame «{texto.trim()}».</p>}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {lista.map((e) => {
                  const color = m.color || catInfo(CATS, e.cat).color;
                  return (
                    <button key={e.id} type="button" data-ejercicio={e.id} onClick={() => onElegir({ id: e.id, nombre: e.nombre, cat: CATS[e.cat] ? e.cat : CAT_IDS[0], uni: e.uni })} className="tocable font-body"
                      style={{ position: 'relative', border: 0, padding: 0, borderRadius: 18, overflow: 'hidden', background: 'var(--caja)', color: T.text, textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}>
                      {IMG_EJERCICIOS[e.id]
                        ? <img src={IMG_EJERCICIOS[e.id]} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block', filter: 'brightness(1.3)' }} />
                        : <span style={{ width: '100%', aspectRatio: '2', display: 'flex', alignItems: 'center', justifyContent: 'center', background: color + '1f', color }}><Icono n="pesa" size={32} /></span>}
                      <LupaFoto src={IMG_EJERCICIOS[e.id]} titulo={e.nombre} brillo={1.3} style={{ top: 6, right: 6 }} />
                      <span style={{ padding: '10px 12px 12px', lineHeight: 1.25 }}>
                        <b style={{ fontWeight: 650, fontSize: 15 }}>{e.nombre}</b>
                        {e.uni && <span style={{ display: 'block', color: T.muted, fontSize: 13, marginTop: 3 }}>Un lado cada vez</span>}
                        {veces[e.id] > 0 && <span data-testid="ya-en-el-dia" style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--ac-claro)', fontSize: 13, fontWeight: 650, marginTop: 4 }}><Icono n="check" size={14} grosor={2.6} />{veces[e.id] > 1 ? 'Puesto ' + veces[e.id] + ' veces' : 'Ya puesto'}</span>}
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </Modal>
  );
}

function AMano({ nombreInicial, catInicial, boton, onElegir }) {
  const [nombre, setNombre] = useState(nombreInicial.trim());
  const [cat, setCat] = useState(catInicial);
  const [uni, setUni] = useState(false);
  return (
    <div>
      <Label>Nombre</Label>
      <input type="text" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="ej. Press militar" className="font-body inp" style={{ marginBottom: 14, fontSize: 16 }} />
      <Label>Músculo (el ejercicio cuenta solo para este)</Label>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 14 }}>
        {idsParaElegir().map((k) => <Chip key={k} active={cat === k} onClick={() => setCat(k)} accent={catInfo(CATS, k).color}>{catInfo(CATS, k).label}</Chip>)}
      </div>
      <Label>Cómo se hace</Label>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
        <Chip active={!uni} onClick={() => setUni(false)}>{LADOS.dos}</Chip>
        <Chip active={uni} onClick={() => setUni(true)}>{LADOS.uno}</Chip>
      </div>
      <button disabled={!nombre.trim()} onClick={() => onElegir({ nombre: nombre.trim(), cat, uni })} className="font-body btn btn-primary" style={{ width: '100%' }}>{boton}</button>
    </div>
  );
}
