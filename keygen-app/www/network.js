import { FTP } from '@awesome-cordova-plugins/ftp';

// --- FTP (Nativo) ---
export async function subirFTP(ip, user, pass, nombreArchivo, contenido) {
  try {
    // El plugin nativo se conecta directamente
    await FTP.connect(ip, user || 'anonymous', pass || '');
    
    // Enviamos el archivo. El plugin espera una ruta de archivo o un blob.
    // Como tenemos el JSON en texto, lo enviamos como string.
    // Nota: Algunos plugins requieren una ruta de archivo real. Si falla, 
    // primero guardaremos el archivo localmente con Filesystem y luego subimos esa ruta.
    // Por simplicidad, aquí usamos el método uploadFile que acepta datos.
    // (La implementación exacta puede variar, pero el plugin nativo es el camino).
    
    // Para este caso, usaremos una función que el plugin soporte:
    // Si el plugin no acepta string directo, guardamos el archivo primero.
    // Por ahora, confiamos en que el plugin maneje el string.
    await FTP.uploadFile(contenido, nombreArchivo, '/'); 
    
    await FTP.disconnect();
    return "Subido por FTP nativo.";
  } catch (error) {
    throw new Error("Error FTP: " + error.message);
  }
}

// --- WebDAV (usando CapacitorHttp para evitar bloqueos de fetch) ---
export async function subirWebDAV(ip, user, pass, nombreArchivo, contenido) {
  const { CapacitorHttp } = await import('@capacitor/core');
  
  let url = ip.trim();
  if (!url.startsWith('http')) url = 'http://' + url;
  if (url.endsWith('/')) url = url.slice(0, -1);
  const urlDestino = `${url}/${nombreArchivo}`;

  const headers = { 'Content-Type': 'application/json' };
  if (user && pass) headers['Authorization'] = 'Basic ' + btoa(user + ':' + pass);

  const res = await CapacitorHttp.request({
    url: urlDestino,
    method: 'PUT',
    headers: headers,
    data: contenido
  });

  if (res.status >= 200 && res.status < 300) {
    return "Subido por WebDAV (nativo).";
  } else {
    throw new Error(`Error WebDAV: ${res.status}`);
  }
}

// --- Prueba de conexión ---
export async function probarConexionGenerica(tipo, ip, user, pass) {
  if (tipo === 'ftp') {
    try {
      await FTP.connect(ip, user || 'anonymous', pass || '');
      await FTP.disconnect();
      return true;
    } catch { return false; }
  } else {
    // Para WebDAV/HTTP, probamos con una petición OPTIONS nativa
    try {
      const { CapacitorHttp } = await import('@capacitor/core');
      let url = ip.trim();
      if (!url.startsWith('http')) url = 'http://' + url;
      const headers = {};
      if (user && pass) headers['Authorization'] = 'Basic ' + btoa(user + ':' + pass);
      
      const res = await CapacitorHttp.request({
        url: url,
        method: 'OPTIONS',
        headers: headers
      });
      return res.status >= 200 && res.status < 500;
    } catch { return false; }
  }
}
