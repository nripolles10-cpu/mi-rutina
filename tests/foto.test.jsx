// Ampliar fotos: al tocar una imagen se abre a pantalla completa, y las tarjetas que se tocan para elegir llevan lupa.
import { describe, test, expect, beforeEach, afterEach } from 'vitest';
import React from 'react';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { loadApp } from './loadApp.js';
import { irA, comida } from './nav.js';
import { Foto } from '../src/components/Foto.jsx';
import { handleBack } from '../src/native/back.js';

const tick = () => act(async () => {});
async function click(el) { fireEvent.click(el); await tick(); }
let errores, oe;
beforeEach(() => { localStorage.clear(); errores = []; oe = console.error; console.error = (...a) => { errores.push(a.map(String).join(' ')); }; });
afterEach(() => { cleanup(); console.error = oe; expect(errores).toEqual([]); });

describe('visor de fotos', () => {
  test('se abre al tocar, sin tocar la tarjeta de debajo, y se cierra con el botón Atrás', async () => {
    let tarjeta = 0;
    render(<div onClick={() => { tarjeta += 1; }}><Foto src="a.webp" titulo="Press" /></div>);
    await click(screen.getByRole('button', { name: 'Ver foto de Press' }));
    const grande = screen.getByAltText('Foto en grande');
    expect(grande.getAttribute('src')).toBe('a.webp');
    await click(grande);
    expect(screen.getByTestId('visor-foto')).toBeTruthy();
    act(() => { expect(handleBack()).toBe(true); });
    expect(screen.queryByTestId('visor-foto')).toBeNull();
    await click(screen.getByRole('button', { name: 'Ver foto de Press' }));
    await click(screen.getByTestId('visor-lienzo'));
    expect(screen.queryByTestId('visor-foto')).toBeNull();
    expect(tarjeta).toBe(0);
  });

  test('dos toques acercan y otros dos vuelven al tamaño normal', async () => {
    render(<Foto src="a.webp" titulo="Press" />);
    await click(screen.getByRole('button', { name: 'Ver foto de Press' }));
    const grande = screen.getByAltText('Foto en grande');
    await click(grande); await click(grande);
    expect(grande.style.transform).toContain('scale(2.5)');
    await click(grande); await click(grande);
    expect(grande.style.transform).toContain('scale(1)');
  });

  test('en la app: la foto del ejercicio no despliega la ficha y la lupa de una receta no la abre', async () => {
    const A = loadApp();
    render(<A.App />); await tick();
    await irA('Rutina');
    const foto = document.querySelector('img[aria-label^="Ver foto de "]');
    const antes = document.body.querySelectorAll('input').length;
    await click(foto);
    expect(screen.getByTestId('visor-foto')).toBeTruthy();
    await click(screen.getByRole('button', { name: '✕ Cerrar' }));
    expect(document.body.querySelectorAll('input').length).toBe(antes);
    await irA('Comida'); await comida('Recetas');
    await click(document.querySelector('[data-receta] [aria-label^="Ampliar foto de "]'));
    expect(screen.getByTestId('visor-foto')).toBeTruthy();
    await click(screen.getByRole('button', { name: '✕ Cerrar' }));
    expect(screen.queryByRole('button', { name: /Hacer foto de mi plato/ })).toBeNull();
  });
});
