# Guía de Mi Rutina: Android y versión web para iPhone (paso a paso, sin saber programar)

Esta guía explica cómo conseguir el APK (el instalador de la app), instalarlo en el móvil,
actualizarlo sin perder datos, prepararlo para tus amigos y publicar la versión web para iPhone. Todo se hace desde la web de GitHub;
no hace falta instalar nada en el ordenador.

**Lo más importante de toda la guía:**

1. **Nunca desinstales la app para actualizarla.** Instala el APK nuevo encima: así se conservan los datos.
   Si desinstalas, Android borra los datos de la app.
2. **Guarda la llave de firma en dos sitios** (paso 3). Sin ella no se puede actualizar la app instalada.
3. **Haz una copia de seguridad de vez en cuando** (Ajustes → Compartir y copias → Copia de seguridad completa)
   y guárdala fuera del móvil (Drive, correo…).

---

## Paso 1. Poner `main` como rama principal (una sola vez)

El código de la app está en la rama `main`. GitHub solo deja lanzar los flujos a mano desde la rama principal.

1. Entra en el repositorio `mi-rutina` en github.com.
2. Pulsa **Settings** (arriba a la derecha, el engranaje).
3. En **General**, busca **Default branch**. Pulsa el botón de las dos flechas (⇄), elige **main** y pulsa **Update**.
   Acepta el aviso (*I understand, update the default branch*).

## Paso 2. Ver que todo funciona

1. Pulsa la pestaña **Actions**.
2. Verás una ejecución de **APK de Android**. Si sale una ✓ verde o una ✗ roja que dice
   *"falta la llave de firma"*, es normal: significa que las pruebas pasan y el proyecto compila,
   pero aún no hay llave. Vamos a crearla.

## Paso 3. Crear la llave de firma (una sola vez en la vida de la app)

La llave es lo que demuestra a Android que cada versión nueva es "la misma app".
Si cambia la llave, Android no deja instalar la actualización encima y habría que desinstalar (perdiendo los datos).

### 3.1 Crearla

1. **Actions** → en la lista de la izquierda, **Crear llave de firma (solo una vez)**.
2. Pulsa **Run workflow** (a la derecha). En la casilla escribe `CREAR` (en mayúsculas) y pulsa el botón verde **Run workflow**.
3. Espera 1 minuto y entra en la ejecución (cuando tenga la ✓ verde).
4. Abajo del todo, en **Artifacts**, descarga **llave-mi-rutina-DESCARGAR-Y-GUARDAR**. Es un .zip.
   Solo se puede descargar durante 1 día.
5. Descomprímelo. Dentro hay 3 archivos:
   - `mirutina.jks` → la llave.
   - `MIRUTINA_KEYSTORE_BASE64.txt` → la misma llave escrita como texto (para copiarla a GitHub).
   - `LEEME-DATOS-DE-LA-LLAVE.txt` → la contraseña y las instrucciones.
6. **Guarda la carpeta entera en dos sitios distintos**, por ejemplo Google Drive (privado) y un pendrive
   o tu ordenador. No la mandes por WhatsApp ni la subas al repositorio.

### 3.2 Copiarla a GitHub (Secrets)

Los *Secrets* son una caja fuerte de GitHub: la llave queda guardada ahí y nadie puede volver a verla,
solo los flujos de compilación pueden usarla.

1. **Settings** → en el menú de la izquierda **Secrets and variables** → **Actions**.
2. Pulsa **New repository secret** y crea estos 4 (el nombre tiene que ser exactamente este):

   | Name | Secret (valor) |
   |---|---|
   | `MIRUTINA_KEYSTORE_BASE64` | Abre `MIRUTINA_KEYSTORE_BASE64.txt`, selecciona todo (Ctrl+A), copia y pega |
   | `MIRUTINA_KEYSTORE_PASSWORD` | La contraseña que aparece en `LEEME-DATOS-DE-LA-LLAVE.txt` |
   | `MIRUTINA_KEY_ALIAS` | `mirutina` |
   | `MIRUTINA_KEY_PASSWORD` | La misma contraseña |

3. Vuelve a **Actions**, entra en la ejecución de **Crear llave de firma**, pulsa los tres puntos **···**
   de arriba a la derecha → **Delete workflow run**. Así la llave deja de estar descargable.

