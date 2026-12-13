import { SignJWT, importPKCS8 } from './vendor/jose.js';
import { guardarRespaldoLocal } from './backup.js';
import { subirFTP, subirWebDAV, subirHTTP, probarConexionGenerica } from './network.js';

const KEY_STORAGE = 'keygen_private_key_pem';
const DB_STORAGE = 'keygen_licenses_db';
const APPS_STORAGE = 'keygen_apps_db';
const PIN_STORAGE = 'keygen_pin';
const NET_STORAGE = 'keygen_network_config';
const JKS_STORAGE = 'keygen_jks_credentials';
const ISSUER = 'angelvmar-license-issuer';

let privateKey = null;
let jksBase64 = null;

const $ = (id) => document.getElementById(id);

async function loadKey(pem) {
  try { privateKey = await importPKCS8(pem, 'RS256'); return true; } 
  catch (e) { alert('Clave inválida.'); return false; }
}

function showApp() {
  $('key-section').style.display = 'none';
  $('gen-section').style.display = 'block';
  $('db-section').style.display = 'block';
  $('bottom-nav').style.display = 'flex';
  renderDB();
  renderAppsList();
  loadNetworkConfig();
  loadJKSConfig();
}

// --- NAVEGACIÓN (TABS) ---
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(nav => nav.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    item.classList.add('active');
    $(item.getAttribute('data-target')).classList.add('active');
  });
});

// --- SEGURIDAD (PIN) ---
function checkPin() {
  const savedPin = localStorage.getItem(PIN_STORAGE);
  if (!savedPin) {
    const newPin = prompt('🔒 Crea un PIN de 4 dígitos para proteger tus llaves:');
    if (newPin && newPin.length === 4) localStorage.setItem(PIN_STORAGE, newPin);
  }
  if (localStorage.getItem(PIN_STORAGE)) {
    $('main-app').style.display = 'none'; $('lock-screen').style.display = 'block';
  } else { $('main-app').style.display = 'block'; }
}

$('unlock-btn').onclick = () => {
  if ($('pin-input').value === localStorage.getItem(PIN_STORAGE)) {
    $('lock-screen').style.display = 'none'; $('main-app').style.display = 'block'; initKey();
  } else { alert('PIN incorrecto'); }
};

// --- LECTOR DE APK INDIVIDUAL (LICENCIAS) ---
$('pick-apk-btn').onclick = () => { $('apk-file').click(); };
$('apk-file').onchange = async (e) => {
  const file = e.target.files[0]; if (!file) return;
  const btn = $('pick-apk-btn'); btn.textContent = '⏳'; btn.disabled = true;
  try {
    const parser = new window.AppInfoParser(file);
    const info = await parser.parse();
    if (info && info.package) {
      $('app-name').value = info.package; $('app-name').removeAttribute('readonly');
      let apps = JSON.parse(localStorage.getItem(APPS_STORAGE) || '[]');
      if (!apps.find(a => a.package === info.package)) {
        apps.push({ package: info.package, version: info.versionName, date: new Date().toISOString() });
        localStorage.setItem(APPS_STORAGE, JSON.stringify(apps)); renderAppsList();
      }
      alert(`✅ APK leído:\nPaquete: ${info.package}\nVersión: ${info.versionName}`);
    } else { alert('❌ No se encontró el paquete.'); }
  } catch (error) { alert('❌ Error al leer APK:\n' + error.message); } 
  finally { btn.textContent = '📱'; btn.disabled = false; $('apk-file').value = ''; }
};

// --- ESCÁNER DE CARPETA DE APKS ---
$('scan-folder-btn').onclick = () => { $('folder-input').click(); };

$('folder-input').onchange = async (e) => {
  const files = Array.from(e.target.files).filter(f => f.name.toLowerCase().endsWith('.apk'));
  if (files.length === 0) {
    return alert("No se encontraron archivos .apk en la carpeta seleccionada.");
  }

  const btn = $('scan-folder-btn');
  const status = $('scan-status');
  btn.disabled = true;
  
  let apps = JSON.parse(localStorage.getItem(APPS_STORAGE) || '[]');
  let actualizadas = 0;
  let nuevas = 0;
  let errores = 0;

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    status.textContent = `⏳ Procesando ${i + 1} de ${files.length}: ${file.name}`;
    
    try {
      const parser = new window.AppInfoParser(file);
      const info = await parser.parse();
      
      if (info && info.package) {
        const existing = apps.find(a => a.package === info.package);
        if (existing) {
          existing.version = info.versionName;
          existing.date = new Date().toISOString();
          actualizadas++;
        } else {
          apps.push({ package: info.package, version: info.versionName, date: new Date().toISOString() });
          nuevas++;
        }
      } else {
        errores++;
      }
    } catch (err) {
      console.error("Error con " + file.name, err);
      errores++;
    }
  }

  localStorage.setItem(APPS_STORAGE, JSON.stringify(apps));
  renderAppsList();
  
  status.textContent = `✅ Listo: ${actualizadas} actualizadas, ${nuevas} nuevas, ${errores} errores.`;
  btn.disabled = false;
  $('folder-input').value = ''; // Limpiar el input

  alert(`✅ Escaneo completado.\n\nActualizadas: ${actualizadas}\nNuevas: ${nuevas}\nErrores: ${errores}`);
};

