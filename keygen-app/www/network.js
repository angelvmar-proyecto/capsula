// Módulo de red universal: FTP, WebDAV y HTTP POST

// --- 1. FTP ---
export function subirFTP(ip, user, pass, nombreArchivo, contenido) {
  return new Promise((resolve, reject) => {
    // Usamos la librería ftp que ya instalamos (o el polyfill)
    if (typeof window.FTPClient === 'undefined') return reject("Librería FTP no cargada.");
    
    const client = new window.FTPClient();
    client.on('ready', () => {
      const buffer = Buffer.from(contenido, 'utf8');
      client.put(buffer, '/' + nombreArchivo, (err) => {
        client.end();
        if (err) reject(err.message);
        else resolve("Subido por FTP.");
      });
    });
    client.on('error', (err) => {
      client.end();
      reject(err.message);
    });
    client.connect({ host: ip, user: user || 'anonymous', password: pass || '' });
  });
}

// --- 2. WebDAV ---
export async function subirWebDAV(ip, user, pass, nombreArchivo, contenido) {
  let url = ip.trim();
  if (!url.startsWith('http')) url = 'http://' + url;
  if (url.endsWith('/')) url = url.slice(0, -1);
  const urlDestino = `${url}/${nombreArchivo}`;

  const headers = { 'Content-Type': 'application/json' };
  if (user && pass) headers['Authorization'] = 'Basic ' + btoa(user + ':' + pass);

  const res = await fetch(urlDestino, { method: 'PUT', headers: headers, body: contenido });
  if (!res.ok) throw new Error(`Error WebDAV: ${res.status}`);
  return "Subido por WebDAV.";
}

// --- 3. HTTP POST (Para PC con Python o apps locales) ---
export async function subirHTTP(ip, user, pass, nombreArchivo, contenido) {
  let url = ip.trim();
  if (!url.startsWith('http')) url = 'http://' + url;
  if (url.endsWith('/')) url = url.slice(0, -1);

  const formData = new FormData();
  formData.append('file', new Blob([contenido], { type: 'application/json' }), nombreArchivo);

  const res = await fetch(url, { method: 'POST', body: formData });
  if (!res.ok) throw new Error(`Error HTTP: ${res.status}`);
  return "Subido por HTTP POST.";
}

// --- Prueba de conexión genérica ---
export async function probarConexionGenerica(tipo, ip, user, pass) {
  if (tipo === 'ftp') {
    return new Promise((resolve) => {
      const client = new window.FTPClient();
      client.on('ready', () => { client.end(); resolve(true); });
      client.on('error', () => { client.end(); resolve(false); });
      client.connect({ host: ip, user: user || 'anonymous', password: pass || '' });
    });
  } else {
    // WebDAV y HTTP usan fetch, solo probamos que responda
    try {
      let url = ip.trim();
      if (!url.startsWith('http')) url = 'http://' + url;
      const headers = {};
      if (user && pass) headers['Authorization'] = 'Basic ' + btoa(user + ':' + pass);
      const res = await fetch(url, { method: 'OPTIONS', headers });
      return res.ok || res.status === 405 || res.status === 200;
    } catch { return false; }
  }
}
