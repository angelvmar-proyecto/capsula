import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';

export async function guardarRespaldoLocal(nombreArchivo, contenidoJSON) {
  try {
    // 1. Guardar el archivo en la carpeta de Descargas del teléfono
    const result = await Filesystem.writeFile({
      path: nombreArchivo,
      data: contenidoJSON,
      directory: Directory.Downloads, // Carpeta "Descargas" pública
      encoding: Encoding.UTF8
    });

    // 2. Abrir el menú de compartir para que el usuario elija dónde guardarlo
    await Share.share({
      title: 'Respaldo Capsula',
      text: 'Respaldo de licencias y apps',
      url: result.uri, // URI del archivo guardado
      dialogTitle: 'Compartir respaldo a...'
    });

    return { ok: true, message: 'Respaldo guardado en Descargas y listo para compartir.' };
  } catch (error) {
    console.error('Error al guardar respaldo:', error);
    return { ok: false, message: error.message };
  }
}
