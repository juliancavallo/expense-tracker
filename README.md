# Mis gastos

Web personal para registrar gastos en pesos argentinos desde el celular. HTML, CSS y JavaScript con módulos ES, sin framework, bundler, dependencias de ejecución ni compilación. Los únicos SDK son Google Identity Services y Google Picker; la aplicación llama a Sheets API con `fetch`.

- Repositorio: [juliancavallo/expense-tracker](https://github.com/juliancavallo/expense-tracker).
- Sitio: [Mis gastos](https://juliancavallo.github.io/expense-tracker/).
- [Demo](https://juliancavallo.github.io/expense-tracker/?demo=1): prueba temporal en memoria, sin cuenta de Google ni datos reales. Recargar la vacía.

**Configuración cargada:** `config.js` contiene los identificadores públicos de Google Cloud. Para empezar, abrí el sitio, tocá **Conectar Google**, autorizá tu cuenta y elegí una planilla privada. La autorización y el funcionamiento con una planilla real todavía deben verificarse desde el navegador. Para configurar otra copia del proyecto, usá `config.example.js` y seguí esta guía.

## Probar localmente

Con Node.js 22 o superior:

```sh
node scripts/serve.mjs
```

Abrí [localhost:8000/expense-tracker/](http://localhost:8000/expense-tracker/). El servidor también admite `/`, y simula la subruta de Pages para verificar las rutas relativas. Node solo sirve para desarrollo y pruebas: no hace falta en GitHub Pages ni para usar el sitio. No hay que ejecutar `npm install`.

También podés usar cualquier servidor estático, por ejemplo `python -m http.server 8000` desde la carpeta del proyecto; en ese caso abrí `http://localhost:8000/`. No abras `index.html` con `file://`: los módulos y OAuth necesitan un origen HTTP o HTTPS. El servidor de desarrollo incluido escucha solo en la computadora local.

## Configurar Google Cloud

Usá el **mismo proyecto de Google Cloud** para los tres identificadores. Nunca hace falta una cuenta de servicio, una clave privada o un secreto OAuth.

### 1. Crear proyecto y habilitar APIs

En [Google Cloud Console](https://console.cloud.google.com/), creá o elegí un proyecto. En **APIs y servicios → Biblioteca**, habilitá:

1. **Google Sheets API** (`sheets.googleapis.com`).
2. **Google Drive API** (`drive.googleapis.com`), para el acceso a archivos elegidos.
3. **Google Picker API** (`picker.googleapis.com`), para el selector.

En la información del proyecto copiá su **número** (por ejemplo `123456789012`). Ese es `appId`; no uses el ID textual como `mis-gastos-123`.

### 2. Configurar consentimiento

En **Google Auth Platform** (o **APIs y servicios → Pantalla de consentimiento OAuth**, según la consola), completá nombre de la aplicación, correo de asistencia y contacto. Para una cuenta personal elegí audiencia **Externa**. Podés dejarla en **Testing / Prueba** y agregarte como usuario de prueba en **Audience / Público**.

En **Data Access / Acceso a datos**, agregá exclusivamente:

```text
https://www.googleapis.com/auth/drive.file
```

Este permiso permite trabajar con archivos elegidos para la aplicación. No agregues los permisos generales `drive` ni `spreadsheets`. La app tampoco solicita correo ni perfil. Si después publicás el consentimiento para más usuarios, completá los requisitos que indique Google para esa audiencia.

### 3. Crear cliente OAuth web

En **Clients / Clientes → Create client**, elegí **Web application / Aplicación web**. Agregá estos **orígenes JavaScript autorizados**:

```text
http://localhost
http://localhost:8000
https://juliancavallo.github.io
```

Si usás `127.0.0.1` en vez de `localhost`, agregá también `http://127.0.0.1` y `http://127.0.0.1:8000`. Si cambiás el puerto, autorizá el nuevo origen exacto.

| Concepto | Valor de este proyecto |
| --- | --- |
| Origen OAuth de producción | `https://juliancavallo.github.io` |
| URL del sitio | `https://juliancavallo.github.io/expense-tracker/` |
| Ejemplo general de origen | `https://USUARIO.github.io` |
| Ejemplo general de sitio | `https://USUARIO.github.io/REPOSITORIO/` |

**El origen OAuth no incluye `/expense-tracker/`, rutas ni barra final.** Este cliente usa el modelo de token con ventana emergente; no necesita URI de redirección ni un servidor que intercambie códigos. Copiá solo el **Client ID**, terminado en `.apps.googleusercontent.com`. No descargues ni subas el JSON con el secreto del cliente.

### 4. Crear y restringir la API key

En **APIs y servicios → Credenciales → Crear credenciales → Clave de API**:

- En restricciones de aplicación elegí **Sitios web / HTTP referrers**.
- Permití `http://localhost:8000/*` y `https://juliancavallo.github.io/*`. Agregá `http://127.0.0.1:8000/*` únicamente si lo usás. Para otro repositorio, reemplazá el usuario y el puerto.
- En restricciones de API elegí **Restringir clave → Google Picker API**. Sheets usa el token OAuth, no esta clave. Las otras APIs deben estar habilitadas en el proyecto, pero no necesitan agregarse a esta clave.
- No dejes la clave sin restricciones ni autorices `*` para cualquier sitio. Podés tener una clave de desarrollo y otra de producción.

Los navegadores suelen enviar solo el origen como referrer en solicitudes entre sitios. Por eso la restricción de producción es `https://juliancavallo.github.io/*`, no únicamente la ruta del repositorio. La clave identifica al proyecto y está visible en el navegador: no da acceso a tu planilla por sí sola. El acceso requiere además tu autorización OAuth.

### 5. Completar config.js y publicar

Usá `config.example.js` como referencia y editá el archivo existente `config.js`:

```js
export const googleConfig = Object.freeze({
  clientId: 'TU_CLIENT_ID.apps.googleusercontent.com',
  apiKey: 'TU_API_KEY_DE_NAVEGADOR',
  appId: 'NUMERO_DEL_PROYECTO',
});
```

Estos tres valores **son públicos y se publican con el sitio**. No agregues `client_secret`, tokens, refresh tokens, credenciales JSON ni cuentas de servicio. `.gitignore` excluye patrones de credenciales habituales, pero revisá siempre el diff antes de subirlo. La aplicación nunca guarda el token en archivos, URL, cookies, localStorage ni sessionStorage.

## Autorizar y elegir la planilla

1. Desde [Google Sheets](https://sheets.google.com/), creá una planilla en tu Drive. En **Compartir**, dejá **Acceso general: Restringido**. La web no cambia permisos de uso compartido.
2. Abrí el sitio, después de completar `config.js`, y tocá **Conectar Google**. Elegí tu cuenta y aceptá el permiso solicitado. Permití la ventana emergente si el navegador la bloqueó.
3. Tocá **Elegir planilla** y seleccioná ese archivo en Google Picker. No alcanza con pegar un ID: Picker concede acceso por archivo con `drive.file`.
4. La primera conexión crea las pestañas faltantes. Si ya contienen datos, verifica la estructura antes de escribir. Volver a conectar conserva gastos y categorías.
5. Cargá el importe, fecha y categoría; el detalle es opcional. Tocá **Guardar gasto** y esperá la confirmación.

El navegador recuerda el ID y el nombre de la planilla en `localStorage`. El token solo vive en memoria y caduca: al volver o si vence, tocá **Conectar Google** otra vez. El borrador y el movimiento pendiente se conservan en `sessionStorage` de esa pestaña, incluso tras recargar; al cerrarla, el navegador normalmente elimina ese borrador. No es almacenamiento para usar en una computadora compartida. Los gastos confirmados viven en Sheets.

**Desconectar** elimina el token de esta sesión y vacía los datos mostrados. Conserva la selección y el borrador para poder retomar. Para revocar por completo el permiso de la aplicación usá la sección de conexiones de terceros de tu cuenta de Google.

Si falta internet o Google no confirma la respuesta, el formulario conserva sus datos y el mismo ID. Se bloquea la edición del movimiento pendiente para que un cambio accidental no se confunda con el gasto enviado. Volvé a conectar si hace falta y tocá **Reintentar y confirmar**. No hay reintentos de escritura silenciosos.

## Estructura de la planilla

### Movimientos

| A | B | C | D | E |
| --- | --- | --- | --- | --- |
| ID | Fecha | Categoría | Importe | Detalle |

Cada fila representa un gasto. El ID es un UUID estable, la fecha es una fecha numérica real de Sheets con formato `yyyy-mm-dd`, el importe es un **número** y el detalle es texto literal. `12500`, `12500,50`, `12500.50` y `12.500,50` son válidos. El ingreso admite dos decimales y montos positivos; no acepta notación científica. Los textos que empiezan por `=` se guardan como texto, no como fórmulas.

Podés corregir fechas, importes, categorías y detalles directamente en Drive con la web cerrada. Conservá los IDs, las cabeceras y los tipos: la fecha debe ser fecha y el importe número. No reordenes las columnas ni agregues datos a la derecha. Si hay un ID repetido, un importe de texto o una fecha inválida, la web muestra la pestaña y la fila que necesitan atención antes de continuar escribiendo.

### Categorías

La celda A1 dice `Categoría`; los nombres van desde A2. Una pestaña nueva se precarga con Alquiler, Expensas, Carnicería, Supermercado, Verdulería, Servicios, Facultad, Tenis, Limpieza y Otros. Una lista existente compatible se respeta, incluso si modificaste sus categorías.

Podés agregar una desde **+ Nueva** sin perder el formulario. Se ignoran espacios, mayúsculas y tildes al comprobar duplicados. También podés editar la lista directamente en Sheets. Cambiar un nombre en esta lista no modifica los gastos anteriores: para renombrar una categoría histórica, corregí también su columna en Movimientos. Usá el mismo nombre en ambas pestañas para mantener consistente el resumen. Los nombres históricos siguen apareciendo si tienen gastos.

### Resumen (opcional en Drive)

**La web ahora solo requiere Movimientos y Categorías.** Calcula el mes actual o el mes elegido directamente desde Movimientos. No crea, valida ni modifica Resumen al conectar. Si ya existe una pestaña con la fórmula anterior, se conserva y puede seguir consultándose en Drive. La descripción siguiente corresponde a esa pestaña opcional existente.

Una fórmula dinámica en A1 usa las categorías y los movimientos completos, con categorías en filas, meses en columnas y una fila **Total**. Los meses se ordenan por fechas reales, no alfabéticamente, y muestran `dic 2026`, `ene 2027`, etc. Incluye meses con movimientos; una planilla sin movimientos todavía no tiene columnas de meses. No hay un rango fijo de años ni una lista de meses generada por JavaScript.

Sheets recalcula la fórmula cuando editás Movimientos o Categorías, **aunque la web esté cerrada**. La web calcula su vista mensual a partir de los movimientos y los centavos; **Actualizar** vuelve a leer correcciones hechas en Drive. La fórmula usa funciones nativas `LET`, `MAKEARRAY`, `SUMPRODUCT`, `HSTACK`, `VSTACK` y `BYCOL`. No requiere Apps Script, triggers ni un servidor.

No escribas dentro del área de salida del resumen ni borres su fórmula. Si hay una pestaña llamada Resumen con contenido ajeno o una fórmula distinta, la app se detiene: renombrala para conservarla y volvé a conectar para crear un Resumen nuevo. Nunca la borra ni la reemplaza automáticamente. Las pestañas ajenas a estas tres no se modifican. Tampoco se cambia la configuración regional de una planilla existente.

La pestaña se prepara con espacio para 239 meses y 1.000 filas; las referencias son de columna completa. Si alguna vez llegás al borde del área de salida, agregá columnas o filas en Sheets. No cambies la fórmula.

### Cómo se evitan movimientos duplicados

El formulario conserva su UUID y bloquea envíos simultáneos. Antes de escribir se busca ese ID. La inserción de la fila y un recibo de `developerMetadata` con ID único se envían juntos en un `spreadsheets.batchUpdate` atómico. Si la respuesta se pierde, el recibo confirma el resultado; un segundo envío con ese mismo recibo no puede insertar otra fila. Las colisiones del identificador de metadata se resuelven comparando el UUID completo.

Los recibos propios con más de 48 horas se limpian en operaciones posteriores para no acumular metadata. Los IDs permanentes de Movimientos siguen permitiendo reconocer reintentos antiguos. No borres ni alteres un ID pendiente. La app no modifica metadata de otras aplicaciones. Las altas de categorías se vuelven a leer antes de escribir y usan Web Locks entre pestañas del mismo navegador; evitá editar simultáneamente la lista desde varios dispositivos.

## Publicar en GitHub Pages

Este proyecto usa el repositorio existente, sin crear otro ni cambiar su visibilidad. Desde una copia nueva, configurá el remoto solo si todavía no existe:

```sh
git remote -v
git remote add origin https://github.com/juliancavallo/expense-tracker.git
git add index.html styles.css assets js config.js config.example.js scripts tests README.md package.json .gitignore .nojekyll
git commit -m "Implementar registro de gastos con Google Sheets"
git push -u origin main
```

Si el remoto ya existe, no vuelvas a agregarlo. Si tiene commits, incorporalos antes de subir; no uses `push --force`.

En GitHub, abrí **Settings → Pages → Build and deployment**:

1. **Source:** Deploy from a branch.
2. **Branch:** `main`.
3. **Folder:** `/(root)`.
4. Guardá y esperá a que termine el despliegue de Pages.

El archivo `.nojekyll` sirve los archivos estáticos sin procesarlos con Jekyll. No hay paso de compilación. Los links, CSS, icono, configuración e imports usan rutas relativas y funcionan bajo `/expense-tracker/`. GitHub Free permite Pages para repositorios públicos; repositorios privados requieren un plan compatible. El sitio Pages puede ser público aunque el repositorio sea privado; la planilla continúa protegida por tu cuenta y sus permisos.

Después de editar `config.js`, hacé commit y push; Pages publicará el cambio. Recordá que publicar el sitio y habilitar OAuth son pasos distintos.

## Verificación

Pruebas de lógica, validación y API simulada:

```sh
node --test tests/*.test.mjs
```

Pruebas reales de interfaz en el navegador, con la demo y un viewport de 390 px: abrí [tests/browser.html](http://localhost:8000/expense-tracker/tests/browser.html). Comprueban el botón Guardar, la conservación del formulario al agregar categorías, la coma decimal y el resumen.

Chequeo HTTP del sitio publicado, sus estilos, icono y módulos ES:

```sh
node scripts/verify-site.mjs https://juliancavallo.github.io/expense-tracker/
```

Los tests locales verifican:

- Supermercado: $100 y $250 en diciembre de 2026 → $350; $80 en enero de 2027 → otro mes.
- Coma decimal, centavos, fechas válidas y categorías equivalentes.
- Doble clic, respuesta perdida después de guardar, concurrencia con el mismo ID, colisión de metadata, red caída y autorización vencida.
- Reconexión sin sobrescribir, pestañas faltantes e incompatibilidades sin escritura previa.
- Textos literales seguros, importes numéricos y almacenamiento del navegador bloqueado.

**La API simulada no ejecuta el motor de fórmulas de Google ni comprueba OAuth/Picker reales.** Para verificar Google de punta a punta, configurá los tres identificadores y autorizá una planilla privada de prueba desde el navegador. Cargá esos tres gastos: Resumen debe mostrar Supermercado y Total con $350 bajo `dic 2026` y $80 bajo `ene 2027`. Cerrá la web, cambiá el primer importe de 100 a 120 en Movimientos y comprobá que diciembre pase a $370 en Drive. Volvé a abrir la web y tocá Actualizar. Cambiá también un mes para comprobar que aparecen y se reordenan las columnas. Estas comprobaciones con Google quedan pendientes hasta autorizar la cuenta.

## Solución de problemas

- `origin_mismatch`: revisá el origen OAuth exacto, sin ruta; esperá la propagación de cambios y recargá.
- Picker no abre o clave inválida: revisá que estén habilitadas las tres APIs, el número de proyecto correcto, las restricciones de referrer y que las credenciales sean del mismo proyecto.
- `403` o `404`: confirmá la cuenta, permiso de edición, cuota y selección desde Picker. No alcanza con que la planilla exista en Drive.
- Autorización vencida: Conectar Google y después Reintentar y confirmar. No vacíes el formulario.
- Estructura incompatible: corregí la pestaña/fila indicada o renombrá la pestaña ajena y reconectá. Nunca es necesario borrar una planilla existente.
- `#REF!` en Resumen: despejá únicamente las celdas que bloquean su salida, o agregá espacio si llegó al borde. Conservá A1.
- `#ERROR!` en Resumen: revisá la configuración regional; si cambiaste el idioma/región después de conectar, conservá una copia de la pestaña renombrándola y reconectá para regenerar la fórmula con los separadores correctos.

## Referencias oficiales

- [Google Identity Services: modelo de token](https://developers.google.com/identity/oauth2/web/guides/use-token-model).
- [Google Picker: ejemplo para web](https://developers.google.com/workspace/drive/picker/guides/web-picker-sample) y [appId para drive.file](https://developers.google.com/workspace/drive/picker/reference/picker.pickerbuilder.setappid).
- [Sheets: operaciones atómicas](https://developers.google.com/workspace/sheets/api/guides/batch) y [developer metadata](https://developers.google.com/workspace/sheets/api/guides/metadata).
- [Funciones nativas de Google Sheets](https://support.google.com/docs/table/25273?hl=en).
- [Restricciones de API keys](https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys).
- [GitHub Pages: origen de publicación](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).
