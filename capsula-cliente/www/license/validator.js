import { jwtVerify, importSPKI } from './vendor/jose.js';

const ISSUER = 'angelvmar-license-issuer';
let publicKey = null;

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

export async function validateLicense(jwt, expectedApp, expectedDeviceId = null) {
  try {
    const key = await loadPublicKey();
    if (!key) throw new Error('No se pudo cargar la clave pública.');

    const { payload } = await jwtVerify(jwt, key, {
      issuer: ISSUER,
      algorithms: ['RS256']
    });

    if (payload.app !== expectedApp) {
      return { valid: false, reason: 'Esta licencia es para otra aplicación.' };
    }

    // VERIFICACIÓN DE VINCULACIÓN AL DISPOSITIVO
    if (expectedDeviceId && payload.clientCode && payload.clientCode !== expectedDeviceId) {
      return { valid: false, reason: 'Esta licencia está vinculada a otro dispositivo.' };
    }

    return {
      valid: true,
      user: payload.sub,
      features: payload.features,
      clientCode: payload.clientCode,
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
