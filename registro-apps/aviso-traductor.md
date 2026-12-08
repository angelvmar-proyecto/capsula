# AVISO PARA LA IA (App: traductor)

Hola. Antes de empezar, por favor lee el registro central en:
`~/capsula/registro-apps/registro.json`

## Datos de esta App
- **Carpeta local:** `~/traductor`
- **APP_NAME (para licencias):** `AsistenteVentas`
- **Versión actual:** 1.0.0

## Contexto
Acabo de copiar la carpeta `www/license` dentro de este proyecto. Contiene:
- `license-manager.js` (trial de 7 días y bloqueo)
- `validator.js` y `public.pem` (validación JWT)
- `vendor/jose.js` (dependencia)

## Tareas
1. Dime en qué archivo principal (`app.js`, `index.js`, etc.) inicializamos la validación.
2. En `www/license/license-manager.js`, asegúrate de que `APP_NAME` sea exactamente `"AsistenteVentas"`.
3. Crea una pantalla de bloqueo (HTML/CSS) para cuando el trial expire o la licencia falle. Debe incluir un input para pegar el JWT y un botón "Activar".
4. Dame el código para llamar a `checkLicenseStatus()` al arrancar y manejar los estados `TRIAL`, `EXPIRED` y `LICENSED`.

Trabaja paso a paso y no escribas todo el código de golpe. Pregúntame antes de asumir algo.
