#!/bin/bash

APK_DIR="$HOME/storage/downloads/apks"
REGISTRO_DIR="$HOME/capsula/registro-apps"
DEST_DIR="$REGISTRO_DIR/apks"

echo "==========================================="
echo "   GESTOR AUTOMÁTICO DE APKs Y LICENCIAS"
echo "==========================================="

mkdir -p "$APK_DIR" "$DEST_DIR"

# Inicializar registro si no existe
if [ ! -f "$REGISTRO_DIR/registro.json" ]; then
    echo '{"apps": {}}' > "$REGISTRO_DIR/registro.json"
fi

# Buscar todos los APKs
APKS=$(ls -1 "$APK_DIR"/*.apk 2>/dev/null)
if [ -z "$APKS" ]; then
    echo "❌ No hay APKs en $APK_DIR"
    echo "Copia tus APKs ahí primero."
    exit 1
fi

TOTAL=$(echo "$APKS" | wc -l)
echo "🔍 Se encontraron $TOTAL APK(s). Procesando todos..."
echo "-------------------------------------------"

PROCESADOS=0
ERRORES=0

for APK_PATH in $APKS; do
    APK_NAME=$(basename "$APK_PATH")
    echo "📦 Procesando: $APK_NAME"

    PKG_NAME=$(aapt dump badging "$APK_PATH" 2>/dev/null | grep "^package:" | sed -E "s/.*name='([^']+)'.*/\1/")
    PKG_VER=$(aapt dump badging "$APK_PATH" 2>/dev/null | grep "^package:" | sed -E "s/.*versionName='([^']+)'.*/\1/")

    if [ -z "$PKG_NAME" ]; then
        echo "   ❌ No se pudo leer el paquete. Saltando."
        ERRORES=$((ERRORES+1))
        continue
    fi

    echo "   ✅ Paquete: $PKG_NAME | Versión: $PKG_VER"

    # Copiar APK
    cp "$APK_PATH" "$DEST_DIR/"
    echo "   📁 Copia guardada en apks/"

    # Generar aviso
    AVISO_FILE="$REGISTRO_DIR/aviso-${PKG_NAME}.md"
    cat << AVISO_EOF > "$AVISO_FILE"
# AVISO PARA LA IA (App: $PKG_NAME)

Hola. Antes de empezar, por favor lee el registro central en:
\`~/capsula/registro-apps/registro.json\`

## Datos de esta App (Leídos desde el APK)
- **Nombre Interno del Paquete:** \`$PKG_NAME\`
- **Versión Actual:** $PKG_VER
- **Respaldo APK:** \`~/capsula/registro-apps/apks/$APK_NAME\`

## Contexto
Acabo de copiar la carpeta \`www/license\` dentro de este proyecto. Contiene:
- \`license-manager.js\` (trial de 7 días y bloqueo)
- \`validator.js\` y \`public.pem\` (validación JWT)
- \`vendor/jose.js\` (dependencia)

## Tareas
1. Dime en qué archivo principal (\`app.js\`, \`index.js\`, etc.) inicializamos la validación.
2. En \`www/license/license-manager.js\`, asegúrate de que \`APP_NAME\` sea exactamente \`"$PKG_NAME"\`.
3. Crea una pantalla de bloqueo (HTML/CSS) para cuando el trial expire o la licencia falle. Debe incluir un input para pegar el JWT y un botón "Activar".
4. Dame el código para llamar a \`checkLicenseStatus()\` al arrancar y manejar los estados \`TRIAL\`, \`EXPIRED\` y \`LICENSED\`.

Trabaja paso a paso y no escribas todo el código de golpe. Pregúntame antes de asumir algo.
AVISO_EOF

    # Actualizar registro
    jq --arg app "$PKG_NAME" --arg ver "$PKG_VER" --arg aviso "aviso-${PKG_NAME}.md" --arg fecha "$(date +%Y-%m-%d)" --arg apk_file "$APK_NAME" \
       '.apps[$app] = {"APP_NAME": $app, "version": $ver, "ultima_actualizacion": $fecha, "apk_respaldo": $apk_file, "aviso": $aviso}' \
       "$REGISTRO_DIR/registro.json" > "$REGISTRO_DIR/registro.tmp" && mv "$REGISTRO_DIR/registro.tmp" "$REGISTRO_DIR/registro.json"

    echo "   📝 Registro y aviso actualizados."
    PROCESADOS=$((PROCESADOS+1))
    echo "-------------------------------------------"
done

echo "==========================================="
echo "✅ Proceso terminado."
echo "   Procesados: $PROCESADOS"
echo "   Errores:    $ERRORES"
echo "==========================================="
echo "Avisos generados en: $REGISTRO_DIR/"
echo "Respaldos APK en:    $DEST_DIR/"
echo "==========================================="
