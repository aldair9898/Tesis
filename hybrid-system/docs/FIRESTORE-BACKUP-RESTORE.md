# Backup y Restauración de Firestore

Este documento explica cómo hacer backup completo de tu base de datos Firestore y restaurarla en un nuevo proyecto.

## 📋 Requisitos Previos

- Node.js instalado
- Credenciales de Firebase Admin en `.env.local`
- Paquete `tsx` instalado (ya incluido en devDependencies)

## 🔐 Configuración

Las credenciales se toman del archivo `.env.local`:

```env
FIREBASE_PROJECT_ID="access-matrix-v2"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@access-matrix-v2.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

## 📦 PASO 1: Hacer Backup

### Ejecutar backup:

```bash
npm run backup:firestore
```

### Esto hará:

1. ✅ Se conectará a tu Firebase actual (`access-matrix-v2`)
2. ✅ Exportará TODAS las colecciones:
   - `accessProfiles`
   - `accesses`
   - `auditLogs`
   - `categories`
   - `jobRoles`
   - `permissions`
   - `resources`
   - `roles`
   - `systems`
   - `temporaryAccesses`
   - `users`

3. ✅ Creará carpeta: `backups/firestore-[timestamp]/`
4. ✅ Generará archivos JSON:
   - `backup-completo.json` (archivo consolidado)
   - `accessProfiles.json`
   - `accesses.json`
   - `auditLogs.json`
   - etc... (uno por colección)

### Ejemplo de salida:

```
🚀 Iniciando backup de Firestore...
📅 Fecha: 9/12/2025, 10:30:45
🔥 Proyecto: access-matrix-v2

📦 Exportando colección: systems
✅ systems: 3 documentos
💾 Guardado en: backups/firestore-1733750445123/systems.json

📦 Exportando colección: accesses
✅ accesses: 45 documentos
💾 Guardado en: backups/firestore-1733750445123/accesses.json

...

✅ BACKUP COMPLETADO
📊 Total de colecciones: 11
📊 Total de documentos: 234
📁 Ubicación: backups/firestore-1733750445123
```

## 🔄 PASO 2: Crear Nueva Base de Datos Firebase

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Crea un nuevo proyecto (ej: `access-matrix-v3`)
3. Activa Firestore Database
4. Ve a **Project Settings → Service Accounts**
5. Click **Generate New Private Key**
6. Descarga el archivo JSON con las credenciales

## ⚙️ PASO 3: Configurar Credenciales de la Nueva BD

Actualiza tu `.env.local` con las credenciales del **NUEVO** proyecto:

```env
FIREBASE_PROJECT_ID="access-matrix-v3"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk-xxxxx@access-matrix-v3.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

**IMPORTANTE:** También actualiza las variables `NEXT_PUBLIC_*` para el cliente:

```env
NEXT_PUBLIC_FIREBASE_PROJECT_ID="access-matrix-v3"
NEXT_PUBLIC_FIREBASE_API_KEY="..."
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN="access-matrix-v3.firebaseapp.com"
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET="access-matrix-v3.firebasestorage.app"
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID="..."
NEXT_PUBLIC_FIREBASE_APP_ID="..."
```

## 📥 PASO 4: Restaurar Backup

### Ejecutar restauración:

```bash
npm run restore:firestore
```

### El script hará:

1. ✅ Mostrará backups disponibles
2. ✅ Usará el backup más reciente automáticamente
3. ✅ Mostrará información del backup:
   ```
   📊 Información del backup:
      - Proyecto origen: access-matrix-v2
      - Fecha backup: 9/12/2025, 10:30:45
      - Colecciones: 11
      - Documentos totales: 234
   ```
4. ⚠️ Pedirá confirmación (escribe **"SI"** para continuar)
5. ✅ Restaurará todas las colecciones en lotes de 500 docs
6. ✅ Mostrará progreso en tiempo real

### Ejemplo de salida:

```
🔄 RESTAURAR BACKUP DE FIRESTORE
🔥 Proyecto destino: access-matrix-v3

📁 Backups disponibles:
   1. firestore-1733750445123

⚠️  ADVERTENCIA: Esto sobrescribirá datos existentes en la base de datos destino.

¿Continuar con la restauración? (escriba "SI" para confirmar): SI

🚀 Iniciando restauración...

📥 Restaurando: systems (3 documentos)
✅ systems: 3 documentos restaurados

📥 Restaurando: accesses (45 documentos)
✅ accesses: 45 documentos restaurados

...

✅ RESTAURACIÓN COMPLETADA
📊 Total de colecciones restauradas: 11
📊 Total de documentos restaurados: 234
```

## 🔍 Verificación

Después de la restauración:

1. Ve a [Firebase Console](https://console.firebase.google.com/)
2. Selecciona tu nuevo proyecto `access-matrix-v3`
3. Ve a **Firestore Database**
4. Verifica que todas las colecciones y documentos estén presentes

## ⚠️ Notas Importantes

- **Los backups se guardan localmente** en `backups/firestore-[timestamp]/`
- **Cada backup incluye timestamp** para identificarlo fácilmente
- **La restauración sobrescribe** datos existentes con el mismo ID
- **Límite de batch:** Firestore permite 500 operaciones por batch
- **Rate limiting:** El script hace pausas para evitar límites de Firebase

## 🆘 Solución de Problemas

### Error: "Quota exceeded"

Si el backup falla por cuota excedida:
1. Espera 24 horas para que se resetee
2. O actualiza a plan Blaze (pago por uso)
3. El script guarda lo que alcanzó a exportar

### Error: "Permission denied"

Verifica que las credenciales en `.env.local` sean correctas y tengan permisos de admin.

### Backup incompleto

Revisa los archivos JSON generados. Cada colección se guarda independientemente, así que puedes tener backups parciales.

## 📁 Estructura de Archivos de Backup

```
backups/
└── firestore-1733750445123/
    ├── backup-completo.json      # Archivo consolidado con todo
    ├── systems.json               # Colección systems
    ├── accesses.json              # Colección accesses
    ├── users.json                 # Colección users
    └── ...                        # Una por cada colección
```

## 🔄 Flujo Completo

```
1. npm run backup:firestore          → Exporta access-matrix-v2
2. Crear nuevo proyecto en Firebase  → access-matrix-v3
3. Actualizar .env.local             → Nuevas credenciales
4. npm run restore:firestore         → Importa a access-matrix-v3
5. Verificar en Firebase Console     → Todo migrado ✅
```

---

**Fecha de creación:** 9 de diciembre de 2025  
**Proyecto:** Hybrid System - Gestión de Accesos  
**Autor:** Sistema de Backup Automático
