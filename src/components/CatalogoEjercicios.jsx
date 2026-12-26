import React from 'react';
import { Label, useGym } from './ui.jsx';
import { Icono } from './Icono.jsx';
import { CATS, catInfo } from '../data/catalog.js';
import { T } from '../data/theme.js';
import { IMG_EJERCICIOS } from '../data/imagenes.js';
import { buscarEjercicios, ejercicioDe } from '../data/ejercicios.js';

/* Ejercicios para elegir con un toque: los del músculo marcado o los que coinciden con lo que escribes.
   Los que ya están en ese día no salen. */
export function CatalogoEjercicios({ texto, cat, dayId, onElegir }) {
  const { state } = useGym();
  const day = state.days.find((d) => d.id === dayId);
  const puestos = ((day && day.ids) || []).map((id) => ejercicioDe((state.exercises[id] || {}).name)).filter(Boolean).map((e) => e.id);
  const lista = buscarEjercicios(texto, cat).filter((e) => !puestos.includes(e.id));
  if (!lista.length) return null;
  return (
    <div data-testid="catalogo-ejercicios" style={{ marginTop: 18 }}>
      <Label>O elige uno del catálogo</Label>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {lista.map((e) => {
          // Si borraste ese músculo de tu lista, se usa el que tengas marcado
          const suCat = CATS[e.cat] ? e.cat : cat;
          const color = catInfo(CATS, suCat).color;
          return (
            <button key={e.id} type="button" onClick={() => onElegir({ nombre: e.nombre, cat: suCat })} className="tocable font-body"
              style={{ border: 0, padding: 0, borderRadius: 16, overflow: 'hidden', background: 'var(--caja2)', color: T.text, textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column' }}>
              {IMG_EJERCICIOS[e.id]
                ? <img src={IMG_EJERCICIOS[e.id]} alt="" loading="lazy" style={{ width: '100%', aspectRatio: '4 / 3', objectFit: 'cover', display: 'block' }} />
                : <span style={{ width: '100%', aspectRatio: '4 / 3', display: 'flex', alignItems: 'center', justifyContent: 'center', background: color + '1f', color }}><Icono n="pesa" size={34} /></span>}
              <span style={{ padding: '9px 11px 11px', fontWeight: 650, fontSize: 14.5, lineHeight: 1.25 }}>{e.nombre}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
