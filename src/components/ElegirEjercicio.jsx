import React, { useMemo, useState } from 'react';
import { Chip, Label, Modal, useGym } from './ui.jsx';
import { Icono } from './Icono.jsx';
import { CATS, CAT_IDS, catInfo } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { IMG_EJERCICIOS } from '../data/imagenes.js';
import { buscarEjercicios, ejercicioDe } from '../data/ejercicios.js';
import { LupaFoto } from './Foto.jsx';

/* =========================================================================
   ELEGIR EJERCICIO: listado completo por músculo, con buscador y con variantes a uno o a los dos lados.
   Los que ya están en ese día salen marcados y se pueden repetir (cada vez lleva sus series, su peso y su historial).
   menos: el que se está cambiando por otro, que no sale. onElegir recibe { id, nombre, cat, uni }; los creados a mano van sin id.
   ========================================================================= */
const LADOS = [['todos', 'Todos'], ['dos', 'Los dos lados'], ['uno', 'Un brazo o una pierna']];

export function ElegirEjercicio({ titulo, boton, dayId, menos, catInicial, onElegir, onClose }) {
  const { state } = useGym();
  const [texto, setTexto] = useState('');
  const [musculo, setMusculo] = useState(catInicial || 'todos');
  const [lado, setLado] = useState('todos');
  const [aMano, setAMano] = useState(false);

  const day = state.days.find((d) => d.id === dayId);
  const deCatalogo = (id) => (ejercicioDe((state.exercises[id] || {}).name) || {}).id;
  const veces = {}; // los que ya tienes en este día: { idDelCatálogo: cuántas veces }
  ((day && day.ids) || []).forEach((id) => { const c = deCatalogo(id); if (c) veces[c] = (veces[c] || 0) + 1; });
  const grupos = useMemo(() => {
    const fuera = menos ? deCatalogo(menos) : null;
    const lista = buscarEjercicios(texto).filter((e) => e.id !== fuera && (lado === 'todos' || e.uni === (lado === 'uno')));
    const por = {};
    // Si escribes, se busca en todos los músculos. Los de un músculo que borraste de tu lista van a "Otros".
    lista.forEach((e) => { const c = CATS[e.cat] ? e.cat : 'otros'; if (texto.trim() || musculo === 'todos' || musculo === c) (por[c] = por[c] || []).push(e); });
    return CAT_IDS.concat(['otros']).filter((c) => por[c]).map((c) => [c, por[c]]);
  }, [menos, state.exercises, texto, musculo, lado]);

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
          {LADOS.map(([k, t]) => <Chip key={k} active={lado === k} onClick={() => setLado(k)}>{t}</Chip>)}
        </div>
        {!texto.trim() && (
          <div style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '8px -16px 0', padding: '0 16px' }} className="sin-barra" role="group" aria-label="Músculo">
            <Chip active={musculo === 'todos'} onClick={() => setMusculo('todos')}>Todo el cuerpo</Chip>
            {CAT_IDS.map((k) => <Chip key={k} active={musculo === k} onClick={() => setMusculo(k)} accent={catInfo(CATS, k).color}>{catInfo(CATS, k).label}</Chip>)}
          </div>
        )}
        <button type="button" onClick={() => setAMano(true)} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 12 }}>Crear uno que no está en la lista</button>
        {!grupos.length && <div style={{ color: T.muted, fontSize: 15, lineHeight: 1.5, textAlign: 'center', padding: '28px 12px' }}>No hay ninguno así. Prueba con otra palabra o créalo tú.</div>}
        {grupos.map(([c, lista]) => {
          const m = c === 'otros' ? { label: 'Otros', color: '#94A3B8' } : catInfo(CATS, c);
          return (
            <section key={c}>
              <h3 style={{ margin: '22px 0 10px', fontSize: 18, fontWeight: 750, letterSpacing: '-0.01em', display: 'flex', alignItems: 'baseline', gap: 8 }}>{m.label}<span className="num" style={{ color: T.muted, fontSize: 14, fontWeight: 600 }}>{lista.length}</span></h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {lista.map((e) => (
                  <button key={e.id} type="button" data-ejercicio={e.id} onClick={() => onElegir({ id: e.id, nombre: e.nombre, cat: CATS[e.cat] ? e.cat : CAT_IDS[0], uni: e.uni })} className="tocable font-body"
                    style={{ position: 'relative', border: 0, padding: 0, borderRadius: 18, overflow: 'hidden', background: 'var(--caja)', color: T.text, textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}>
                    {IMG_EJERCICIOS[e.id]
                      ? <img src={IMG_EJERCICIOS[e.id]} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block', filter: 'brightness(1.3)' }} />
                      : <span style={{ width: '100%', aspectRatio: '2', display: 'flex', alignItems: 'center', justifyContent: 'center', background: m.color + '1f', color: m.color }}><Icono n="pesa" size={32} /></span>}
                    <LupaFoto src={IMG_EJERCICIOS[e.id]} titulo={e.nombre} brillo={1.3} style={{ top: 6, right: 6 }} />
                    <span style={{ padding: '10px 12px 12px', lineHeight: 1.25 }}>
                      <b style={{ fontWeight: 650, fontSize: 15 }}>{e.nombre}</b>
                      {e.uni && <span style={{ display: 'block', color: T.muted, fontSize: 13, marginTop: 3 }}>Un lado cada vez</span>}
                      {veces[e.id] > 0 && <span data-testid="ya-en-el-dia" style={{ display: 'flex', alignItems: 'center', gap: 4, color: 'var(--ac-claro)', fontSize: 13, fontWeight: 650, marginTop: 4 }}><Icono n="check" size={14} grosor={2.6} />{veces[e.id] > 1 ? 'Puesto ' + veces[e.id] + ' veces' : 'Ya puesto'}</span>}
                    </span>
                  </button>
                ))}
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
        {CAT_IDS.map((k) => <Chip key={k} active={cat === k} onClick={() => setCat(k)} accent={catInfo(CATS, k).color}>{catInfo(CATS, k).label}</Chip>)}
      </div>
      <Label>Cómo se hace</Label>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 20 }}>
        <Chip active={!uni} onClick={() => setUni(false)}>{LADOS[1][1]}</Chip>
        <Chip active={uni} onClick={() => setUni(true)}>{LADOS[2][1]}</Chip>
      </div>
      <button disabled={!nombre.trim()} onClick={() => onElegir({ nombre: nombre.trim(), cat, uni })} className="font-body btn btn-primary" style={{ width: '100%' }}>{boton}</button>
    </div>
  );
}