// --- BASE DE DATOS ---
function getDB() { return JSON.parse(localStorage.getItem(DB_STORAGE) || '[]'); }
function saveDB(data) { localStorage.setItem(DB_STORAGE, JSON.stringify(data)); }

function renderDB() {
  const data = getDB(); const query = $('search-input').value.toLowerCase();
  $('stat-total').textContent = data.length;
  $('stat-users').textContent = new Set(data.map(d => d.user)).size;
  $('stat-apps').textContent = new Set(data.map(d => d.app)).size;
  const filtered = data.filter(item => item.user.toLowerCase().includes(query) || item.app.toLowerCase().includes(query) || (item.notes && item.notes.toLowerCase().includes(query))).reverse();
  const container = $('list-container');
  if (filtered.length === 0) { container.innerHTML = '<p class="hint" style="text-align:center;">No hay licencias.</p>'; return; }
  const now = Date.now();
  container.innerHTML = filtered.map((item) => {
    const isExpired = item.expiresAt < now;
    const expDate = new Date(item.expiresAt).toLocaleDateString();
    const statusClass = isExpired ? 'expired' : 'active';
    const statusText = isExpired ? 'Expirada' : 'Activa';
    const trialBadge = item.features.includes('trial') ? '<span class="badge" style="background:#b45309; color:#fef3c7; margin-left:5px;">TRIAL</span>' : '';
    return `
      <div class="license-card ${statusClass}">
        <div class="lc-header"><strong>${item.user} ${trialBadge}</strong><span class="badge ${statusClass}">${statusText}</span></div>
        <div class="lc-body">
          <p>📱 <b>App:</b> ${item.app}</p>
          <p>📞 <b>Código:</b> ${item.clientCode || 'N/A'}</p>
          ${item.notes ? `<p>📝 <b>Nota:</b> ${item.notes}</p>` : ''}
          <p>📅 <b>Vence:</b> ${expDate}</p>
        </div>
        <div class="lc-actions">
          <button onclick="copyJWT('${item.jwt}')" class="secondary">📋 Texto</button>
          <button onclick="shareJWT('${item.jwt}', '${item.app}')" class="secondary">📤 Compartir</button>
          <button onclick="showQR('${item.jwt}')" class="secondary">📷 QR</button>
          <button onclick="deleteLicense('${item.jwt}')" class="danger">❌</button>
        </div>
      </div>`;
  }).join('');
}

function renderAppsList() {
  const apps = JSON.parse(localStorage.getItem(APPS_STORAGE) || '[]');
  const container = $('apps-list-container');
  if (apps.length === 0) { container.innerHTML = '<p class="hint" style="text-align:center;">Aún no hay apps registradas.</p>'; return; }
  container.innerHTML = apps.map(app => `
    <div class="license-card active" style="margin-bottom: 10px;">
      <div class="lc-header"><strong>${app.package}</strong></div>
      <div class="lc-body">
        <p>Versión: ${app.version}</p>
        <p style="font-size:0.8rem; color:#64748b;">Actualizado: ${new Date(app.date).toLocaleDateString()}</p>
      </div>
    </div>`).join('');
}

// --- ACCIONES ---
window.copyJWT = async (jwt) => { try { await navigator.clipboard.writeText(jwt); alert('✅ Texto copiado'); } catch { alert('❌ Error'); } };
window.shareJWT = async (jwt, appName) => {
  const text = `Licencia para ${appName}:\n\n${jwt}`;
  if (navigator.share) { try { await navigator.share({ title: 'Licencia', text: text }); } catch (e) { console.log(e); } } else { alert('Compartir no soportado.'); }
};
window.showQR = (jwt) => { const qr = qrcode(0, 'L'); qr.addData(jwt); qr.make(); $('qr-canvas-container').innerHTML = qr.createImgTag(5); $('qr-modal').style.display = 'flex'; };
window.deleteLicense = (jwt) => { if (!confirm('¿Eliminar esta licencia?')) return; saveDB(getDB().filter(item => item.jwt !== jwt)); renderDB(); };

// --- EVENTOS GENERALES ---
$('search-input').addEventListener('input', renderDB);
$('close-qr').onclick = () => $('qr-modal').style.display = 'none';

