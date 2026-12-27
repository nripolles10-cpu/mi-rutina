/* =========================================================================
   EL SONIDO DEL FIN DEL DESCANSO
   Tres notas suaves de campanita que suben, y otra vez por si no la has oído a la primera.
   Con estas tablas se hacen los dos archivos de sonido (scripts/sonido-descanso.mjs) y, si el archivo
   no se puede cargar, la app toca las mismas notas al momento (native/index.js → beep).
   ========================================================================= */
// [frecuencia en Hz, segundo en que empieza, fuerza de 0 a 1]
export const NOTAS_DESCANSO = [
  [783.99, 0, 0.85], [1046.5, 0.14, 0.92], [1318.51, 0.28, 1],
  [783.99, 1.05, 0.8], [1046.5, 1.19, 0.88], [1567.98, 1.33, 1],
];
// Timbre de cada nota: [múltiplo de la frecuencia, fuerza, segundos que tarda en apagarse]
export const TIMBRE_DESCANSO = [[1, 1, 0.85], [2, 0.28, 0.5], [3, 0.1, 0.3], [4, 0.16, 0.16]];
export const ATAQUE_DESCANSO = 0.005; // lo que tarda en sonar del todo: sin golpe seco
export const DURACION_DESCANSO = 2.5;
