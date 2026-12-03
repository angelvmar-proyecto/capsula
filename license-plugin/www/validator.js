import { jwtVerify, importSPKI } from './vendor/jose.js';

const ISSUER = 'angelvmar-license-issuer';
let publicKey = null;

// Cargar la clave pública desde el archivo
async function loadPublicKey() {
  if (publicKey) return publicKey;
  try {
    const response = await fetch('./public.pem');
    const pemText = await response.text();
    publicKey = await importSPKI(pemText, 'RS256');
    return publicKey;
  } catch (error) {
    console.error('Error cargando clave pública:', error);
    return null;
  }
}

/**
 * Valida una licencia JWT.
 * @param {string} jwt - El token de licencia.
 * @param {string} expectedApp - El nombre de la app (ej. 'TransportLog').
 * @returns {object} - Resultado de la validación.
 */
export async function validateLicense(jwt, expectedApp) {
  try {
    const key = await loadPublicKey();
    if (!key) throw new Error('No se pudo cargar la clave pública.');

    // Verificar firma y expiración
    const { payload } = await jwtVerify(jwt, key, {
      issuer: ISSUER,
      algorithms: ['RS256']
    });

    // Verificar que la licencia sea para esta app
    if (payload.app !== expectedApp) {
      return { valid: false, reason: 'Esta licencia es para otra aplicación.' };
    }

    // Opcional: Verificar si el ID del usuario coincide con el del dispositivo
    // if (payload.sub !== localStorage.getItem('device_id')) {
    //   return { valid: false, reason: 'Licencia no válida para este dispositivo.' };
    // }

    return { 
      valid: true, 
      user: payload.sub, 
      features: payload.features,
      expires: new Date(payload.exp * 1000).toLocaleDateString()
    };

  } catch (err) {
    if (err.name === 'JWTExpired') {
      return { valid: false, reason: 'La licencia ha expirado.' };
    }
    if (err.name === 'JWSSignatureVerificationFailed') {
      return { valid: false, reason: 'Firma inválida. Licencia alterada.' };
    }
    return { valid: false, reason: 'Error: ' + err.message };
  }
}
