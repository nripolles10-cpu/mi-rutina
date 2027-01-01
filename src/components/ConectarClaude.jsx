import React, { useState } from 'react';
import { Card, useGym } from './ui.jsx';
import { T } from '../data/theme.js';
import { Native } from '../native/index.js';
import { ymd } from '../utils/format.js';
import { resumenParaClaude } from '../utils/resumenClaude.js';

/* =========================================================================
   Ajustes → Conectar con Claude: un resumen de la app en tu Google Drive, para que Claude te lo cuente en tu resumen del día
   ========================================================================= */

const hora = (d) => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
export function cuandoClaude(ms, ahora = new Date()) {
  if (!ms) return '';
  const d = new Date(ms);
  const dias = Math.round((new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 86400000);
  return (dias <= 0 ? 'hoy' : dias === 1 ? 'ayer' : 'el ' + ymd(d).split('-').reverse().join('/')) + ' a las ' + hora(d);
}
export function estadoClaudeTexto(c) {
  if (!c || !c.conectado) return 'Para que te lo cuente en tu resumen del día';
  return c.fallo ? 'Hay que volver a conectarlo' : 'Conectado, al día ' + cuandoClaude(c.cuando);
}

const ERRORES = {
  'no-drive': 'Eso era una carpeta del móvil. Vuelve a pulsar y elige Google Drive en el menú ☰.',
  'otro-archivo': 'Has tocado un archivo que ya existía y no se ha cambiado. Pulsa Guardar sin elegir ninguno.',
  'sin-selector': 'Tu móvil no deja elegir dónde guardar archivos.',
  'no-escribe': 'Google Drive no ha dejado guardar el archivo. Comprueba que tienes internet y prueba otra vez.',
};

export function ConectarClaudeCard() {
  const { state, claude, conectarClaude, enviarAClaude, desconectarClaude, askConfirm, showToast } = useGym();
  const [ocupado, setOcupado] = useState(false);
  const [error, setError] = useState('');
  const [ver, setVer] = useState(false);
  if (!Native.isNative()) return null;
  const c = claude || { conectado: false };
  const con = (fn) => async () => { setOcupado(true); setError(''); try { await fn(); } finally { setOcupado(false); } };
  const conectar = con(async () => {
    const r = await conectarClaude();
    if (r.error) { if (r.error !== 'cancelado') setError(ERRORES[r.error] || 'No se ha podido conectar. Prueba otra vez.'); return; }
    if (r.conectado) showToast('Conectado con Claude ✓');
  });
  const actualizar = con(async () => { const r = await enviarAClaude(true); showToast(r && !r.fallo ? 'Resumen actualizado ✓' : 'No se pudo actualizar', r && !r.fallo ? undefined : 'warn'); });
  const quitar = () => askConfirm({ title: '¿Desconectar?', text: 'La app deja de actualizar el resumen. Tus datos no se tocan. El último resumen se queda en tu Drive hasta que lo borres tú.', confirmLabel: 'Desconectar', danger: false, onConfirm: desconectarClaude });
  const gris = { color: T.muted, fontSize: 14.5, lineHeight: 1.5 };
  const roto = c.conectado && !!c.fallo;
  return (
    <Card testid="conectar-claude" style={{ marginBottom: 18 }}>
      {c.conectado && !roto ? (
        <>
          <div style={{ color: T.text, fontSize: 17, fontWeight: 700, marginBottom: 4 }}>Conectado</div>
          <div style={{ ...gris, marginBottom: 14 }}>El resumen se guardó {cuandoClaude(c.cuando)}. Se actualiza solo cada vez que abres la app y cuando sales.</div>
          <button disabled={ocupado} onClick={actualizar} className="btn btn-ghost" style={{ width: '100%' }}>Actualizar ahora</button>
        </>
      ) : (
        <>
          <div style={{ color: T.text, fontSize: 16, lineHeight: 1.5, marginBottom: 12 }}>{roto ? 'La app ya no puede escribir en el archivo de tu Drive. Conéctalo otra vez y listo.' : 'Claude podrá leer tu entreno, tu peso, tu comida y la compra, y tenerlo en cuenta en tu resumen del día.'}</div>
          <ol style={{ ...gris, margin: '0 0 14px', paddingLeft: 20 }}>
            <li>Pulsa el botón de abajo.</li>
            <li>Abre el menú ☰ de arriba, elige Google Drive y entra en Mi unidad.</li>
            <li>Pulsa Guardar.</li>
          </ol>
          <button disabled={ocupado} onClick={conectar} className="btn btn-primary" style={{ width: '100%' }}>{roto ? 'Volver a conectar' : 'Conectar con Claude'}</button>
        </>
      )}
      {error && <div role="alert" style={{ color: '#F5B54A', fontSize: 14.5, lineHeight: 1.5, marginTop: 12 }}>{error}</div>}
      <div style={{ ...gris, fontSize: 14, marginTop: 14 }}>Es un archivo de texto en tu Drive que solo ves tú. No lleva fotos. Claude lo lee, pero no puede cambiar nada de la app.</div>
      <button onClick={() => setVer(!ver)} aria-expanded={ver} className="font-body" style={{ background: 'none', border: 0, color: 'var(--ac)', fontWeight: 700, fontSize: 15, padding: 0, minHeight: 44, cursor: 'pointer' }}>{ver ? 'Ocultar lo que lee' : 'Ver lo que lee Claude'}</button>
      {ver && <pre style={{ ...gris, fontFamily: 'inherit', fontSize: 13.5, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', maxHeight: 360, overflowY: 'auto', margin: 0, padding: 12, borderRadius: 14, background: 'var(--caja2)' }}>{resumenParaClaude(state, new Date())}</pre>}
      {c.conectado && <div><button onClick={quitar} className="font-body" style={{ background: 'none', border: 0, color: T.muted, fontWeight: 650, fontSize: 15, padding: 0, minHeight: 44, cursor: 'pointer' }}>Desconectar</button></div>}
    </Card>
  );
}
