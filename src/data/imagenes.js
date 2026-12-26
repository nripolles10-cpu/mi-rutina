/* Imágenes que vienen con la app (las que genera Nacho con Gemini).
   Basta con dejar el archivo en su carpeta con el id como nombre: assets/recetas/<id>.webp,
   assets/ejercicios/<id>.webp o assets/portadas/<nombre>.webp. Una foto tuya siempre manda sobre estas. */
const porId = (archivos) => {
  const out = {};
  Object.keys(archivos).forEach((ruta) => { out[ruta.split('/').pop().replace(/\.[a-z]+$/, '')] = archivos[ruta]; });
  return out;
};
export const IMG_RECETAS = porId(import.meta.glob('../assets/recetas/*.{webp,jpg}', { eager: true, query: '?url', import: 'default' }));
export const IMG_EJERCICIOS = porId(import.meta.glob('../assets/ejercicios/*.{webp,jpg}', { eager: true, query: '?url', import: 'default' }));
export const IMG_PORTADAS = porId(import.meta.glob('../assets/portadas/*.{webp,jpg}', { eager: true, query: '?url', import: 'default' }));
