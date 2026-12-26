// La demo no guarda nada en el dispositivo: cada vez que se abre empieza con los mismos datos inventados
import { estadoDemo } from './estado.js';

const datos = new Map();
const memoria = {
  getItem: (k) => (datos.has(k) ? datos.get(k) : null), setItem: (k, v) => { datos.set(k, String(v)); }, removeItem: (k) => { datos.delete(k); },
  clear: () => datos.clear(), key: (i) => Array.from(datos.keys())[i] ?? null, get length() { return datos.size; },
};
Object.defineProperty(window, 'localStorage', { value: memoria, configurable: true });
memoria.setItem('gymtracker_nacho_v2', JSON.stringify(estadoDemo()));
