import { onRequestPost as descargar } from './functions/api/descargar.js';

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // Si la ruta es /api/descargar y es POST, ejecuta tu función
    if (url.pathname === '/api/descargar' && request.method === 'POST') {
      return descargar({ request, env, ctx });
    }
    
    // Para todo lo demás, sirve los archivos estáticos desde el binding ASSETS
    return env.ASSETS.fetch(request);
  }
};