> Si se te pasa el día sin descargarla: borra la ejecución y vuelve a lanzar el paso 3.1.
> Si ya habías creado los Secrets, el flujo se negará a crear otra llave (es a propósito).

<details>
<summary>Alternativa: crear la llave en tu ordenador (solo si tienes Java instalado)</summary>

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore mirutina.jks -alias mirutina -keyalg RSA -keysize 4096 -validity 10000
```
Te pedirá una contraseña y unos datos (pon lo que quieras). Luego, para el Secret `MIRUTINA_KEYSTORE_BASE64`:
- Windows (PowerShell): `[Convert]::ToBase64String([IO.File]::ReadAllBytes("mirutina.jks")) | Set-Clipboard`
- Mac: `base64 -i mirutina.jks | pbcopy`
- Linux: `base64 -w 0 mirutina.jks`
</details>

## Paso 4. Conseguir el APK

1. **Actions** → **APK de Android** → **Run workflow** → **Run workflow** (rama `main`).
   (También se lanza solo cada vez que se sube un cambio a `main`.)
2. Tarda unos 6–10 minutos. Cuando tenga la ✓ verde, entra en la ejecución.
3. Abre este enlace en el móvil: <https://github.com/nripolles10-cpu/mi-rutina/releases/latest/download/mi-rutina.apk>.
   Siempre baja la última versión publicada, sin cuenta de GitHub y sin .zip. Luego sigue en el punto 2 del paso 5.
   (También queda abajo de la ejecución, en **Artifacts**, 30 días y dentro de un .zip.)

## Paso 5. Instalar en el móvil

1. Pasa el APK al móvil: súbelo a tu Google Drive, mándatelo por correo o cópialo con el cable.
2. En el móvil, ábrelo desde Drive / Archivos / Descargas.
3. La primera vez Android dirá que esa app (Drive, Chrome, Archivos…) no tiene permiso para instalar
   aplicaciones. Pulsa **Ajustes** → activa **Permitir de esta fuente** → vuelve atrás.
4. Pulsa **Instalar**. Si sale **Play Protect** diciendo que la app no es conocida, pulsa
   **Más detalles → Instalar de todas formas** (sale porque la app no está en la Play Store).
5. Abre **Mi Rutina**. La primera vez que uses el temporizador de descanso te pedirá permiso para
   las notificaciones: **Permitir** (si no, el aviso solo suena con la app abierta).

### Pasar tus datos de la versión web (ultimo.html) a la app

Los datos de la web están en el navegador y la app no puede leerlos sola. Una vez:

1. En la web: **Ajustes → Compartir y copias → Copia de seguridad completa** →
   marca *Incluir las fotos* si quieres → **📋 Copiar** (o **💾 Guardar en un archivo de texto**).
2. Pásate ese texto al móvil (correo, nota, WhatsApp a ti mismo…).
3. En la app: **Ajustes → Compartir y copias → Importar rutina o restaurar copia** → pega el código →
   **Comprobar código** → elige **Reemplazar todo lo que trae** → confirma.

## Paso 6. Actualizar la app

1. Cuando haya cambios en `main`, GitHub crea un APK nuevo solo (paso 4). Se firma con la misma llave de siempre
   (la de los Secrets) y el número de versión sube solo, así que Android lo acepta encima del que tienes.
2. Por si acaso, haz antes una **copia de seguridad completa** desde la app y guárdala fuera del móvil.
3. Instala el APK nuevo **encima**, sin desinstalar. Android dirá *"¿Quieres actualizar esta app?"* → **Actualizar**.
   Tus datos siguen ahí. Al abrirla, la app convierte tus datos a la versión nueva sin tocar tu rutina ni tus
   registros (y antes guarda una copia de rescate por si acaso: Ajustes → Copias de rescate).
4. Comprueba que la huella SHA-256 que sale en el paso *Comprobar la firma* de la compilación es la misma que la
   de tu `LEEME-DATOS-DE-LA-LLAVE.txt`.

Si Android dice **"La app no se ha instalado porque el paquete entra en conflicto con un paquete existente"**:
el APK está firmado con otra llave. **No desinstales.** Revisa que los Secrets son los de tu llave
(paso 3.2). En cada compilación, en el paso *Comprobar la firma*, aparece la **huella SHA-256**: tiene que ser
siempre la misma que dice tu `LEEME-DATOS-DE-LA-LLAVE.txt`.

## Paso 7. Que el aviso del descanso suene con la pantalla apagada

La app programa una notificación para el final del descanso, así que suena aunque bloquees el móvil.
Algunas marcas (Xiaomi, Samsung, Huawei, OnePlus, Oppo, Realme…) cierran las apps para ahorrar batería.
Si el aviso no llega:

- En la app: **Ajustes → Pantalla y avisos → Probar aviso (10 s)** y bloquea el móvil para comprobarlo.
- **Escuchar el sonido**, en la misma tarjeta, lo toca al momento. En el móvil suena con el volumen de las notificaciones.
- En la misma tarjeta tienes las instrucciones para tu marca (**🔋 Si el aviso no suena con la app cerrada**).
  En general: Ajustes del móvil → Apps → Mi Rutina → Batería → **Sin restricciones**.
- Opción *Mantener la pantalla encendida mientras uses la app*: útil en el gimnasio si prefieres no bloquear.
- Lo mismo vale para los **recordatorios de entrenamiento** (Ajustes → Recordatorios para entrenar). Se programan para las próximas
  8 semanas y se renuevan cada vez que abres la app.

En `docs/INFORME_FASE3.md` tienes explicadas todas las funciones nuevas (modo en vivo, calendario, logros, medidas,
fotos de progreso, tema de color…).

## Paso 8. Rutina para tus amigos (que la app arranque con tu rutina)

Cuando alguien instala la app por primera vez, arranca con la rutina de `src/data/defaultData.json`.
Lleva solo la rutina (días, ejercicios, series de referencia), el cardio, los extras y, si quieres, las recetas.
**Nunca** lleva tus datos personales, tu peso, tu diario de comidas, tu historial ni tus fotos.

1. En la app: **Ajustes → Rutina para tus amigos** → elige si incluir las recetas → **Crear defaultData.json**.
   Se abre el menú de compartir: guárdalo en Drive o mándatelo.
2. En github.com, entra en el repositorio → carpeta `src` → `data` → pulsa **Add file → Upload files**,
   arrastra el `defaultData.json` (tiene que llamarse exactamente así) y pulsa **Commit changes** (a `main`).
3. GitHub compila un APK nuevo con esa rutina (paso 4). Ese es el que les pasas a tus amigos.

A ti no te afecta: `defaultData.json` solo se usa cuando la app no tiene ningún dato guardado.

(Para programadores: `npm run make-default -- <código GYMR1… o archivo>` hace lo mismo desde un código de la app.)

## Paso 9. Publicar la versión web (para amigos con iPhone)

Además del APK, el mismo código se publica como una **web instalable** (PWA). Un amigo con iPhone (o con
cualquier móvil) la abre en el navegador, la añade a su pantalla de inicio y tiene **su propia copia con sus
propios datos**: no ve los tuyos ni tú los suyos. Se publica sola con el flujo **Web (PWA) en GitHub Pages**,
que es independiente del APK (no usa la llave y no lo toca).

**Importante:** GitHub Pages gratis solo funciona con repositorios **públicos**. Tu repositorio es privado,
así que tienes que elegir una de estas opciones:

- **A. Hacer público el repositorio (gratis, lo más sencillo).** No contiene contraseñas: la llave está en los
  Secrets, que siguen siendo secretos. Lo que sí se vería: el código, la rutina de serie y el historial de cambios
  (con los correos de quien hizo cada cambio). Settings → General → abajo del todo, *Danger Zone* →
  **Change repository visibility** → **Make public**.
- **B. GitHub Pro (de pago, unos 4 $/mes).** El repositorio sigue privado y Pages funciona igual.
- **C. Otro sitio gratuito (Netlify, Cloudflare Pages…).** Funciona con repositorios privados, pero hay que crear
  una cuenta allí y conectarla. Si lo prefieres, pídemelo y lo preparo.

Con la opción A o B:

1. **Settings → Pages**. En **Build and deployment → Source** elige **GitHub Actions**.
2. **Actions → Web (PWA) en GitHub Pages → Run workflow**. Tarda 2–3 minutos.
3. Al terminar, la dirección de la web aparece en **Settings → Pages** (algo como
   `https://nripolles10-cpu.github.io/mi-rutina/`). Desde entonces se actualiza sola con cada cambio en `main`.

