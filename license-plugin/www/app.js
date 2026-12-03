import { validateLicense } from './validator.js';

// El nombre debe coincidir con el que pusiste en Keygen
const APP_NAME = 'TransportLog'; 

window.activar = async () => {
  const input = document.getElementById('license-input').value.trim();
  const errorMsg = document.getElementById('error-msg');
  
  if (!input) {
    errorMsg.textContent = 'Por favor, pega una licencia.';
    return;
  }

  const result = await validateLicense(input, APP_NAME);

  if (result.valid) {
    document.getElementById('activation-screen').style.display = 'none';
    document.getElementById('app-content').style.display = 'block';
    document.getElementById('status').textContent = 'Activada';
    document.getElementById('status').style.color = '#44ff44';
    document.getElementById('user-name').textContent = result.user;
    document.getElementById('user-features').textContent = result.features.join(', ');
    document.getElementById('user-expires').textContent = result.expires;
    localStorage.setItem('my_license', input);
  } else {
    errorMsg.textContent = '❌ ' + result.reason;
  }
};
