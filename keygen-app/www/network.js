// Módulo de red usando fetch nativo (100% compatible con WebView)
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

export async function probarConexionGenerica(tipo, ip, user, pass) {
  try {
    let url = ip.trim();
    if (!url.startsWith('http')) url = 'http://' + url;
    const headers = {};
    if (user && pass) headers['Authorization'] = 'Basic ' + btoa(user + ':' + pass);
    const res = await fetch(url, { method: 'OPTIONS', headers });
    // Algunos servidores no permiten OPTIONS, así que si da 200, 204 o 405, asumimos que está vivo.
    return res.ok || res.status === 405 || res.status === 200 || res.status === 204;
  } catch { return false; }
}
