# Estructura de Datos de Firestore para Módulo de Seguridad

## Resumen

Este documento detalla la estructura completa de datos requerida en Firestore para que todos los submódulos del sistema de seguridad funcionen correctamente con datos reales.

## Colecciones Requeridas

### 1. `userActivity` - Actividad de Usuarios

**Propósito:** Registra todas las acciones realizadas por usuarios en el sistema.

**Campos:**
```typescript
{
  userId: string;           // ID del usuario
  userName: string;         // Nombre completo del usuario
  userEmail: string;        // Email del usuario
  action: string;           // Tipo de acción (ej: "Login", "Crear Usuario", "Modificar Rol")
  description: string;      // Descripción detallada de la acción
  ipAddress: string;        // Dirección IP desde donde se realizó la acción
  userAgent: string;        // Información del navegador/dispositivo
  timestamp: Timestamp;     // Fecha y hora de la acción
  metadata?: object;        // Datos adicionales (opcional)
}
```

**Índices necesarios:**
- `timestamp` (DESC)
- `userId` + `timestamp` (DESC)

---

### 2. `accessLogs` - Control de Accesos

**Propósito:** Registra cambios en permisos, roles y accesos a sistemas.

**Campos:**
```typescript
{
  userId: string;           // ID del usuario afectado
  userName: string;         // Nombre del usuario
  userEmail: string;        // Email del usuario
  systemId: string;         // ID del sistema al que se otorga/revoca acceso
  systemName: string;       // Nombre del sistema
  resourceId?: string;      // ID del recurso específico (opcional)
  resourceName?: string;    // Nombre del recurso (opcional)
  action: 'grant' | 'revoke' | 'modify' | 'access' | 'denied';  // Tipo de acción
  status: 'success' | 'failed' | 'pending';  // Estado de la operación
  reason?: string;          // Razón del cambio (opcional)
  grantedBy?: string;       // ID de quien otorgó el acceso (opcional)
  grantedByName?: string;   // Nombre de quien otorgó (opcional)
  timestamp: Timestamp;     // Fecha y hora
  expiresAt?: Timestamp;    // Fecha de expiración del acceso (opcional)
  metadata?: object;        // Datos adicionales
}
```

**Índices necesarios:**
- `timestamp` (DESC)
- `systemId` + `timestamp` (DESC)
- `userId` + `timestamp` (DESC)

---

### 3. `loginAttempts` - Intentos de Inicio de Sesión

**Propósito:** Registra todos los intentos de autenticación (exitosos, fallidos, bloqueados).

**Campos:**
```typescript
{
  email: string;            // Email utilizado para el login
  userId?: string;          // ID del usuario (si el login fue exitoso)
  status: 'success' | 'failed' | 'blocked';  // Estado del intento
  reason?: string;          // Razón del fallo/bloqueo (opcional)
  ipAddress: string;        // IP desde donde se intentó el login
  userAgent: string;        // Información del navegador
  location?: {              // Ubicación geográfica (opcional)
    country?: string;
    city?: string;
    coordinates?: { lat: number; lng: number; };
  };
  timestamp: Timestamp;     // Fecha y hora del intento
  mfaUsed?: boolean;        // Si se usó autenticación de 2 factores (opcional)
  deviceTrusted?: boolean;  // Si el dispositivo es confiable (opcional)
}
```

**Índices necesarios:**
- `timestamp` (DESC)
- `status` + `timestamp` (DESC) - **IMPORTANTE: Crear en Firebase Console**
- `email` + `timestamp` (DESC)

---

### 4. `passwordResets` - Cambios de Contraseña

**Propósito:** Registra solicitudes y completaciones de cambios de contraseña.

**Campos:**
```typescript
{
  userId: string;           // ID del usuario
  userEmail: string;        // Email del usuario
  userName?: string;        // Nombre del usuario (opcional)
  type: 'reset' | 'change' | 'force-reset';  // Tipo de cambio
  initiatedBy?: string;     // Quién inició ('user', 'admin', 'system')
  initiatedByName?: string; // Nombre de quien inició (opcional)
  ipAddress: string;        // IP desde donde se solicitó
  userAgent: string;        // Información del navegador
  status: 'initiated' | 'completed' | 'failed' | 'expired';  // Estado
  timestamp: Timestamp;     // Fecha de inicio
  completedAt?: Timestamp;  // Fecha de completación (opcional)
}
```

**Índices necesarios:**
- `timestamp` (DESC)
- `userId` + `timestamp` (DESC)
- `status` + `timestamp` (DESC)

---

### 5. `userDevices` - Dispositivos y Navegadores

**Propósito:** Registra dispositivos desde los cuales los usuarios acceden al sistema.