Mientras Pages no esté activado, el flujo termina en verde con el aviso *"GitHub Pages no está activado
todavía"*: es normal y no afecta al APK.

## Paso 10. Pasarle la web a un amigo con iPhone

1. Mándale la dirección de la web (paso 9).
2. Que la abra en **Safari** (en iPhone es mejor Safari para poder instalarla).
3. Botón **Compartir** (el cuadrado con la flecha) → **Añadir a pantalla de inicio** → **Añadir**.
4. Que la abra siempre desde ese icono: así funciona a pantalla completa y **sin internet**.
5. La primera vez arranca con la rutina de `defaultData.json` (paso 8) y su nombre vacío para que lo ponga él.
   Todo lo puede editar: rutina, músculos, vídeo de movilidad, suplementos, recetas, cardio y nutrición.

**Lo que no funciona igual en iPhone** (es una limitación de iOS con las webs, no de la app):

- El aviso del descanso **solo suena con la app abierta** y en primer plano: iOS no deja programar avisos a una web.
  Tampoco vibra.
- **Mantener la pantalla encendida** depende de la versión de iOS; si no funciona, que suba el tiempo de bloqueo.
- **Safari puede borrar los datos** de una web que no se usa durante un tiempo (sobre todo si no está añadida a
  la pantalla de inicio). La app pide al navegador que no los borre y **le recuerda hacer una copia de seguridad**
  cada 14 días (Ajustes → Copia de seguridad completa → guardar el código en Notas, correo…).
