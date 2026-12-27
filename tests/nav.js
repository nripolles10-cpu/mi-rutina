// Navegación común de los tests con las pestañas nuevas:
// Hoy · Entreno (Rutina · Cardio · Movilidad) · Comida · Progreso · Más (Diana, Recursos…), y el candado en la cabecera.
import { screen, fireEvent, act } from '@testing-library/react';

const tick = () => act(async () => {});
async function click(el) { fireEvent.click(el); await tick(); }
async function pestana(nombre) { await click(Array.from(document.querySelectorAll('nav button')).find((b) => b.textContent === nombre)); }
async function apartado(testid, nombre) {
  const b = Array.from(screen.getByTestId(testid).querySelectorAll('button')).find((x) => x.textContent === nombre);
  if (!b) throw new Error('No existe el apartado "' + nombre + '" en ' + testid);
  await click(b);
}

// 'Rutina' entra en Entreno → Rutina y abre el día activo (como tocarlo en la lista).
// 'Cardio' y 'Movilidad' son apartados de Entreno. Suplementos, 1RM, Discos y Glosario tienen su pantalla dentro de Más.
export async function irA(nombre) {
  if (nombre === 'Rutina' || nombre === 'Cardio' || nombre === 'Movilidad') {
    await pestana('Entreno');
    await apartado('entreno-secciones', nombre);
    if (nombre === 'Rutina') {
      const tarjeta = document.querySelector('[data-activo="true"]') || document.querySelector('[role="button"][data-testid^="dia-"]');
      if (tarjeta) await click(tarjeta);
    }
    return;
  }
  if (['Diana', 'Suplementos', '1RM', 'Discos', 'Glosario'].includes(nombre)) {
    await pestana('Más');
    await click(screen.getByRole('button', { name: new RegExp('^' + nombre) }));
    return;
  }
  await pestana(nombre);
}
export async function desbloquear() { await click(screen.getByRole('button', { name: 'Desbloquear edición' })); }
export async function bloquear() { await click(screen.getByRole('button', { name: 'Bloquear edición' })); }
export async function comida(nombre) { await apartado('comida-secciones', nombre); }

// Al abrir la app se ve la lista de días; los tests que trabajan dentro de un día entran en el activo
export async function entrarDia() {
  if (!document.querySelector('[data-testid="entreno-secciones"]')) await pestana('Entreno');
  const tarjeta = document.querySelector('[data-activo="true"]') || document.querySelector('[role="button"][data-testid^="dia-"]');
  if (tarjeta) await click(tarjeta);
}

// Ajustes es un índice: se entra en la sección por su nombre
export async function ajustes(seccion) {
  await click(screen.getByTitle('Ajustes'));
  if (seccion) await click(screen.getByRole('button', { name: new RegExp('^' + seccion) }));
}
