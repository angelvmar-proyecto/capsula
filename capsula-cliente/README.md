# 📦 Capsula Cliente - Kit Universal de Licencias

## 🚀 Instalación en 3 pasos

1. Copia la carpeta capsula-cliente dentro de tu-app/www/
2. En www/license/licencia.js cambia appName: 'CAMBIA_ESTO' por el nombre real de tu app.
3. En tu index.html agrega antes de tu script principal:

   <script src='capsula-cliente/www/license/vendor/jose.js' type='module'></script>
   <script src='capsula-cliente/www/license/vendor/qrcode.js'></script>

4. En tu app.js agrega al inicio:

   import { iniciarControlDeLicencia } from './capsula-cliente/integrar.js';
   await iniciarControlDeLicencia();

## 🔒 Vinculación al Dispositivo

La licencia está vinculada al Device ID. Si un cliente pasa su licencia a otro dispositivo, será rechazada automáticamente.

Esto significa que si el cliente cambia de teléfono, deberás generar una nueva licencia con su nuevo Device ID.