- Guardar archivos (Excel, Word…) abre el menú de compartir del iPhone → **Guardar en Archivos**.

**Pasar datos entre móviles** (de Android a iPhone, de un iPhone a otro, o al cambiar de móvil):
Ajustes → **Copia de seguridad completa** → copiar el código → en el otro móvil, Ajustes →
**Importar rutina o restaurar copia** → pegar → **Reemplazar todo lo que trae**.

## Paso 11. Herramientas de la app (sin IA)

La app ya no usa inteligencia artificial: todo sale de tus datos y de tablas fijas. No necesita internet ni clave.

- 🧩 **Lo que te queda hoy** (Comida → Hoy): calorías, proteína, hidratos y grasas que te faltan, con alimentos sugeridos que encajan sin pasarte. Un toque para añadirlo al diario.
- 🥫 **¿Qué tengo en casa?** (Comida → Recetas): escribe lo que tienes y te busco recetas, con lo que te falta de cada una.
- 💧 **Agua** (Hoy, o Comida → Hoy).
- 💡 **Cómo mejorar tus puntos débiles** (al final de Diana): consejos por músculo solo para los que marques como punto débil. Si cambias uno a intermedio o fuerte, su consejo desaparece solo.
- 🏃 **Elegir tipo de cardio** (Entreno → Cardio): eliges si buscas quemar grasa, resistencia o recuperación, y te doy 5 tipos distintos para añadir a tu cardio.
- 📷 **Foto de tus platos** en cada receta (sale en la lista de recetas y en el diario).

Si tenías creado el Secret **`MIRUTINA_GEMINI_KEY`**, ya no hace nada: puedes borrarlo.

## Paso 12. Cómo está ordenada la app

Cinco pestañas abajo: **Hoy · Entreno · Comida · Progreso · Más**. Arriba, en todas: el candado, el descanso y los ajustes.

- **Candado:** cerrado, la app solo deja apuntar (pesos, repeticiones, ticks, agua). Ábrelo para cambiar la estructura: añadir, borrar, renombrar, asignar días…
- **Hoy:** el entreno que toca, los pesos que conviene cambiar (botón *Poner* o *Poner todos*), agua, lo que te queda por comer, cardio, movilidad, peso, racha, las comidas del plan y lo que falta por comprar.
- **Entreno:** apartados **Rutina · Cardio · Movilidad**. En cada ejercicio, peso y repeticiones se cambian con − y + o escribiendo. *Objetivo y cuándo subir* te deja fijar tu rango de repeticiones y cuántos kilos subir.
- **Comida:** **Hoy** (diario y agua), **Semana** (menú, con *Rellenar la semana*), **Compra** (lista por pasillos), **Recetas** y **Objetivo** (la calculadora).
- **Progreso:** peso, racha y calendario; debajo Análisis, Cuerpo y Logros.
- **Más:** Diana, suplementos, 1RM, discos, cardio, movilidad, descanso, glosario y ajustes con las copias.