$('trial-btn').onclick = () => {
  $('app-name').value = 'App de Prueba'; $('app-name').removeAttribute('readonly');
  $('client-code').value = 'TRIAL_' + Math.floor(Math.random() * 10000);
  $('user-id').value = 'Trial_' + Math.floor(Math.random() * 10000);
  $('notes').value = 'Prueba automática'; $('features').value = 'trial, pro'; $('days').value = $('trial-type').value;
};

$('save-key-btn').onclick = async () => {
  const pem = $('key-input').value.trim();
  if (!pem.includes('BEGIN PRIVATE KEY')) { alert('Formato inválido (PKCS#8).'); return; }
  if (await loadKey(pem)) { localStorage.setItem(KEY_STORAGE, pem); showApp(); }
};

$('clear-db-btn').onclick = () => { if (!confirm('¿Borrar TODO el registro?')) return; localStorage.removeItem(DB_STORAGE); renderDB(); };

$('license-form').onsubmit = async (e) => {
  e.preventDefault(); if (!privateKey) return;
  const app = $('app-name').value.trim(); 
  const clientCode = $('client-code').value.trim();
  const user = $('user-id').value.trim();
  const notes = $('notes').value.trim(); const features = $('features').value.split(',').map(f => f.trim()).filter(Boolean);
  const days = Math.max(1, parseInt($('days').value, 10) || 365); const now = Math.floor(Date.now() / 1000);
  const expiresAt = (now + days * 86400) * 1000;

  try {
    const jwt = await new SignJWT({ app, features, clientCode }).setProtectedHeader({ alg: 'RS256', typ: 'JWT' })
      .setSubject(user).setIssuer(ISSUER).setIssuedAt(now).setExpirationTime(now + days * 86400).sign(privateKey);
    
    const db = getDB(); 
    db.push({ app, clientCode, user, notes, features, expiresAt, date: new Date().toISOString(), jwt }); 
    saveDB(db);
    $('user-id').value = ''; $('client-code').value = ''; $('notes').value = ''; $('features').value = ''; renderDB(); 
    alert('✅ Licencia generada y guardada');
  } catch (err) { alert('Error al firmar: ' + err.message); }
};

// --- FIRMA APK (KEYSTORE) ---
function loadJKSConfig() {
  const jks = JSON.parse(localStorage.getItem(JKS_STORAGE) || '{}');
  if (jks.alias) $('jks-alias').value = jks.alias;
  if (jks.storePass) $('jks-store-pass').value = jks.storePass;
  if (jks.keyPass) $('jks-key-pass').value = jks.keyPass;
  if (jks.base64) {
    jksBase64 = jks.base64;
    $('jks-status').textContent = "✅ Archivo .jks guardado en la bóveda.";
  }
}

$('jks-file').onchange = (e) => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    jksBase64 = event.target.result.split(',')[1];
    $('jks-status').textContent = "📄 Archivo .jks cargado. Presiona Guardar.";
  };
  reader.readAsDataURL(file);
};

$('save-jks-btn').onclick = () => {
  const alias = $('jks-alias').value.trim();
  const storePass = $('jks-store-pass').value;
  const keyPass = $('jks-key-pass').value;

  if (!alias || !storePass || !keyPass) {
    return alert("Por favor, llena el Alias y las Contraseñas.");
  }

  const data = { alias, storePass, keyPass, base64: jksBase64 };
  localStorage.setItem(JKS_STORAGE, JSON.stringify(data));
  $('jks-status').textContent = "✅ Credenciales de Firma guardadas correctamente.";
  alert("✅ Bóveda de Firma actualizada.");
};

// --- RESPALDO (LOCAL Y RED) ---
function loadNetworkConfig() {
  const config = JSON.parse(localStorage.getItem(NET_STORAGE) || '{}');
  if (config.ip) $('network-ip').value = config.ip;
  if (config.user) $('network-user').value = config.user;
  if (config.pass) $('network-pass').value = config.pass;
  if (config.protocol) $('net-protocol').value = config.protocol;
}

$('backup-local-btn').onclick = async () => {
  const btn = $('backup-local-btn');
  const paquete = { licencias: getDB(), apps: JSON.parse(localStorage.getItem(APPS_STORAGE) || '[]'), firma: JSON.parse(localStorage.getItem(JKS_STORAGE) || '{}'), fecha: new Date().toISOString() };
  const nombreArchivo = `backup_capsula_${new Date().toISOString().slice(0,10)}.json`;
  const contenido = JSON.stringify(paquete, null, 2);

  btn.textContent = "⏳ Guardando..."; btn.disabled = true;
  try {
    const result = await guardarRespaldoLocal(nombreArchivo, contenido);
    if (result.ok) { alert(`✅ ${result.message}\n\nArchivo: ${nombreArchivo}`); } 
    else { alert(`❌ Error: ${result.message}`); }
  } catch (e) { alert(`❌ Error: ${e.message}`); } 
  finally { btn.textContent = "💾 Guardar en Celular + Compartir (Universal)"; btn.disabled = false; }
};

