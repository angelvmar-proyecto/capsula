// Usamos el objeto global de Capacitor para no romper el WebView
export async function guardarRespaldoLocal(nombreArchivo, contenidoJSON) {
  try {
    const Filesystem = window.Capacitor.Plugins.Filesystem;
    const Share = window.Capacitor.Plugins.Share;

    if (!Filesystem) throw new Error("El plugin Filesystem no está disponible.");

    const result = await Filesystem.writeFile({
      path: nombreArchivo,
      data: contenidoJSON,
      directory: 'DOCUMENTS', // Guarda en Documentos (más accesible que Descargas)
      encoding: 'utf8'
    });

    if (Share) {
      await Share.share({
        title: 'Respaldo Capsula',
        text: 'Respaldo de licencias y apps',
        url: result.uri,
        dialogTitle: 'Compartir respaldo a...'
      });
    }

    return { ok: true, message: 'Respaldo guardado en Documentos y listo para compartir.' };
  } catch (error) {
    console.error('Error al guardar respaldo:', error);
    return { ok: false, message: error.message };
  }
}