### Añadir o cambiar ejercicios

Con el candado abierto, dentro de un día:

- *Añadir ejercicio a este día* abre el listado completo: 367 ejercicios por músculo (cada músculo dice cuántos tiene), con *Abdominales* como un músculo más. El buscador entiende cualquiera de sus nombres (*pull up*, *katana*, *tríceps con soga*, *pecho en casa*) y, si te equivocas al escribir, propone los que más se parecen. Arriba puedes ver solo los de *En casa*, *Calistenia*, los dos lados o un brazo o una pierna. Si falta alguno, *Crear uno que no está en la lista*.
- **El mismo ejercicio más de una vez:** los que ya están en ese día salen marcados y se pueden volver a poner las veces que quieras, en el mismo día o en otros. Cada vez lleva sus series, su peso y su historial (por ejemplo, series normales al principio y rest-pause al final) y se distinguen con *2.ª vez*. *Repetirlo en este día*, al final de cada ejercicio, lo pone otra vez con las mismas series para que cambies las que quieras.
- *Cambiar por otro ejercicio*, al final de cada ejercicio, pone el nuevo en su sitio. El anterior no se borra: si vuelves a elegirlo, vuelve con su historial, sus pesos y sus notas.
- *Tipo: bilateral o unilateral* cambia también la imagen: a una pierna o un brazo, o a los dos lados.

**La foto de cada ejercicio.** La app la pone sola por el nombre, aunque no esté escrito igual que en la lista (*Extensiones cuadriceps maq*, *Laterales*, *Peck deck*…). Si no está segura no pone ninguna y sale **Poner foto**: tócalo y elige entre todas las de la app, con las más parecidas arriba. No hace falta abrir el candado.
Para cambiar una que ya está, con el candado abierto, al final del ejercicio: *Foto del ejercicio* → *Cámara*, *Galería* o *Fotos de la app*. Solo cambia la foto. Si elegiste una de la app teniendo una tuya, la tuya no se borra: *Volver a mi foto*.

### Si vas a dos gimnasios

- **Añadirlo:** Entreno → Rutina, abajo del todo, *¿Vas a otro gimnasio?*. Pones el nombre de los dos y eliges si la rutina nueva empieza vacía o copiada de la que tienes. La tuya se queda como está.
- **Cada uno lleva lo suyo:** días, ejercicios, pesos e historial. El mismo ejercicio puede tener un peso en cada gimnasio.
- **Elegir dónde estás:** toca el gimnasio en Hoy (*¿Dónde entrenas hoy?*) o en Entreno → Rutina, arriba. Da igual en cuál de los dos sitios: Hoy se pone en ese gimnasio con su entreno. Si no eliges, sale el que tiene entreno ese día de la semana y, si lo tienen los dos, el último al que fuiste.
- **Si allí hoy no hay nada puesto,** Hoy te propone el siguiente al último que hiciste en ese gimnasio. Con *Hacer otro entreno* eliges cualquier otro día.
- **Si ya habías empezado en otro,** pregunta antes de cambiar. Si el entreno ya estaba hecho, eliges qué hiciste en el otro y se corrige.
- **Cambiar nombres, añadir otro (hasta cuatro) o quitar uno:** abre el candado y toca el lápiz que sale junto a los gimnasios.
- **Montar una rutina no es entrenar:** con el candado abierto, los pesos y repeticiones que pongas en ejercicios nuevos o en el gimnasio al que hoy no vas no se apuntan como entreno.
- El calendario y la racha cuentan los entrenos de todos.

### El entreno se guarda solo

