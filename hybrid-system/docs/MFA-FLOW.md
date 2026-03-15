# Flujo MFA - Access Matrix

## 🎯 Resumen del Flujo Completo

El usuario activa MFA por sí mismo desde su perfil. Una vez activado, el sistema solo pedirá el código MFA en dispositivos nuevos/no confiables.

---

## 📱 1. Activación de MFA (Por el Usuario)

### Ubicación
- **Ruta**: `/account/security/mfa-config`
- **Menú**: Mi Cuenta → Configuración MFA
- **Acceso**: Solo el usuario autenticado para su propia cuenta

### Proceso de Activación

```
Usuario ingresa a /account/security/mfa-config
↓
1. Ve estado actual: "MFA Desactivado"
↓
2. Click en "Configurar MFA"
↓
3. Se abre SetupMFADialog:
   ├─ Paso 1: Instrucciones
   │   - Descargar Google/Microsoft Authenticator
   │   - Escanear QR o ingresar código manual
   │   - Ingresar código de 6 dígitos
   │
   ├─ Paso 2: Generación y Verificación
   │   a) enableMFA(userId) → Genera:
   │      - TOTP secret
   │      - QR code (data URL)
   │      - Guarda en Firestore: mfaSecret, mfaEnabled=false
   │
   │   b) Muestra QR code + código manual
   │
   │   c) Usuario escanea QR con app autenticadora
   │
   │   d) Usuario ingresa código de 6 dígitos
   │
   │   e) verifyAndEnableMFA(userId, code) → Verifica:
   │      - Si código es correcto → mfaEnabled=true
   │      - Si código incorrecto → Error, reintentar
   │
   └─ Paso 3: Confirmación
       - "MFA activado correctamente"
       - Estado cambia a "Activado"
```

### Base de Datos (Después de Activar)
```javascript
users/{userId}
  mfaSecret: "JBSWY3DPEHPK3PXP"  // TOTP secret
  mfaEnabled: true                // MFA está activo
  mfaSetupAt: "2024-12-07T10:30:00Z"
  mfaEnabledAt: "2024-12-07T10:31:00Z"
```

---

## 🔐 2. Login con MFA (Dispositivo Nuevo)

### Primera vez en un dispositivo

```
Usuario ingresa email + password
↓
1. checkLoginStatus(email)
   ├─ ✅ Cuenta activa
   └─ ✅ No bloqueada

↓
2. verifyAccessMatrixAccess(email)
   ├─ ✅ Usuario tiene acceso
   └─ ✅ Permisos correctos

↓
3. getDeviceFingerprint()
   └─ Genera: "abc123xyz789def456..."

↓
4. checkMFARequired(email, fingerprint)
   ├─ ✅ Usuario tiene mfaEnabled=true
   └─ ❌ Dispositivo NO está en trustedDevices
   └─ RESULTADO: mfaRequired=true

↓
5. NO hace signInWithEmailAndPassword todavía
   └─ Guarda: pendingUserId, pendingPassword

↓
6. Muestra VerifyMFADialog
   ├─ Usuario ingresa código de 6 dígitos
   ├─ Máximo 5 intentos
   └─ Si código incorrecto: contador++

↓
7. verifyMFACode(userId, code)
   ├─ ✅ Código correcto
   └─ Actualiza: lastMFAVerification

↓
8. signInWithEmailAndPassword(email, password)
   └─ Completa login en Firebase

↓
9. registerTrustedDevice(userId, fingerprint)
   └─ Guarda dispositivo en trustedDevices/{fingerprint}

↓
10. registerSuccessfulLogin(email)
    └─ Resetea: failedLoginAttempts=0

↓
✅ LOGIN EXITOSO
```

### Base de Datos (Después del Login)
```javascript
users/{userId}
  lastMFAVerification: "2024-12-07T11:00:00Z"
  failedLoginAttempts: 0
  
  trustedDevices/{fingerprint}
    deviceFingerprint: "abc123xyz789def456..."
    deviceName: "Dispositivo de confianza"
    browser: "Chrome"
    os: "Windows"
    deviceType: "desktop"
    addedAt: "2024-12-07T11:00:00Z"
    lastUsed: "2024-12-07T11:00:00Z"
```

---

## ✅ 3. Login sin MFA (Dispositivo Confiable)

### Segunda vez en el mismo dispositivo

```
Usuario ingresa email + password
↓
1-2. checkLoginStatus + verifyAccessMatrixAccess
     ✅ Todo OK

↓
3. getDeviceFingerprint()
   └─ Genera: "abc123xyz789def456..." (mismo de antes)

↓
4. checkMFARequired(email, fingerprint)
   ├─ ✅ Usuario tiene mfaEnabled=true
   └─ ✅ Dispositivo SÍ está en trustedDevices
   └─ RESULTADO: mfaRequired=false

↓
5. signInWithEmailAndPassword(email, password)
   └─ Login directo, SIN pedir código MFA

↓
6. Actualiza: trustedDevices/{fingerprint}.lastUsed

↓
✅ LOGIN DIRECTO EXITOSO
```

---

## 🚫 4. Login sin MFA (Usuario Sin MFA)

### Usuario que nunca activó MFA