$('test-connection-btn').onclick = async () => {
  const tipo = $('net-protocol').value;
  const ip = $('network-ip').value;
  const user = $('network-user').value;
  const pass = $('network-pass').value;
  const btn = $('test-connection-btn');
  if (!ip) return alert("Ingresa la IP o URL.");
  btn.textContent = "⏳ Probando..."; btn.disabled = true;
  try {
    const ok = await probarConexionGenerica(tipo, ip, user, pass);
    if (ok) {
      alert("✅ Servidor responde correctamente.");
      localStorage.setItem(NET_STORAGE, JSON.stringify({ ip, user, pass, protocol: tipo }));
    } else { alert("❌ No se pudo conectar. Revisa IP y credenciales."); }
  } catch (e) { alert("❌ Error: " + e.message); } 
  finally { btn.textContent = "🔌 Probar"; btn.disabled = false; }
};

$('backup-to-network-btn').onclick = async () => {
  const tipo = $('net-protocol').value;
  const ip = $('network-ip').value;
  const user = $('network-user').value;
  const pass = $('network-pass').value;
  const btn = $('backup-to-network-btn');
  if (!ip) return alert("Configura la IP primero.");

  const paquete = { licencias: getDB(), apps: JSON.parse(localStorage.getItem(APPS_STORAGE) || '[]'), firma: JSON.parse(localStorage.getItem(JKS_STORAGE) || '{}'), fecha: new Date().toISOString() };
  const nombreArchivo = `backup_capsula_${new Date().toISOString().slice(0,10)}.json`;
  const contenido = JSON.stringify(paquete, null, 2);

  btn.textContent = "⏳ Enviando..."; btn.disabled = true;
  try {
    let msg = "";
    if (tipo === 'ftp') msg = await subirFTP(ip, user, pass, nombreArchivo, contenido);
    else if (tipo === 'webdav') msg = await subirWebDAV(ip, user, pass, nombreArchivo, contenido);
    else if (tipo === 'http') msg = await subirHTTP(ip, user, pass, nombreArchivo, contenido);
    alert(`✅ ${msg}\nArchivo: ${nombreArchivo}`);
  } catch (e) { alert(`❌ Error al enviar: ${e.message}`); } 
  finally { btn.textContent = "🚀 Enviar"; btn.disabled = false; }
};

$('export-btn').onclick = () => {
  const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify({licencias: getDB(), apps: JSON.parse(localStorage.getItem(APPS_STORAGE) || '[]'), firma: JSON.parse(localStorage.getItem(JKS_STORAGE) || '{}')}));
  const a = document.createElement('a'); a.href = dataStr; a.download = `keygen_backup_local_${new Date().toISOString().slice(0,10)}.json`; a.click();
};

$('import-input').onchange = (e) => {
  const file = e.target.files[0]; if (!file) return;
  const reader = new FileReader();
  reader.onload = (event) => {
    try {
      const imported = JSON.parse(event.target.result);
      if (imported.licencias && Array.isArray(imported.licencias)) {
        if (confirm(`Se importarán ${imported.licencias.length} licencias. ¿Sobrescribir?`)) {
          saveDB(imported.licencias); 
          if(imported.apps) localStorage.setItem(APPS_STORAGE, JSON.stringify(imported.apps));
          if(imported.firma) localStorage.setItem(JKS_STORAGE, JSON.stringify(imported.firma));
          renderDB(); renderAppsList(); loadJKSConfig(); alert('✅ Importado');
        }
      } else { alert('Formato inválido'); }
    } catch { alert('Error al leer JSON'); }
  };
  reader.readAsText(file);
};

async function initKey() {
  const saved = localStorage.getItem(KEY_STORAGE);
  if (saved && await loadKey(saved)) showApp();
  else { $('key-section').style.display = 'block'; $('bottom-nav').style.display = 'flex'; }
}

checkPin();

// --- ESCÁNER DE QR (Para el Código del Cliente) ---
$('scan-qr-btn').onclick = async () => {
  try {
    const { BarcodeScanner } = window.Capacitor.Plugins;
    
    // Verificar permisos de cámara
    const status = await BarcodeScanner.checkPermissions();
    if (status.camera !== 'granted') {
      await BarcodeScanner.requestPermissions();
    }

    // Iniciar escaneo
    const result = await BarcodeScanner.scan();
    
    if (result && result.barcodes && result.barcodes.length > 0) {
      const code = result.barcodes[0].rawValue;
      $('client-code').value = code;
      alert('✅ QR escaneado:\n' + code);
    }
  } catch (error) {
    console.error("Error al escanear:", error);
    alert("❌ No se pudo escanear el QR. Asegúrate de dar permisos de cámara.\n" + error.message);
  }
};
