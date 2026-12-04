import { validateLicense } from './validator.js';

const APP_NAME = "NombreDeTuApp"; 
const TRIAL_DAYS = 7;             

const LICENSE_KEY = 'app_license_jwt';
const FIRST_RUN_KEY = 'app_first_run';

export async function checkLicenseStatus() {
  const now = Date.now();
  
  let firstRun = localStorage.getItem(FIRST_RUN_KEY);
  if (!firstRun) {
    firstRun = now;
    localStorage.setItem(FIRST_RUN_KEY, firstRun);
  }
  
  const daysPassed = (now - firstRun) / (1000 * 60 * 60 * 24);
  const trialActive = daysPassed <= TRIAL_DAYS;
  const trialDaysLeft = Math.max(0, Math.ceil(TRIAL_DAYS - daysPassed));

  const savedLicense = localStorage.getItem(LICENSE_KEY);
  
  if (savedLicense) {
    const result = await validateLicense(savedLicense, APP_NAME);
    if (result.valid) {
      return { status: 'LICENSED', user: result.user, expires: result.expires };
    } else {
      localStorage.removeItem(LICENSE_KEY); 
    }
  }

  if (trialActive) {
    return { status: 'TRIAL', daysLeft: trialDaysLeft };
  }

  return { status: 'EXPIRED' };
}

export async function activateLicense(jwt) {
  if (!jwt || jwt.trim() === '') {
    return { success: false, message: 'Ingresa un código de licencia.' };
  }
  
  const result = await validateLicense(jwt.trim(), APP_NAME);
  
  if (result.valid) {
    localStorage.setItem(LICENSE_KEY, jwt.trim());
    return { success: true, message: '¡Licencia activada! Gracias por tu compra.' };
  } else {
    return { success: false, message: result.reason };
  }
}