**Campos:**
```typescript
{
  userId: string;           // ID del usuario
  userName: string;         // Nombre del usuario
  userEmail: string;        // Email del usuario
  deviceId: string;         // ID único del dispositivo
  deviceName: string;       // Nombre del dispositivo
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown';  // Tipo
  browser: string;          // Nombre del navegador
  browserVersion?: string;  // Versión del navegador (opcional)
  os: string;               // Sistema operativo
  osVersion?: string;       // Versión del SO (opcional)
  isTrusted: boolean;       // Si el dispositivo es confiable
  firstSeen: Timestamp;     // Primera vez que se vio este dispositivo
  lastSeen: Timestamp;      // Última vez activo
  lastIpAddress: string;    // Última IP usada
  loginCount: number;       // Número de veces usado para login
  location?: {              // Ubicación (opcional)
    country?: string;
    city?: string;
  };
}
```

**Índices necesarios:**
- `lastSeen` (DESC)
- `userId` + `lastSeen` (DESC)

---

### 6. `securityAnomalies` - Detección de Anomalías

**Propósito:** Registra anomalías de seguridad detectadas por el sistema.

**Campos:**
```typescript
{
  userId?: string;          // ID del usuario involucrado (opcional)
  userName?: string;        // Nombre del usuario (opcional)
  userEmail?: string;       // Email del usuario (opcional)
  type: 'unusual-location' | 'unusual-time' | 'multiple-failed-logins' | 
        'suspicious-activity' | 'privilege-escalation' | 'brute-force' | 
        'data-exfiltration';  // Tipo de anomalía
  severity: 'low' | 'medium' | 'high' | 'critical';  // Severidad
  description: string;      // Descripción de la anomalía
  detectedAt: Timestamp;    // Fecha de detección
  status: 'open' | 'investigating' | 'resolved' | 'false-positive';  // Estado
  ipAddress?: string;       // IP relacionada (opcional)
  location?: {              // Ubicación (opcional)
    country?: string;
    city?: string;
  };
  metadata?: object;        // Datos adicionales
  resolvedAt?: Timestamp;   // Fecha de resolución (opcional)
  resolvedBy?: string;      // Quién resolvió (opcional)
  notes?: string;           // Notas adicionales (opcional)
}
```

**Índices necesarios:**
- `detectedAt` (DESC)
- `status` + `detectedAt` (DESC)
- `status` + `severity` (DESC) - **IMPORTANTE: Crear en Firebase Console**
- `severity` + `detectedAt` (DESC)

---

### 7. `securityAlerts` - Alertas de Seguridad

**Propósito:** Alertas generadas automáticamente o manualmente sobre eventos de seguridad.

**Campos:**
```typescript
{
  title: string;            // Título de la alerta
  description: string;      // Descripción detallada
  type: 'warning' | 'error' | 'info' | 'critical';  // Tipo de alerta
  severity: 'low' | 'medium' | 'high' | 'critical';  // Severidad
  source: string;           // Origen ('system', 'firewall', 'ids', 'manual')
  category: 'authentication' | 'authorization' | 'data-access' | 
            'configuration' | 'network' | 'other';  // Categoría
  createdAt: Timestamp;     // Fecha de creación
  status: 'active' | 'acknowledged' | 'resolved' | 'dismissed';  // Estado
  affectedUsers?: string[]; // IDs de usuarios afectados (opcional)
  affectedSystems?: string[];  // IDs de sistemas afectados (opcional)
  acknowledgedBy?: string;  // Quién reconoció la alerta (opcional)
  acknowledgedAt?: Timestamp;  // Cuándo se reconoció (opcional)
  resolvedBy?: string;      // Quién resolvió (opcional)
  resolvedAt?: Timestamp;   // Cuándo se resolvió (opcional)
  metadata?: object;        // Datos adicionales
}
```

**Índices necesarios:**
- `createdAt` (DESC)
- `status` + `createdAt` (DESC)
- `status` + `severity` (DESC) - **IMPORTANTE: Crear en Firebase Console**
- `severity` + `createdAt` (DESC)

---

### 8. `ipLogs` - Registro de Direcciones IP

**Propósito:** Registra actividad por dirección IP para detectar patrones sospechosos.

**Campos:**
```typescript
{
  ipAddress: string;        // Dirección IP
  userId?: string;          // ID del usuario (opcional)
  userName?: string;        // Nombre del usuario (opcional)
  userEmail?: string;       // Email del usuario (opcional)
  action: string;           // Acción realizada
  endpoint?: string;        // Endpoint de API accedido (opcional)
  method?: string;          // Método HTTP (opcional)
  statusCode?: number;      // Código de respuesta HTTP (opcional)
  userAgent: string;        // Información del navegador
  location?: {              // Ubicación geográfica (opcional)
    country?: string;
    city?: string;
    coordinates?: { lat: number; lng: number; };
  };
  isBlacklisted: boolean;   // Si la IP está en lista negra
  isSuspicious: boolean;    // Si la IP es sospechosa
  timestamp: Timestamp;     // Fecha y hora
  requestCount?: number;    // Número de peticiones (opcional)
}
```

**Índices necesarios:**
- `timestamp` (DESC)
- `ipAddress` + `timestamp` (DESC)
- `isSuspicious` + `timestamp` (DESC)

---

### 9. `integrityChecks` - Verificación de Integridad

