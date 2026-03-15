# AWS System - Guía de Integración

## 🔗 Integración con Sistema Principal (hybrid-system)

Este documento describe cómo integrar el sistema AWS con el sistema de gestión principal.

## 1. Sincronización Individual de Usuarios

### Endpoint
```
POST /api/sync-accesses
```

### Autenticación
```
Authorization: Bearer {YOUR_SECRET_TOKEN}
```

### Payload
```json
{
  "userId": "user123",
  "email": "usuario@empresa.com",
  "firstName": "Juan",
  "lastName": "Pérez",
  "roleId": "role_dev_ti",
  "systemPassword": "temporal_password_123",
  "isActive": true,
  "isLocked": false,
  "requiresPasswordChange": false
}
```

### Respuesta Exitosa
```json
{
  "success": true,
  "message": "Usuario usuario@empresa.com sincronizado exitosamente",
  "userId": "user123"
}
```

### Ejemplo con Fetch
```typescript
async function syncUserToAWS(user: any) {
  const response = await fetch('https://aws-system.yourcompany.com/api/sync-accesses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.AWS_SYSTEM_TOKEN}`,
    },
    body: JSON.stringify({
      userId: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roleId: user.roleId,
      systemPassword: generateTemporaryPassword(),
      isActive: true,
      isLocked: false,
      requiresPasswordChange: true,
    }),
  });

  return await response.json();
}
```

## 2. Sincronización Masiva de Usuarios

### Endpoint
```
POST /api/sync-accesses
```

### Payload
```json
{
  "accesses": [
    {
      "userId": "user1",
      "email": "user1@empresa.com",
      "firstName": "Juan",
      "lastName": "Pérez",
      "roleId": "role_dev_ti",
      "systemPassword": "temp_pwd_1",
      "isActive": true
    },
    {
      "userId": "user2",
      "email": "user2@empresa.com",
      "firstName": "María",
      "lastName": "García",
      "roleId": "role_infra",
      "systemPassword": "temp_pwd_2",
      "isActive": true
    }
  ],
  "synchronizedAt": "2024-01-23T14:30:00Z",
  "synchronizedBy": "admin@empresa.com"
}
```

### Respuesta
```json
{
  "success": true,
  "message": "Sincronización completada: 2/2 usuarios",
  "results": {
    "total": 2,
    "successful": 2,
    "failed": 0,
    "errors": []
  }
}
```

### Ejemplo con TypeScript
```typescript
async function bulkSyncUsers(users: any[]) {
  const accessPayloads = users.map(user => ({
    userId: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    roleId: user.roleId,
    systemPassword: generateTemporaryPassword(),
    isActive: user.isActive,
    isLocked: user.isLocked,
    requiresPasswordChange: true,
  }));

  const response = await fetch('https://aws-system.yourcompany.com/api/sync-accesses', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.AWS_SYSTEM_TOKEN}`,
    },
    body: JSON.stringify({
      accesses: accessPayloads,
      synchronizedAt: new Date().toISOString(),
      synchronizedBy: 'system@empresa.com',
    }),
  });

  return await response.json();
}
```

## 3. Obtener Historial de Sincronización

### Endpoint
```
GET /api/sync-accesses?userId={userId}&limit=10
```

### Respuesta
```json
{
  "userId": "user123",
  "logs": [
    {
      "userId": "user123",
      "email": "user@empresa.com",
      "action": "INDIVIDUAL_SYNC",
      "status": "SUCCESS",
      "timestamp": "2024-01-23T14:30:00Z",
      "details": {
        "roleId": "role_dev_ti",
        "system": "AWS"
      }
    }
  ]
}
```

## 4. Revocar Acceso de Usuario

### Endpoint
```
DELETE /api/sync-accesses
```

### Payload
```json
{
  "userId": "user123"
}
```

### Respuesta
```json
{
  "success": true,
  "message": "Acceso AWS removido para usuario user123"
}
```

## 📋 Consideraciones de Implementación

### Sincronización Automática
Se recomienda sincronizar accesos cuando:
1. ✅ Se crea un nuevo usuario
2. ✅ Se modifica el rol de un usuario
3. ✅ Se cambia el estado de acceso (activo/inactivo)
4. ✅ Se genera una nueva contraseña temporal

### Generación de Contraseñas Temporales
```typescript
function generateTemporaryPassword(length: number = 12): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%';
  let password = '';
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
}
```

### Manejo de Errores
```typescript
try {
  const result = await syncUserToAWS(user);
  if (!result.success) {
    console.error('Sync failed:', result.error);
    // Reintentar después de 5 minutos
    scheduleRetry(user, 5 * 60 * 1000);
  }
} catch (error) {
  console.error('Network error:', error);
  // Usar cola de sincronización pending
}
```

## 🔐 Seguridad

### Token de Autenticación
- Guardar en variable de entorno: `AWS_SYSTEM_TOKEN`
- Renovar mensualmente
- Usar en todas las solicitudes al AWS System

### Validación de Datos
El AWS System valida que:
- Email sea válido
- Campos requeridos no estén vacíos
- Roles existan en el sistema
- Contraseñas cumplan con estándares

### Logs de Auditoría
Todas las sincronizaciones se registran en Firestore con:
- Timestamp
- Usuario sincronizado
- Resultado (éxito/fallo)
- Usuario que inició la sincronización
- Detalles de cambios

## 📊 Monitoreo

### Verificar Sincronización
```typescript
// Obtener último sync de un usuario
const response = await fetch(
  'https://aws-system.yourcompany.com/api/sync-accesses?userId=user123',
  {
    headers: {
      'Authorization': `Bearer ${process.env.AWS_SYSTEM_TOKEN}`,
    },
  }
);

const { logs } = await response.json();
const lastSync = logs[0];
console.log(`Última sincronización: ${lastSync.timestamp}`);
console.log(`Estado: ${lastSync.status}`);
```

## 🔄 Flujo de Creación de Accesos

```
┌─────────────────────────────────────────┐
│  1. Admin crea usuario en sistema       │
│     principal (hybrid-system)           │
└────────┬────────────────────────────────┘
         │
         │ Genera password temporal
         │
┌────────v────────────────────────────────┐
│  2. Sistema principal sincroniza     │
│     datos al AWS System via API         │
└────────┬────────────────────────────────┘
         │
┌────────v────────────────────────────────┐
│  3. AWS System almacena en        │
│     Firestore con acceso a AWS          │
└────────┬────────────────────────────────┘
         │
┌────────v────────────────────────────────┐
│  4. Usuario recibe credenciales    │
│     del administrador (email)           │
└────────┬────────────────────────────────┘
         │
┌────────v────────────────────────────────┐
│  5. Usuario accede a AWS System    │
│     con email y contraseña temporal     │
└────────┬────────────────────────────────┘
         │
┌────────v────────────────────────────────┐
│  6. Sistema valida credenciales    │
│     y matriz de permisos            │
└────────┬────────────────────────────────┘
         │
┌────────v────────────────────────────────┐
│  7. Usuario ve módulos disponibles  │
│     según su rol y acceso             │
└─────────────────────────────────────────┘
```

## 🆘 Troubleshooting

### Error: "Unauthorized"
- Verificar token en Authorization header
- Confirmar que el token no ha expirado
- Verificar que el encabezado sea exacto: `Bearer {token}`

### Error: "User not found"
- Si el usuario ya existe, usar sincronización de actualización
- Los IDs deben coincidir entre ambos sistemas

### Fallo de Sincronización Masiva
- Revisar logs en `/api/sync-accesses?limit=20`
- Los errores parciales no impiden el resto de la sincronización
- Reintentar con usuarios fallidos individualmente

## 📦 Variables de Entorno (hybrid-system)

```env
# AWS System Integration
AWS_SYSTEM_URL=https://aws-system.yourcompany.com
AWS_SYSTEM_TOKEN=your_secret_token_here
AWS_SYSTEM_BATCH_SYNC_ENABLED=true
AWS_SYSTEM_BATCH_SYNC_INTERVAL=3600000  # 1 hora en ms
```

## 🎯 Próximos Pasos

1. Implementar sincronización automática en creación de usuarios
2. Agregar sincronización en cambios de roles
3. Implementar reintentos automáticos
4. Agregar webhooks para notificaciones
5. Crear panel de control de sincronizaciones
