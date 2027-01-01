package com.nripolles.mirutina;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.provider.DocumentsContract;
import android.provider.OpenableColumns;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Conectar con Claude: guarda un resumen de la app en un archivo del Google Drive del usuario.
 * El usuario elige el archivo una vez con el selector de Android y la app solo puede escribir en ese archivo:
 * no ve nada más de su Drive, no hay contraseñas y de subirlo se encarga la app de Drive.
 * Lo que se recuerda (qué archivo es) va aparte de los datos de la app.
 */
@CapacitorPlugin(name = "Enlace")
public class EnlacePlugin extends Plugin {

    private static final String DRIVE = "com.google.android.apps.docs";
    private static final int PERMISOS = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;

    /** Se escribe de uno en uno y fuera de la pantalla, para que la app no se pare. */
    private final ExecutorService cola = Executors.newSingleThreadExecutor();

    private SharedPreferences prefs() {
        return getContext().getSharedPreferences("enlace", Context.MODE_PRIVATE);
    }

    private ContentResolver archivos() {
        return getContext().getContentResolver();
    }

    private Uri destino() {
        String u = prefs().getString("uri", null);
        return u == null ? null : Uri.parse(u);
    }

    private boolean permiso(Uri uri) {
        for (UriPermission p : archivos().getPersistedUriPermissions()) {
            if (p.isWritePermission() && p.getUri().equals(uri)) return true;
        }
        return false;
    }

    private JSObject situacion() {
        SharedPreferences p = prefs();
        JSObject r = new JSObject();
        r.put("conectado", destino() != null);
        r.put("cuando", p.getLong("cuando", 0));
        r.put("huella", p.getString("huella", ""));
        r.put("fallo", p.getString("fallo", ""));
        return r;
    }

    @PluginMethod
    public void estado(PluginCall call) {
        call.resolve(situacion());
    }

    @PluginMethod
    public void conectar(PluginCall call) {
        String nombre = call.getString("nombre");
        if (nombre == null || call.getString("texto") == null) {
            call.reject("Faltan datos");
            return;
        }
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_TITLE, nombre);
        i.addFlags(PERMISOS | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        try {
            startActivityForResult(call, i, "elegido");
        } catch (ActivityNotFoundException e) {
            call.reject("sin-selector");
        }
    }

    @ActivityCallback
    private void elegido(PluginCall call, ActivityResult resultado) {
        if (call == null) return;
        Uri uri = resultado.getResultCode() == Activity.RESULT_OK && resultado.getData() != null ? resultado.getData().getData() : null;
        if (uri == null) {
            call.reject("cancelado");
            return;
        }
        cola.execute(() -> estrenar(call, uri));
    }

    private void estrenar(PluginCall call, Uri uri) {
        String nombre = call.getString("nombre", "");
        String base = nombre.replaceFirst("\\.[a-z]+$", "");
        String suNombre = "";
        long tamano = -1;
        try (Cursor c = archivos().query(uri, new String[] { OpenableColumns.DISPLAY_NAME, OpenableColumns.SIZE }, null, null, null)) {
            if (c != null && c.moveToFirst()) {
                suNombre = c.isNull(0) ? "" : c.getString(0);
                tamano = c.isNull(1) ? -1 : c.getLong(1);
            }
        } catch (RuntimeException e) {
            // Sin esos datos se sigue: el archivo lo acaba de elegir el usuario
        }
        // Ha tocado otro archivo suyo en vez de crear uno nuevo: no se escribe encima
        if (tamano > 0 && !suNombre.startsWith(base)) {
            call.reject("otro-archivo");
            return;
        }
        if (!String.valueOf(uri.getAuthority()).startsWith(DRIVE)) {
            if (tamano == 0) borrarVacio(uri);
            call.reject("no-drive");
            return;
        }
        try {
            archivos().takePersistableUriPermission(uri, PERMISOS);
            escribirEn(uri, call.getString("texto", ""));
        } catch (IOException | RuntimeException e) {
            call.reject("no-escribe");
            return;
        }
        Uri antes = destino();
        if (antes != null && !antes.equals(uri)) soltar(antes);
        prefs().edit().putString("uri", uri.toString()).commit();
        anotar(call.getString("huella", ""));
        call.resolve(situacion());
    }

    @PluginMethod
    public void escribir(PluginCall call) {
        String texto = call.getString("texto");
        Uri uri = destino();
        if (texto == null || uri == null) {
            call.reject("sin-conectar");
            return;
        }
        cola.execute(() -> {
            if (!permiso(uri)) {
                prefs().edit().putString("fallo", "permiso").commit();
                call.resolve(situacion());
                return;
            }
            try {
                escribirEn(uri, texto);
                anotar(call.getString("huella", ""));
            } catch (IOException | RuntimeException e) {
                prefs().edit().putString("fallo", "escribir").commit();
            }
            call.resolve(situacion());
        });
    }

    @PluginMethod
    public void desconectar(PluginCall call) {
        Uri uri = destino();
        prefs().edit().clear().commit();
        if (uri != null) soltar(uri);
        call.resolve(situacion());
    }

    private void anotar(String huella) {
        prefs().edit().putLong("cuando", System.currentTimeMillis()).putString("huella", huella).putString("fallo", "").commit();
    }

    private void soltar(Uri uri) {
        try {
            archivos().releasePersistableUriPermission(uri, PERMISOS);
        } catch (SecurityException e) {
            // Ya no lo teníamos
        }
    }

    private void borrarVacio(Uri uri) {
        try {
            DocumentsContract.deleteDocument(archivos(), uri);
        } catch (IOException | RuntimeException e) {
            // Se queda un archivo vacío: no molesta
        }
    }

    /** Sustituye todo el contenido. «wt» vacía antes el archivo; si Drive no lo admite, se prueban las otras formas. */
    private void escribirEn(Uri uri, String texto) throws IOException {
        byte[] datos = texto.getBytes(StandardCharsets.UTF_8);
        Exception fallo = null;
        for (String modo : new String[] { "wt", "rwt", "w" }) {
            try (OutputStream out = archivos().openOutputStream(uri, modo)) {
                if (out == null) throw new IOException("vacío");
                out.write(datos);
                out.flush();
                return;
            } catch (IOException | IllegalArgumentException | UnsupportedOperationException e) {
                fallo = e;
            }
        }
        throw new IOException("No se pudo escribir", fallo);
    }

    @Override
    protected void handleOnDestroy() {
        cola.shutdown();
        super.handleOnDestroy();
    }
}
