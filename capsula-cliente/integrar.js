import { checkStatus, activate, getDeviceId } from './www/license/licencia.js';

export async function iniciarControlDeLicencia() {
  const status = await checkStatus();
  
  if (status.status === 'LICENSED') {
    console.log(`✅ Licencia válida para ${status.user} (vence: ${status.expires})`);
    return true;
  }
  
  if (status.status === 'TRIAL') {
    mostrarAvisoTrial(status.daysLeft);
    return true;
  }
  
  mostrarPantallaBloqueo(status.deviceId);
  return false;
}

function mostrarAvisoTrial(dias) {
  const aviso = document.createElement('div');
  aviso.style.cssText = 'position:fixed;top:0;left:0;width:100%;background:#f59e0b;color:black;padding:8px;text-align:center;font-family:sans-serif;font-size:0.85rem;z-index:9998;';
  aviso.textContent = `⏳ Periodo de prueba: ${dias} día(s) restantes`;
  document.body.appendChild(aviso);
}

function mostrarPantallaBloqueo(deviceId) {
  const html = `
    <div id="capsula-lock" style="position:fixed;top:0;left:0;width:100%;height:100%;background:#0f172a;color:white;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;font-family:sans-serif;box-sizing:border-box;">
      <h2>🔒 Aplicación Bloqueada</h2>
      <p>Tu periodo de prueba terminó.</p>
      <p style="font-size:0.9rem;color:#94a3b8;margin-bottom:15px;">Envía este código a tu proveedor:</p>
      
      <div style="background:white;padding:15px;border-radius:10px;margin-bottom:15px;" id="capsula-qr-container"></div>
      <p style="font-size:0.8rem;color:#94a3b8;">ID: <span style="color:#38bdf8;font-weight:bold;">${deviceId}</span></p>
      
      <p style="margin-top:20px;">Una vez que tengas tu licencia:</p>
      <input id="capsula-license-input" type="text" placeholder="Pega tu licencia aquí" style="width:90%;max-width:400px;padding:12px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:white;margin-bottom:10px;">
      <button id="capsula-activate-btn" style="width:90%;max-width:400px;padding:12px;border-radius:8px;background:#38bdf8;color:black;font-weight:bold;border:none;cursor:pointer;">Activar Licencia</button>
      <p id="capsula-error" style="color:#ef4444;margin-top:10px;font-weight:bold;"></p>
    </div>
  `;
  document.body.insertAdjacentHTML('beforeend', html);
  
  if (window.qrcode) {
    const qr = window.qrcode(0, 'M');
    qr.addData(deviceId);
    qr.make();
    document.getElementById('capsula-qr-container').innerHTML = qr.createImgTag(4);
  }
  
  document.getElementById('capsula-activate-btn').onclick = async () => {
    const jwt = document.getElementById('capsula-license-input').value;
    const btn = document.getElementById('capsula-activate-btn');
    const err = document.getElementById('capsula-error');
    
    btn.disabled = true;
    btn.textContent = "Verificando...";
    
    const result = await activate(jwt);
    if (result.ok) {
      window.location.reload();
    } else {
      err.textContent = "❌ " + result.msg;
      btn.disabled = false;
      btn.textContent = "Activar Licencia";
    }
  };
}
