// Módulo de red para respaldos usando FTP
let ftpClient = null;

export function probarConexion(ip, user, pass, callback) {
  if (!ip) return callback(false, "Falta la IP.");
  
  if (ftpClient) { ftpClient.destroy(); }
  ftpClient = new window.FTPClient();

  ftpClient.on('ready', function() {
    callback(true, "Conectado exitosamente al FTP.");
    ftpClient.end();
  });

  ftpClient.on('error', function(err) {
    callback(false, "Error de conexión: " + err.message);
    ftpClient.end();
  });

  ftpClient.connect({
    host: ip,
    user: user || 'anonymous',
    password: pass || ''
  });
}

export function subirArchivoFTP(ip, user, pass, nombreArchivo, contenidoJSON) {
  return new Promise((resolve, reject) => {
    const client = new window.FTPClient();
    let connected = false;

    client.on('ready', function() {
      connected = true;
      // Intentamos subir el archivo al directorio raíz del USB
      // Si tu router lo guarda en una carpeta especifica (ej: /usb1_1/), se puede cambiar aqui
      const buffer = Buffer.from(contenidoJSON, 'utf8');
      
      client.put(buffer, '/' + nombreArchivo, function(err) {
        if (err) {
          reject("Error al subir archivo: " + err.message);
        } else {
          resolve("Archivo subido correctamente.");
        }
        client.end();
      });
    });

    client.on('error', function(err) {
      if (connected) return; // Ignorar errores posteriores a la conexión
      reject("Error de conexión: " + err.message);
      client.end();
    });

    client.connect({
      host: ip,
      user: user || 'anonymous',
      password: pass || ''
    });
  });
}
