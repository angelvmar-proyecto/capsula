# Capsula Cliente - Plantilla de Licencias

Este paquete se inyecta en cualquier app para darle 7 dias de prueba y bloquearla hasta que se compre una licencia.

## Como integrar en una app nueva:

1. Copia la carpeta `www/license` completa dentro de tu app.
2. Abre el archivo `www/license/license-manager.js` y cambia `APP_NAME = "TuApp"` por el nombre exacto de la app.
3. En el archivo principal de tu app (ej. `app.js`), agrega esto al inicio:

```javascript
import { checkLicenseStatus, activateLicense } from './license/license-manager.js';

async function iniciarApp() {
  const status = await checkLicenseStatus();

  if (status.status === 'EXPIRED') {
    document.body.innerHTML = `
      <div style="text-align:center; padding: 20px; font-family: sans-serif;">
        <h2>Periodo de prueba terminado</h2>
        <p>Por favor, ingresa tu licencia para seguir usando la app.</p>
        <input type="text" id="input-licencia" placeholder="Pega tu licencia aqui" style="width: 80%; padding: 10px; margin-bottom: 10px;">
        <button onclick="procesarLicencia()" style="padding: 10px 20px;">Activar</button>
      </div>
    `;
  } else if (status.status === 'TRIAL') {
    alert(`Bienvenido. Te quedan ${status.daysLeft} dias de prueba.`);
  } else if (status.status === 'LICENSED') {
    alert(`Bienvenido, ${status.user}. Tu licencia vence el: ${status.expires}`);
  }
}

window.procesarLicencia = async function() {
  const jwt = document.getElementById('input-licencia').value;
  const resultado = await activateLicense(jwt);
  if (resultado.success) {
    alert(resultado.message);
    location.reload(); 
  } else {
    alert("Error: " + resultado.message);
  }
};

iniciarApp();

