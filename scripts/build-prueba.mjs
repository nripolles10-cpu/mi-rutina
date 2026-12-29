/* =========================================================================
   APP EN UN SOLO ARCHIVO HTML (para probarla sin instalar nada)
   npm run prueba → genera mi-rutina-prueba.html con todo dentro (código, estilos e imágenes).
   Se abre con doble clic en el ordenador o desde el móvil. Guarda sus datos aparte de la app
   instalada (en el navegador), así que se puede probar sin miedo.
   ========================================================================= */
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import fs from 'node:fs';
import path from 'node:path';

const OUT = 'dist-prueba';
// npm run demo → la misma app con datos inventados y sin guardar nada (scripts/demo)
const DEMO = process.argv.includes('--demo');
const DESTINO = process.argv.slice(2).find((a) => !a.startsWith('--')) || (DEMO ? 'mi-rutina-demo.html' : 'mi-rutina-prueba.html');
const demo = { name: 'demo', transform: (code, id) => (DEMO && /src\/main\.jsx$/.test(id) ? "import '" + path.resolve('scripts/demo/preparar.js').replace(/\\/g, '/') + "';\n" + code : null) };
// La demo se comparte como una sola página con un peso máximo: las fotos de los ejercicios van más pequeñas que en la app
const ligeras = {
  name: 'fotos-ligeras', enforce: 'pre',
  async load(id) {
    const [ruta] = id.split('?');
    if (!DEMO || !/assets\/ejercicios\/[^/]+\.webp$/.test(ruta)) return null;
    const { default: sharp } = await import('sharp');
    const foto = await sharp(ruta).resize(560).webp({ quality: 72, effort: 5 }).toBuffer();
    return 'export default "data:image/webp;base64,' + foto.toString('base64') + '"';
  },
};

await build({
  configFile: false,
  base: './',
  plugins: [demo, ligeras, react()],
  logLevel: 'warn',
  build: {
    outDir: OUT, emptyOutDir: true, target: 'es2020', modulePreload: false, cssCodeSplit: false,
    assetsInlineLimit: 100 * 1024 * 1024, // imágenes dentro del archivo
    chunkSizeWarningLimit: 100000,
    rollupOptions: { output: { codeSplitting: false } }, // también Word/Excel, sin archivos aparte
  },
});

let html = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
html = html.replace(/<link rel="stylesheet"[^>]*href="\.\/(assets\/[^"]+\.css)"[^>]*>/g, (m, f) => '<style>' + fs.readFileSync(path.join(OUT, f), 'utf8') + '</style>');
html = html.replace(/<script type="module"[^>]*src="\.\/(assets\/[^"]+\.js)"[^>]*><\/script>/g,
  (m, f) => '<script type="module">' + fs.readFileSync(path.join(OUT, f), 'utf8').replace(/<\/script/gi, '<\\/script').replace(/\uFFFD/g, '\\uFFFD') + '</script>');
// Manifiesto e iconos son archivos sueltos de la web instalable: aquí no hacen falta
html = html.replace(/<link rel="(manifest|icon|apple-touch-icon)"[^>]*>\s*/g, '');
const sueltos = html.match(/(src|href)="\.\/[^"]+"/g);
if (sueltos) throw new Error('Quedan archivos sin meter en el HTML: ' + sueltos.join(', '));
fs.writeFileSync(DESTINO, html);
fs.rmSync(OUT, { recursive: true, force: true });
console.log('Listo: ' + DESTINO + ' (' + Math.round(fs.statSync(DESTINO).size / 1024) + ' KB)');