- Si cambias pesos o repeticiones, la app detecta qué día estás haciendo y lo va guardando. No hay que pulsar nada.
- Si ese día tocaba entrenar y no has tocado nada, a tu hora (22:00 si no la cambias) lo apunta con tus pesos de siempre y te avisa. Si no abres la app, lo apunta al volver a abrirla (hasta 7 días atrás).
- Si no fuiste, **No fui** en el aviso o en Hoy lo quita. Lo que guardaste tú a mano no se borra nunca.
- Para que sepa qué toca cada día, cada entreno necesita su día de la semana (Entreno → *Cambiar los días de la semana*).
- Se ajusta o se apaga en Ajustes → *Registro automático*. También hay pausa para vacaciones.

### Cuándo te dice que subas peso

Cuando llegas al tope de repeticiones: 10 en los básicos pesados, 12 en el resto, 15 en gemelo y abdomen. Si en las notas del ejercicio pones un rango ("8-12 reps", "hasta 15") manda tu nota, y si pones "no subir" o que te duele, no propone subir.

### Lista de la compra

Elige recetas en **Quiero cocinar** y se suman los ingredientes por pasillos, junto con el menú de la semana si quieres. También puedes escribir cosas sueltas ("leche 2 L"). Con los tres puntos cambias algo de pasillo y se acuerda.

### Conectar con Claude

En **Ajustes → Conectar con Claude**. Se hace una vez: pulsas el botón, abres el menú ☰, eliges **Google Drive → Mi unidad** y pulsas **Guardar**.

- La app guarda en tu Drive un archivo de texto, **Mi Rutina para Claude.txt**, y lo pone al día al abrirla y al salir, si hay algo nuevo.
- Lleva el entreno, el peso, la comida, la compra y los suplementos. No lleva fotos ni tus notas de los ejercicios. Con *Ver lo que lee Claude* lo ves entero.
- Solo sale: Claude lo lee, pero no puede cambiar nada de la app. Sin conectar, no se guarda nada fuera del móvil.
- La app solo puede escribir en ese archivo, no ve el resto de tu Drive. No cambies el archivo de sitio ni lo borres; si pasa, Ajustes te pide volver a conectarlo.
- Si cambias de móvil, hay que conectarlo otra vez.

## Paso 13. Probar la app sin instalarla (un solo archivo HTML)

En el ordenador, dentro de la carpeta de la app: `npm run prueba`. Sale **mi-rutina-prueba.html** con la app entera dentro.
Ábrelo con doble clic (o pásalo al móvil y ábrelo con Chrome). Guarda sus datos aparte de la app instalada, así que puedes probar lo que quieras sin tocar tus datos reales.

Con datos inventados para enseñarla: `npm run demo` (sale **mi-rutina-demo.html**).

## Problemas frecuentes

| Qué pasa | Qué hacer |
|---|---|
| La ejecución de Actions falla en **Pruebas automáticas** | Algún cambio ha roto algo. No se genera APK (a propósito). Abre el paso para ver qué prueba falla. |
| Falla con **FALTA LA LLAVE DE FIRMA** | Faltan los Secrets o algún nombre está mal escrito (paso 3.2). |
| Falla en **Preparar la llave** o **Compilar** con *"Keystore was tampered with, or password was incorrect"* | La contraseña de los Secrets no es la de la llave. Revisa `MIRUTINA_KEYSTORE_PASSWORD` y `MIRUTINA_KEY_PASSWORD`. |
| *"App no instalada"* al actualizar | Ver Paso 6 (conflicto de llave). No desinstales. |
| No aparece **Run workflow** | Falta el paso 1 (rama principal `main`). |
| No suena el aviso del descanso | Paso 7. |
| La app se abre en blanco | Cierra la app del todo y ábrela otra vez. Si sigue, apunta el modelo de móvil y la versión de Android. |
| El flujo de la web dice *"GitHub Pages no está activado"* | Falta el paso 9. El APK no se ve afectado. |
| En iPhone no aparece "Añadir a pantalla de inicio" | Ábrela en Safari (no dentro de WhatsApp o Instagram) y busca la opción bajando en el menú Compartir. |
| En iPhone han desaparecido los datos | Safari los borró. Restaura la última copia de seguridad (paso 10). Por eso la app recuerda hacerla. |

En `docs/PRUEBAS_MOVIL.md` tienes una lista para comprobar la app en el móvil después de instalar cada versión.
