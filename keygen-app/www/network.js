// Módulo de red usando globales de Capacitor y Cordova

export async function subirFTP(ip, user, pass, nombreArchivo, contenido) {
  return new Promise((resolve, reject) => {
    // El plugin cordova-plugin-ftp se expone en window.cordova.plugins.FTP
    const FTP = window.cordova?.plugins?.FTP || window.FTP;
    
    if (!FTP) return reject("El plugin FTP nativo no está disponible en este dispositivo.");

    FTP.connect(ip, user || 'anonymous', pass || '', 
      async () => {
        try {
          // Subimos el archivo. El plugin acepta el contenido en texto
          await FTP.uploadFile(contenido, nombreArchivo, '/');
          await FTP.disconnect();
          resolve("Subido por FTP nativo con éxito.");
        } catch (e) {
          FTP.disconnect();
          reject("Error al subir: " + e.message);
        }
      },
      (error) => {
        reject("Error de conexión FTP: " + error);
      }
    );
  });
}

export async function subirWebDAV(ip, user, pass, nombreArchivo, contenido) {
  let url = ip.trim();
  if (!url.startsWith('http')) url = 'http://' + url;
  if (url.endsWith('/')) url = url.slice(0, -1);
  const urlDestino = `${url}/${nombreArchivo}`;

  const headers = { 'Content-Type': 'application/json' };
  if (user && pass) headers['Authorization'] = 'Basic ' + btoa(user + ':' + pass);

  // Usamos el CapacitorHttp nativo si está disponible, si no, fetch normal
  const CapacitorHttp = window.Capacitor?.Plugins?.CapacitorHttp;
  
  if (CapacitorHttp) {
    const res = await CapacitorHttp.request({
      url: urlDestino, method: 'PUT', headers: headers, data: contenido
    });
    if (res.status >= 200 && res.status < 300) return "Subido por WebDAV (nativo).";
    throw new Error(`Error WebDAV: ${res.status}`);
  } else {
    const res = await fetch(urlDestino, { method: 'PUT', headers: headers, body: contenido });
    if (res.ok) return "Subido por WebDAV (fetch).";
    throw new Error(`Error WebDAV: ${res.status}`);
  }
}

export async function probarConexionGenerica(tipo, ip, user, pass) {
  if (tipo === 'ftp') {
    return new Promise((resolve) => {
      const FTP = window.cordova?.plugins?.FTP || window.FTP;
      if (!FTP) return resolve(false);
      
      FTP.connect(ip, user || 'anonymous', pass || '', 
        () => { FTP.disconnect(); resolve(true); },
        () => { resolve(false); }
      );
    });
  } else {
    try {
      let url = ip.trim();
      if (!url.startsWith('http')) url = 'http://' + url;
      const headers = {};
      if (user && pass) headers['Authorization'] = 'Basic ' + btoa(user + ':' + pass);
      
      const CapacitorHttp = window.Capacitor?.Plugins?.CapacitorHttp;
      if (CapacitorHttp) {
        const res = await CapacitorHttp.request({ url: url, method: 'OPTIONS', headers: headers });
        return res.status >= 200 && res.status < 500;
      } else {
        const res = await fetch(url, { method: 'OPTIONS', headers });
        return res.ok || res.status === 405;
      }
    } catch { return false; }
  }
}
