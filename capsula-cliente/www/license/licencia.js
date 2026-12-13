import { validateLicense } from './validator.js';

const CONFIG = {
  appName: "CAMBIA_ESTO",
  trialDays: 7,
};

const KEYS = {
  license: 'capsula_license_jwt',
  firstRun: 'capsula_first_run',
  deviceId: 'capsula_device_id'
};

export function getDeviceId() {
  let id = localStorage.getItem(KEYS.deviceId);
  if (!id) {
    id = 'DEV-' + Date.now() + '-' + Math.floor(Math.random() * 100000);
    localStorage.setItem(KEYS.deviceId, id);
  }
  return id;
}

export async function checkStatus() {
  const now = Date.now();
  const deviceId = getDeviceId();
  
  let firstRun = localStorage.getItem(KEYS.firstRun);
  if (!firstRun) {
    firstRun = now;
    localStorage.setItem(KEYS.firstRun, firstRun);
  }
  
  const daysPassed = (now - firstRun) / (1000 * 60 * 60 * 24);
  const trialDaysLeft = Math.max(0, Math.ceil(CONFIG.trialDays - daysPassed));
  
  const saved = localStorage.getItem(KEYS.license);
  if (saved) {
    // Pasamos el deviceId para que verifique la vinculación
    const result = await validateLicense(saved, CONFIG.appName, deviceId);
    if (result.valid) {
      return { status: 'LICENSED', user: result.user, expires: result.expires, deviceId };
    }
    localStorage.removeItem(KEYS.license);
  }
  
  if (daysPassed <= CONFIG.trialDays) {
    return { status: 'TRIAL', daysLeft: trialDaysLeft, deviceId };
  }
  return { status: 'EXPIRED', deviceId };
}

export async function activate(jwt) {
  if (!jwt || jwt.trim() === '') return { ok: false, msg: 'Código vacío.' };
  
  const deviceId = getDeviceId();
  const result = await validateLicense(jwt.trim(), CONFIG.appName, deviceId);
  if (result.valid) {
    localStorage.setItem(KEYS.license, jwt.trim());
    return { ok: true, msg: '¡Licencia activada!' };
  }
  return { ok: false, msg: result.reason };
}
