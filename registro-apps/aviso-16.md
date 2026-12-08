# AVISO PARA LA IA (App: 16)

Hola. Antes de empezar, por favor lee el registro central en:
`~/capsula/registro-apps/registro.json`

## Datos de esta App (Leídos desde el APK)
- **Nombre Interno del Paquete:** `16`
- **Versión Actual:** 1.0
- **Respaldo APK:** `~/capsula/registro-apps/apks/app-debug.apk`

## Contexto
Acabo de copiar la carpeta `www/license` dentro de este proyecto. Contiene:
- `license-manager.js` (trial de 7 días y bloqueo)
- `validator.js` y `public.pem` (validación JWT)
- `vendor/jose.js` (dependencia)

## Tareas
1. Dime en qué archivo principal (`app.js`, `index.js`, etc.) inicializamos la validación.
2. En `www/license/license-manager.js`, asegúrate de que `APP_NAME` sea exactamente `"16"`.
3. Crea una pantalla de bloqueo (HTML/CSS) para cuando el trial expire o la licencia falle. Debe incluir un input para pegar el JWT y un botón "Activar".
4. Dame el código para llamar a `checkLicenseStatus()` al arrancar y manejar los estados `TRIAL`, `EXPIRED` y `LICENSED`.

Trabaja paso a paso y no escribas todo el código de golpe. Pregúntame antes de asumir algo.
