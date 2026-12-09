// Módulo de red para respaldos
export async function probarConexion(ip, user, pass) {
  if (!ip) throw new Error("Falta la IP o URL del router.");
  
  // Limpiamos la IP (por si el usuario pone http:// o termina en /)
  let url = ip.trim();
  if (!url.startsWith('http')) url = 'http://' + url;
  if (url.endsWith('/')) url = url.slice(0, -1);

  try {
    const headers = {};
    if (user && pass) {
      headers['Authorization'] = 'Basic ' + btoa(user + ':' + pass);
    }

    // Hacemos una petición OPTIONS o PROPFIND para ver si el servidor responde
    const response = await fetch(url, { method: 'OPTIONS', headers: headers });
    
    if (response.ok || response.status === 405) {
      return true; // El servidor responde (WebDAV o HTTP)
    }
    return false;
  } catch (error) {
    console.error("Error de conexión:", error);
    return false;
  }
}

export async function subirArchivoWebDAV(ip, user, pass, nombreArchivo, contenidoJSON) {
  let url = ip.trim();
  if (!url.startsWith('http')) url = 'http://' + url;
  if (url.endsWith('/')) url = url.slice(0, -1);
  
  const urlDestino = `${url}/${nombreArchivo}`;

  const headers = {
    'Content-Type': 'application/json',
  };
  if (user && pass) {
    headers['Authorization'] = 'Basic ' + btoa(user + ':' + pass);
  }

  try {
    // Enviamos el archivo usando el método PUT (estándar WebDAV)
    const response = await fetch(urlDestino, {
      method: 'PUT',
      headers: headers,
      body: contenidoJSON
    });

    if (response.ok || response.status === 201 || response.status === 204) {
      return true;
    } else {
      throw new Error(`El servidor respondió con estado: ${response.status}`);
    }
  } catch (error) {
    console.error("Error al subir:", error);
    throw error;
  }
}