```
Usuario ingresa email + password
↓
1-2. checkLoginStatus + verifyAccessMatrixAccess
     ✅ Todo OK

↓
3. getDeviceFingerprint()
   └─ Genera: "xyz789abc123..."

↓
4. checkMFARequired(email, fingerprint)
   ├─ ❌ Usuario tiene mfaEnabled=false
   └─ RESULTADO: mfaRequired=false

↓
5. signInWithEmailAndPassword(email, password)
   └─ Login directo

↓
✅ LOGIN DIRECTO EXITOSO (Sin MFA)
```

---

## 🔧 5. Desactivación de MFA

### Por el Usuario

```
Usuario va a /account/security/mfa-config
↓
1. Ve estado: "MFA Activado"
↓
2. Click en "Deshabilitar MFA"
↓
3. Muestra advertencia:
   "Tu cuenta será menos segura"
   "Todos los dispositivos confiables serán eliminados"
↓
4. Click en "Sí, Deshabilitar MFA"
↓
5. adminDisableMFA(userId, userId)
   ├─ mfaEnabled = false
   ├─ mfaSecret = null
   ├─ Elimina TODOS los trustedDevices
   └─ mfaDisabledAt = timestamp
↓
✅ MFA DESACTIVADO
```

### Por un Administrador

**Ubicación**: `/security/mfa` (Admin Only)

```
Admin busca usuario
↓
Ve lista con estado MFA
↓
Click en "Remover MFA" para un usuario
↓
Dialog de confirmación
↓
adminDisableMFA(targetUserId, adminUserId)
├─ Deshabilita MFA del usuario
├─ Elimina dispositivos confiables
└─ Registra quién lo hizo
↓
✅ MFA REMOVIDO POR ADMIN
```

---

## 🛡️ 6. Seguridad y Límites

### Intentos Fallidos de Código MFA
- **Máximo**: 5 intentos
- **Acción**: Auto-cierre del dialog después de 5 intentos
- **Reset**: Contador se resetea al cerrar el dialog

### Intentos Fallidos de Password
- **Máximo**: 5 intentos
- **Acción**: Cuenta bloqueada (`isLocked=true`)
- **Admin**: Debe desbloquear manualmente

### Device Fingerprinting
- **Librería**: `@fingerprintjs/fingerprintjs`
- **Persistencia**: ID único por dispositivo/navegador
- **Fallback**: Hash de userAgent + screen + timezone

### TOTP Settings
- **Algoritmo**: SHA1
- **Dígitos**: 6
- **Período**: 30 segundos
- **Ventana**: ±1 período (±30s tolerancia)

---

## 📊 7. Estructura de Datos Firestore

```javascript
users
└── {userId}
    ├── email: string
    ├── mfaSecret: string | null       // TOTP secret (TODO: encriptar)
    ├── mfaEnabled: boolean            // MFA activo o no
    ├── mfaSetupAt: string | null      // Cuándo se configuró
    ├── mfaEnabledAt: string | null    // Cuándo se activó
    ├── mfaDisabledAt: string | null   // Cuándo se desactivó
    ├── mfaDisabledBy: string | null   // UID de quien lo desactivó
    ├── lastMFAVerification: string | null  // Última verificación exitosa
    ├── failedLoginAttempts: number    // Contador de intentos fallidos
    ├── isLocked: boolean              // Cuenta bloqueada
    │
    └── trustedDevices (subcollection)
        └── {deviceFingerprint}
            ├── deviceFingerprint: string
            ├── deviceName: string
            ├── browser: string         // "Chrome", "Firefox", etc.
            ├── os: string              // "Windows", "macOS", etc.
            ├── deviceType: string      // "desktop", "mobile", "tablet"
            ├── addedAt: string         // ISO timestamp
            ├── lastUsed: string        // ISO timestamp
            └── ipAddress: string       // IP cuando se registró
```

---

## 🎬 8. Rutas y Componentes

### Rutas Públicas
- `/signin` → Login con MFA check

### Rutas de Usuario
- `/account/security/mfa-config` → Activar/Desactivar MFA propio

### Rutas de Admin
- `/security/mfa` → Gestión de MFA de usuarios
- `/security/trusted-devices` → Gestión de dispositivos

### Componentes
- `SetupMFADialog` → QR code + enrollment
- `VerifyMFADialog` → Verificación durante login
- `PageNavbar` → Navegación de cuenta

### Server Actions
- `app/actions/mfa-actions.ts` → TOTP management
- `app/actions/trusted-devices-actions.ts` → Device management
- `app/actions/auth-actions.ts` → Login flow

---

## ✅ Estado Actual

- ✅ Usuario puede activar MFA desde su perfil
- ✅ QR code generation + manual secret
- ✅ Device fingerprinting functional
- ✅ Trusted devices automatic registration
- ✅ MFA skip en dispositivos confiables
- ✅ Admin puede remover MFA
- ✅ Admin puede revocar dispositivos
- ✅ Manejo de intentos fallidos
- ✅ Conectado a Firebase Admin

## 🔜 TODOs

- [ ] Encriptar `mfaSecret` en Firestore
- [ ] Capturar IP real en trusted devices
- [ ] Mejorar metadata de dispositivos (browser version, etc.)
- [ ] Email notification al activar/desactivar MFA
- [ ] Email notification al agregar dispositivo nuevo
- [ ] Logs de auditoría para cambios MFA
