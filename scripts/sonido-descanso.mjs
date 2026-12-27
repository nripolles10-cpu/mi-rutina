/* =========================================================================
   SONIDO DEL FIN DEL DESCANSO: node scripts/sonido-descanso.mjs
   Hace los dos archivos (iguales) a partir de src/utils/campana.js:
   - public/sonidos/descanso.wav: dentro de la app
   - android/app/src/main/res/raw/descanso_aviso.wav: el de la notificación
   OJO: Android no cambia el sonido de un canal ya creado. Si se cambia el sonido, hay que cambiar
   también NOTIF_CANAL en src/native/index.js y pasar el de ahora a NOTIF_CANALES_ANTIGUOS.
   ========================================================================= */
import fs from 'node:fs';
import { ATAQUE_DESCANSO, DURACION_DESCANSO, NOTAS_DESCANSO, TIMBRE_DESCANSO } from '../src/utils/campana.js';

const HZ = 44100;
const n = Math.round(HZ * DURACION_DESCANSO);
const seco = new Float64Array(n);
NOTAS_DESCANSO.forEach(([f, t0, fuerza]) => {
  TIMBRE_DESCANSO.forEach(([mult, peso, cola]) => {
    for (let i = Math.round(t0 * HZ), j = 0; i < n; i++, j++) {
      const t = j / HZ;
      const env = Math.min(1, t / ATAQUE_DESCANSO) * Math.exp((-6.9 * t) / (cola * 1.6));
      if (env < 1e-5 && t > ATAQUE_DESCANSO) break;
      seco[i] += fuerza * peso * env * Math.sin(2 * Math.PI * f * mult * t);
    }
  });
});
// Un poco de sala, para que no suene a pitido
const mojado = Float64Array.from(seco);
[[0.031, 0.16], [0.047, 0.13], [0.073, 0.1], [0.109, 0.07], [0.151, 0.05]].forEach(([d, g]) => {
  const k = Math.round(d * HZ);
  for (let i = k; i < n; i++) mojado[i] += g * seco[i - k];
});
const fin = Math.round(0.12 * HZ); // el final se apaga del todo, sin chasquido
for (let i = 0; i < fin; i++) mojado[n - 1 - i] *= i / fin;
let pico = 0;
mojado.forEach((v) => { pico = Math.max(pico, Math.abs(v)); });

const wav = Buffer.alloc(44 + n * 2);
wav.write('RIFF', 0); wav.writeUInt32LE(36 + n * 2, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(HZ, 24); wav.writeUInt32LE(HZ * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(n * 2, 40);
for (let i = 0; i < n; i++) wav.writeInt16LE(Math.round((mojado[i] / pico) * 0.94 * 32767), 44 + i * 2);
['public/sonidos/descanso.wav', 'android/app/src/main/res/raw/descanso_aviso.wav'].forEach((f) => fs.writeFileSync(f, wav));
console.log('Sonido de ' + DURACION_DESCANSO + ' s hecho (' + Math.round(wav.length / 1024) + ' KB)');