**Propósito:** Registra verificaciones de integridad de datos, configuraciones y permisos.

**Campos:**
```typescript
{
  targetType: 'user' | 'role' | 'system' | 'access' | 'configuration';  // Tipo de objetivo
  targetId: string;         // ID del objetivo verificado
  targetName: string;       // Nombre del objetivo
  checkType: 'hash' | 'signature' | 'consistency' | 'permissions';  // Tipo de verificación
  status: 'valid' | 'invalid' | 'warning' | 'error';  // Estado
  expectedValue?: string;   // Valor esperado (opcional)
  actualValue?: string;     // Valor real encontrado (opcional)
  differences?: string[];   // Lista de diferencias (opcional)
  checkedAt: Timestamp;     // Fecha de verificación
  checkedBy: string;        // Quién verificó ('system' o userId)
  lastModifiedAt?: Timestamp;  // Última modificación del objetivo (opcional)
  lastModifiedBy?: string;  // Quién modificó (opcional)
  metadata?: object;        // Datos adicionales
}
```

**Índices necesarios:**
- `checkedAt` (DESC)
- `status` + `checkedAt` (DESC)
- `targetType` + `checkedAt` (DESC)

---

### 10. `securityLogs` - Registro de Seguridad Consolidado

**Propósito:** Registro general de eventos de seguridad de todos los subsistemas.

**Campos:**
```typescript
{
  level: 'debug' | 'info' | 'warning' | 'error' | 'critical';  // Nivel
  category: 'authentication' | 'authorization' | 'audit' | 
            'system' | 'network' | 'data' | 'other';  // Categoría
  message: string;          // Mensaje del log
  details?: string;         // Detalles adicionales (opcional)
  userId?: string;          // ID del usuario involucrado (opcional)
  userName?: string;        // Nombre del usuario (opcional)
  ipAddress?: string;       // IP relacionada (opcional)
  userAgent?: string;       // Navegador/dispositivo (opcional)
  source: string;           // Fuente del log
  timestamp: Timestamp;     // Fecha y hora
  metadata?: object;        // Datos adicionales
}
```

**Índices necesarios:**
- `timestamp` (DESC)
- `level` + `timestamp` (DESC)
- `category` + `timestamp` (DESC)

---

## Índices Compuestos Críticos

**⚠️ IMPORTANTE:** Los siguientes índices compuestos DEBEN crearse manualmente en Firebase Console antes de usar el sistema:

1. **loginAttempts**
   - Campo 1: `status` (Ascending)
   - Campo 2: `timestamp` (Ascending)

2. **securityAnomalies**
   - Campo 1: `status` (Ascending)
   - Campo 2: `severity` (Ascending)

3. **securityAlerts**
   - Campo 1: `status` (Ascending)
   - Campo 2: `severity` (Ascending)

**Cómo crear:**
1. Ir a Firebase Console: https://console.firebase.google.com/project/access-matrix-v2/firestore/indexes
2. Hacer clic en "Create Index"
3. Seleccionar la colección
4. Agregar los campos en el orden especificado
5. Establecer modo "Ascending" para ambos
6. Guardar

---

## Script de Inicialización

Ejecutar el script `scripts/init-firestore-security.js` para crear datos de ejemplo en todas las colecciones:

```bash
node scripts/init-firestore-security.js
```

Este script poblará Firestore con datos de muestra realistas para cada módulo de seguridad.

---

## Consideraciones de Seguridad

### Firestore Rules

Las reglas de Firestore deben permitir:
- **Lectura**: Solo usuarios autenticados con rol `admin` o `security-analyst`
- **Escritura**: Solo servicios backend (no desde cliente)
- **Auditoría**: Todos los cambios deben ser registrados

### Retención de Datos

- **userActivity, loginAttempts, accessLogs**: 90 días
- **securityAnomalies, securityAlerts**: Hasta resolución + 1 año
- **passwordResets**: 30 días después de completado
- **userDevices**: Hasta que el usuario lo elimine o 1 año de inactividad
- **ipLogs**: 60 días
- **integrityChecks**: 180 días
- **securityLogs**: 90 días (críticos: 1 año)

### Automatización

El sistema puede generar automáticamente registros en estas colecciones cuando:
- Un usuario inicia sesión → `loginAttempts`, `userActivity`, `ipLogs`
- Se cambia una contraseña → `passwordResets`, `userActivity`
- Se detecta actividad sospechosa → `securityAnomalies`, `securityAlerts`
- Se realiza una verificación → `integrityChecks`

---

## Resumen de Integración

**Estado actual:**
- ✅ Server Actions creadas con cache (security-actions.ts)
- ✅ 11 páginas server-side configuradas
- ✅ 11 componentes client creados
- ⏳ Colecciones Firestore vacías (sin datos)
- ⏳ Índices compuestos pendientes de crear

**Próximos pasos:**
1. Crear índices compuestos en Firebase Console
2. Ejecutar script de inicialización para poblar datos de ejemplo
3. Integrar generación automática de logs en el sistema de autenticación
4. Configurar retención de datos y limpieza automática
