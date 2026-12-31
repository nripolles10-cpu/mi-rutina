import React, { useMemo, useState } from 'react';
import { Chip, Cuantos, Modal, useGym } from './ui.jsx';
import { Icono } from './Icono.jsx';
import { CATS, CAT_IDS, catInfo, idsParaElegir } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { IMG_EJERCICIOS } from '../data/imagenes.js';
import { EJERCICIOS, buscarOParecidos, imagenAutomatica, idSegunLado, parecidosA } from '../data/ejercicios.js';
import { LupaFoto } from './Foto.jsx';

/* =========================================================================
   ELEGIR LA FOTO DE UN EJERCICIO entre todas las de la app. Solo cambia la foto: el nombre, los pesos y el
   historial se quedan igual. Arriba, las que más se parecen a su nombre; debajo, todas por músculo.
   ========================================================================= */
function Rejilla({ lista, puesta, onElegir }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(104px, 1fr))', gap: 10 }}>
      {lista.map((e) => {
        const on = e.id === puesta;
        return (
          <button key={e.id} type="button" data-foto={e.id} aria-pressed={on} onClick={() => onElegir(e)} className="tocable font-body"
            style={{ position: 'relative', padding: 0, borderRadius: 16, overflow: 'hidden', background: 'var(--caja)', color: T.text, display: 'flex', flexDirection: 'column', boxShadow: on ? '0 0 0 3px ' + T.cyan : undefined }}>
            <img src={IMG_EJERCICIOS[e.id]} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '1', objectFit: 'cover', display: 'block', filter: 'brightness(1.3)' }} />
            <LupaFoto src={IMG_EJERCICIOS[e.id]} titulo={e.nombre} brillo={1.3} style={{ top: 4, right: 4, width: 36, height: 36 }} />
            <span style={{ padding: '8px 9px 10px', fontSize: 13.5, fontWeight: 650, lineHeight: 1.22, overflowWrap: 'anywhere' }}>
              {on && <span style={{ display: 'block', color: T.cyan, fontSize: 13, marginBottom: 2 }}>Puesta ✓</span>}
              {e.nombre}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const Titulo = ({ children, n }) => <h3 style={{ margin: '22px 0 10px', fontSize: 18, fontWeight: 750, letterSpacing: '-0.01em', lineHeight: 1.25 }}>{children}{n !== undefined && <span className="num" style={{ color: T.muted, fontSize: 14, fontWeight: 600, marginLeft: 8 }}>{n}</span>}</h3>;

const CON_FOTO = EJERCICIOS.filter((e) => IMG_EJERCICIOS[e.id]);

export function ElegirFoto({ id, onClose }) {
  const { state, fotos, ponerImagen } = useGym();
  const ex = state.exercises[id];
  const [texto, setTexto] = useState('');
  const [musculo, setMusculo] = useState('todos');
  const nombre = ex ? ex.name : '', cat = ex ? ex.cat : '';

  const parecidas = useMemo(() => parecidosA(nombre, cat, 6).filter((e) => IMG_EJERCICIOS[e.id]), [nombre, cat]);
  const { grupos, sinNombre } = useMemo(() => {
    const por = {};
    const r = buscarOParecidos(texto), lista = r.lista.filter((e) => IMG_EJERCICIOS[e.id]);
    if (r.parecidos) return { grupos: lista.length ? [['parecidas', lista]] : [], sinNombre: true };
    // Si escribes, se busca en todos los músculos
    lista.forEach((e) => { const c = CATS[e.cat] ? e.cat : 'otros'; if (texto.trim() || musculo === 'todos' || musculo === c) (por[c] = por[c] || []).push(e); });
    // El músculo del ejercicio, el primero
    return { grupos: [cat].concat(CAT_IDS.filter((c) => c !== cat), ['otros']).filter((c) => por[c]).map((c) => [c, por[c]]), sinNombre: false };
  }, [texto, musculo, cat]);
  if (!ex) return null;

  const propia = !!(fotos && fotos[id]);
  const auto = imagenAutomatica(id, ex);
  const elegida = ex.imagen && IMG_EJERCICIOS[ex.imagen] ? ex.imagen : null;
  const puesta = elegida || (!propia && auto ? idSegunLado(auto.id, ex.lado || auto.lado) : null);
  const poner = (imagen) => { ponerImagen(id, imagen); onClose(); };
  const elegir = (e) => (e.id === puesta ? onClose() : poner(e.id));

  return (
    <Modal title="Elegir foto" onClose={onClose}>
      <div data-testid="elegir-foto">
        <p style={{ color: T.muted, fontSize: 15, lineHeight: 1.45, margin: '0 0 12px' }}>Para <b style={{ color: T.text }}>{nombre}</b>. Solo cambia la foto: el nombre, los pesos y el historial se quedan igual.</p>
        <input type="search" value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Buscar: press, jalón, búlgara…" aria-label="Buscar foto" className="font-body inp" style={{ fontSize: 16, minHeight: 50 }} />
        {elegida && <button type="button" onClick={() => poner(null)} className="font-body btn btn-ghost" style={{ width: '100%', marginTop: 12 }}><Icono n={propia ? 'camara' : 'varita'} size={18} />{propia ? 'Volver a mi foto' : 'Quitar la que elegí'}</button>}
        {!texto.trim() && parecidas.length > 0 && (
          <section data-testid="fotos-parecidas">
            <Titulo>Las que más se parecen</Titulo>
            <Rejilla lista={parecidas} puesta={puesta} onElegir={elegir} />
          </section>
        )}
        {!texto.trim() && (
          <>
            <Titulo>Todas las fotos</Titulo>
            <div style={{ display: 'flex', gap: 6, overflowX: 'auto', margin: '0 -16px', padding: '0 16px' }} className="sin-barra" role="group" aria-label="Músculo">
              <Chip active={musculo === 'todos'} onClick={() => setMusculo('todos')}>Todo el cuerpo<Cuantos n={CON_FOTO.length} /></Chip>
              {idsParaElegir().map((k) => <Chip key={k} active={musculo === k} onClick={() => setMusculo(k)} accent={catInfo(CATS, k).color}>{catInfo(CATS, k).label}<Cuantos n={CON_FOTO.filter((e) => e.cat === k).length} /></Chip>)}
            </div>
          </>
        )}
        {!grupos.length && <div style={{ color: T.muted, fontSize: 15, lineHeight: 1.5, textAlign: 'center', padding: '28px 12px' }}>{texto.trim() ? 'No hay ninguna así. Prueba con otra palabra.' : 'No hay fotos de este músculo. Mira en «Todo el cuerpo».'}</div>}
        {grupos.map(([c, lista]) => (
          <section key={c}>
            <Titulo n={sinNombre ? undefined : lista.length}>{sinNombre ? 'Las que más se parecen' : c === 'otros' ? 'Otros' : catInfo(CATS, c).label}</Titulo>
            <Rejilla lista={lista} puesta={puesta} onElegir={elegir} />
          </section>
        ))}
      </div>
    </Modal>
  );
}
