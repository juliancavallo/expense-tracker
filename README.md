# Finanzas personales — frontend

Interfaz en HTML, CSS y JavaScript con módulos ES, sin frameworks ni compilación del frontend. Registra gastos en ARS y calcula el resumen mensual desde `Movimientos`. La tarjeta de últimos gastos fue eliminada.

- Frontend: [expense-tracker](https://github.com/juliancavallo/expense-tracker).
- API: [expense-tracker-api](https://github.com/juliancavallo/expense-tracker-api), checkout separado en `C:\Repos\expense-tracker-api`.
- La dirección de Cloudflare se obtiene al desplegar. GitHub Pages es la publicación anterior; la nueva API necesita Cloudflare.

## Arquitectura y sesión

Hay dos repositorios y dos Workers independientes. Este Worker sirve archivos estáticos y reenvía `/api/*` al Worker privado `expense-tracker-api` mediante un **Service Binding**. El navegador siempre habla con el mismo origen. La API no tiene una URL pública habilitada.

Google identifica al único usuario autorizado; no pide permisos de Drive. La API verifica firma, emisor, audiencia, vencimiento, nonce y correo del ID token. Luego emite una cookie `HttpOnly; Secure; SameSite=Lax`, válida durante 30 días. Cerrar una pestaña no cierra la sesión. Borrar cookies, usar incógnito, cambiar de navegador, cerrar sesión o alcanzar el vencimiento requiere volver a entrar.

La planilla es fija y privada. Una cuenta de servicio del backend tiene permiso de edición sobre ella. Sus tokens de Google se renuevan en el servidor. No hay Picker, tokens en localStorage, claves privadas en el frontend ni secretos en GitHub. `config.js` y `config.example.js` quedaron como referencia de la migración y no se importan.

## Probar la interfaz con un servidor estático

Con Node.js 22 o superior:

```sh
npm start
```

Abrí `http://localhost:8000/expense-tracker/?demo=1`. La demo usa datos en memoria y no accede a Google. También funciona con cualquier servidor estático en `/` o una subruta. Sin `?demo=1`, las operaciones reales necesitan `/api/*`.

```sh
npm test
node scripts/verify-site.mjs http://localhost:8000/expense-tracker/
```

Abrí `http://localhost:8000/expense-tracker/tests/browser.html` para las pruebas de interfaz: doble clic, diciembre de 2026 ($350), enero de 2027 ($80), coma decimal, categorías equivalentes y ancho móvil.

## Desarrollo y despliegue de ambos repositorios

1. Configurá primero Google y los secretos siguiendo el README de la API.
2. Usá la misma cuenta de Cloudflare para los dos Workers, en el plan **Workers Free**.
3. Desplegá la API primero y luego el frontend:

```powershell
cd C:\Repos\expense-tracker-api
npm ci
npx wrangler login
npm run deploy

cd C:\Repos\expense-tracker
npm ci
npm run deploy
```

`prepare:deploy` solo copia una lista explícita de archivos públicos a `.deploy/public`; no transforma JavaScript. Wrangler empaqueta únicamente el código del Worker. Las dependencias son herramientas de desarrollo, no bibliotecas del frontend.

Para probar los dos Workers localmente con el Service Binding:

```powershell
cd C:\Repos\expense-tracker
npm run prepare:deploy
npx wrangler dev -c wrangler.jsonc -c ..\expense-tracker-api\wrangler.jsonc
```

La API debe tener su `.dev.vars` local, ignorado por Git. Para probar cookies seguras usá un entorno HTTPS apropiado; la demo estática no las necesita. Autorizá en el cliente OAuth el origen local que uses, por ejemplo `http://localhost:8787`, y para producción el origen exacto `https://expense-tracker.TU-SUBDOMINIO.workers.dev`, sin ruta ni barra final. El login usa Google Identity Services con callback JavaScript; no necesita un secreto OAuth ni redirect URI.

Después de desplegar verificá:

```sh
node scripts/verify-site.mjs https://expense-tracker.TU-SUBDOMINIO.workers.dev/
```

Entrá con tu cuenta, guardá un gasto de prueba, cerrá y reabrí la pestaña para comprobar la sesión, y verificá la fila desde Drive. Estas comprobaciones reales requieren la configuración y autorización de tus cuentas.

## Publicación anterior en GitHub Pages

Pages puede servir la demo de estos archivos, pero no ejecuta la API ni el puente del Worker. No publiques esta migración sobre la versión anterior antes de tener lista la nueva URL. Para la versión antigua, el origen OAuth era `https://juliancavallo.github.io`, distinto de la URL con ruta `https://juliancavallo.github.io/expense-tracker/`.

El frontend nuevo no necesita API key ni Picker API. Si conservás la key anterior para otro uso, restringila por API y por referentes HTTP autorizados; si dejó de usarse, podés eliminarla en Google Cloud. Nunca pongas tokens, claves de cuentas de servicio ni secretos OAuth en archivos estáticos, aunque se inyecten desde GitHub Secrets: todo lo publicado en el navegador es visible.

## Datos y recuperación

- Importe numérico, fecha, categoría, detalle e ID estable por gasto. El backend valida todo nuevamente.
- La lista de categorías elimina equivalencias por espacios, mayúsculas y tildes.
- Un gasto pendiente conserva su ID y el formulario en sessionStorage ante una falla. Reintentar confirma el mismo movimiento mediante una reserva atómica en Sheets.
- `Resumen` es opcional y la aplicación no lo toca. La vista mensual se calcula desde `Movimientos`; los cambios hechos en Drive se ven al tocar Actualizar.
- El backend preserva pestañas y datos existentes y rechaza estructuras incompatibles antes de escribir.
- Los módulos de dominio existen en ambos repositorios para que cada despliegue sea autónomo; al cambiar las reglas de importes, fechas o categorías, actualizá sus validaciones y pruebas en ambos.

Documentación oficial: [Workers y archivos estáticos](https://developers.cloudflare.com/workers/static-assets/), [Service Bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/), [plan gratuito](https://developers.cloudflare.com/workers/platform/pricing/).
