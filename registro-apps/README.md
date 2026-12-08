# Registro Central de Aplicaciones

Este archivo es la única fuente de la verdad para los nombres de las apps (`APP_NAME`).
Cada vez que se cree o modifique una app, se debe actualizar `registro.json`.

## ¿Cómo añadir una nueva app?
1. Abre `registro.json`.
2. Añade un nuevo bloque dentro de "apps", separado por una coma:
   "nombre-carpeta": {
     "APP_NAME": "NombreParaLaLicencia",
     "ruta_local": "~/ruta-de-la-app",
     "version": "1.0.0",
     "ultima_actualizacion": "YYYY-MM-DD",
     "notas": "Descripción breve"
   }

## ¿Cómo hacer respaldo de versiones?
Para respaldar el código de una app en específico:
`zip -r ~/storage/downloads/Bakcup/NombreApp_v1.0.0.zip ~/ruta-de-la-app`
