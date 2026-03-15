# 🔥 Estructura Firestore para IAM Robusto

## 📊 Colecciones Principales

### 1️⃣ **systems** (Sistemas/Categorías)
```
systems/{systemId}
├── code: string              // "accessmatrix", "cortex-xdr", "qualys"
├── name: string              // "Access Matrix", "Cortex XDR"
├── description: string
├── isActive: boolean
├── baseUrl: string           // URL del sistema externo
├── icon: string              // Icono para UI
├── color: string             // Color hex para UI
├── order: number
├── createdAt: timestamp
└── updatedAt: timestamp
```

**Ejemplo:**
```json
{
  "code": "cortex-xdr",
  "name": "Cortex XDR",
  "description": "Sistema de detección y respuesta de endpoints",
  "isActive": true,
  "baseUrl": "http://localhost:3001",
  "icon": "shield-alert",
  "color": "#3b82f6",
  "order": 2,
  "createdAt": "2024-12-07T10:00:00Z",
  "updatedAt": "2024-12-07T10:00:00Z"
}
```

---

### 2️⃣ **resources** (Recursos/Módulos por sistema)
```
resources/{resourceId}
├── systemId: string          // Referencia a systems/{systemId}
├── code: string              // "usuarios", "incidentes", "cuentas"
├── name: string              // "Usuarios", "Incidentes"
├── description: string
├── icon: string
├── order: number
├── createdAt: timestamp
└── updatedAt: timestamp
```

**Ejemplo:**
```json
{
  "systemId": "cortex-xdr",
  "code": "incidentes",
  "name": "Incidentes",
  "description": "Gestión de incidentes de seguridad",
  "icon": "alert-triangle",
  "order": 1,
  "createdAt": "2024-12-07T10:00:00Z",
  "updatedAt": "2024-12-07T10:00:00Z"
}
```

---

### 3️⃣ **permissions** (Permisos granulares)
```
permissions/{permissionId}
├── code: string              // "accessmatrix.usuarios.read_list"
├── systemId: string          // Referencia a systems
├── resourceId: string        // Referencia a resources
├── name: string              // "Ver listado de usuarios"
├── description: string
├── action: string            // "read_list", "create", "delete"
├── category: string          // "read", "write", "admin"
├── isActive: boolean
├── isPrivileged: boolean     // Marca permisos sensibles
├── createdAt: timestamp
└── updatedAt: timestamp
```

**Ejemplo:**
```json
{
  "code": "cortex-xdr.incidentes.create",
  "systemId": "cortex-xdr",
  "resourceId": "res-incidentes",
  "name": "Crear incidentes",
  "description": "Permite crear nuevos incidentes de seguridad",
  "action": "create",
  "category": "write",
  "isActive": true,
  "isPrivileged": false,
  "createdAt": "2024-12-07T10:00:00Z",
  "updatedAt": "2024-12-07T10:00:00Z"
}
```

---

### 4️⃣ **accessProfiles** (Perfiles de acceso)
```
accessProfiles/{profileId}
├── systemId: string          // Referencia a systems
├── code: string              // "admin", "analyst-l1", "readonly"
├── name: string              // "Administrador", "Analista Nivel 1"
├── description: string
├── permissionIds: string[]   // Array de IDs de permissions
├── isDefault: boolean        // Perfil por defecto
├── isPrivileged: boolean     // Requiere aprobación especial
├── createdAt: timestamp
└── updatedAt: timestamp
```

**Ejemplo:**
```json
{
  "systemId": "cortex-xdr",
  "code": "analyst-l1",
  "name": "Analista Nivel 1",
  "description": "Visualización y actualización básica de incidentes",
  "permissionIds": [
    "perm-cortex-incidents-read",
    "perm-cortex-incidents-update",
    "perm-cortex-dashboards-read"
  ],
  "isDefault": false,
  "isPrivileged": false,
  "createdAt": "2024-12-07T10:00:00Z",
  "updatedAt": "2024-12-07T10:00:00Z"
}
```

---

### 5️⃣ **jobRoles** (Puestos de trabajo)
```
jobRoles/{jobRoleId}
├── code: string              // "finanzas-analista", "seguridad-soc-l1"
├── name: string              // "Analista de Finanzas"
├── area: string              // "Finanzas", "Seguridad"
├── level: string             // "Junior", "Senior"
├── description: string
├── isActive: boolean
├── createdAt: timestamp
└── updatedAt: timestamp

Subcolección: templates/{systemId}
├── profileId: string         // Perfil asignado a este rol para el sistema
├── isAutoAssign: boolean     // Asignar automáticamente al crear usuario
├── createdAt: timestamp
└── updatedAt: timestamp
```

**Ejemplo:**
```json
// jobRoles/soc-analyst-l1
{
  "code": "seguridad-soc-l1",
  "name": "Analista SOC Nivel 1",
  "area": "Seguridad",
  "level": "Junior",
  "description": "Analista de seguridad operativa nivel 1",
  "isActive": true,
  "createdAt": "2024-12-07T10:00:00Z",
  "updatedAt": "2024-12-07T10:00:00Z"
}

// jobRoles/soc-analyst-l1/templates/cortex-xdr
{
  "profileId": "profile-cortex-analyst-l1",
  "isAutoAssign": true,
  "createdAt": "2024-12-07T10:00:00Z",
  "updatedAt": "2024-12-07T10:00:00Z"
}
```

---

### 6️⃣ **users** (Ya existe, extendido)
```
users/{userId}
├── email: string
├── firstName: string
├── lastName: string
├── jobRoleId: string         // Referencia a jobRoles
├── isActive: boolean
├── ... (campos existentes)

Subcolección: systemAccess/{systemId}
├── profileIds: string[]      // Perfiles asignados en este sistema
├── grantedAt: timestamp
├── grantedBy: string
└── updatedAt: timestamp

Subcolección: permissionOverrides/{overrideId}
├── permissionId: string
├── type: string              // "GRANT" | "REVOKE"
├── isTemporary: boolean
├── startAt: timestamp
├── endAt: timestamp
├── reason: string
├── ticketId: string
├── createdBy: string
├── approvedBy: string
├── createdAt: timestamp
└── updatedAt: timestamp

Subcolección: temporaryAccessLogs/{logId}
├── permissionId: string
├── grantedAt: timestamp
├── revokedAt: timestamp
├── expiresAt: timestamp
├── reason: string
├── grantedBy: string
├── revokedBy: string
└── status: string            // "active", "expired", "revoked"
```

**Ejemplo:**
```json
// users/user-123/systemAccess/cortex-xdr
{
  "profileIds": ["profile-cortex-analyst-l1"],
  "grantedAt": "2024-12-01T10:00:00Z",
  "grantedBy": "admin-456",
  "updatedAt": "2024-12-01T10:00:00Z"
}

// users/user-123/permissionOverrides/override-789
{
  "permissionId": "perm-cortex-incidents-delete",
  "type": "GRANT",
  "isTemporary": true,
  "startAt": "2024-12-01T00:00:00Z",
  "endAt": "2024-12-15T23:59:59Z",
  "reason": "Proyecto de limpieza de incidentes antiguos",
  "ticketId": "JIRA-1234",
  "createdBy": "admin-456",
  "approvedBy": "manager-789",
  "createdAt": "2024-12-01T10:00:00Z",
  "updatedAt": "2024-12-01T10:00:00Z"
}
```

---

### 7️⃣ **accessRequests** (Solicitudes de acceso)
```
accessRequests/{requestId}
├── userId: string            // Quien solicita
├── requestedFor: string      // Si solicita para otro
├── systemId: string
├── profileIds: string[]      // Perfiles solicitados
├── permissionIds: string[]   // Permisos específicos
├── isTemporary: boolean
├── startAt: timestamp
├── endAt: timestamp
├── reason: string            // Justificación obligatoria
├── ticketId: string
├── status: string            // "PENDING", "APPROVED", "REJECTED", "CANCELLED"
├── requestedBy: string
├── approvedBy: string
├── processedAt: timestamp
├── comments: string
├── createdAt: timestamp
└── updatedAt: timestamp
```

**Ejemplo:**
```json
{
  "userId": "user-123",
  "requestedFor": null,
  "systemId": "cortex-xdr",
  "profileIds": [],
  "permissionIds": ["perm-cortex-incidents-delete"],
  "isTemporary": true,
  "startAt": "2024-12-01T00:00:00Z",
  "endAt": "2024-12-15T23:59:59Z",
  "reason": "Necesito eliminar incidentes duplicados del Q4",
  "ticketId": "JIRA-1234",
  "status": "APPROVED",
  "requestedBy": "user-123",
  "approvedBy": "manager-789",
  "processedAt": "2024-12-01T11:00:00Z",
  "comments": "Aprobado por proyecto de limpieza",
  "createdAt": "2024-12-01T10:00:00Z",
  "updatedAt": "2024-12-01T11:00:00Z"
}
```

---

## 🔍 Índices Compuestos Necesarios

### **permissions**
```
systemId ASC, action ASC
systemId ASC, category ASC
resourceId ASC, isActive ASC
```

### **accessProfiles**
```
systemId ASC, isDefault ASC
systemId ASC, isPrivileged ASC
```

### **accessRequests**
```
userId ASC, status ASC
status ASC, createdAt DESC
systemId ASC, status ASC
```

### **users/{userId}/permissionOverrides**
```
endAt ASC, type ASC
isTemporary ASC, endAt ASC
```

---

## 📊 Migración desde Estructura Actual

### **Mapeo de colecciones:**

| Actual | Nueva | Acción |
|--------|-------|--------|
| `categories` | `systems` | Renombrar conceptualmente |
| `accesses` | `accessProfiles` | Agregar campo `permissionIds` |
| `roles` | `jobRoles` | Agregar subcolección `templates` |
| `users` | `users` | Agregar subcolecciones nuevas |

### **Script de migración:**

```typescript
// 1. Crear colección systems desde categories
// 2. Crear colección resources (nueva)
// 3. Crear colección permissions (nueva)
// 4. Migrar accesses → accessProfiles con permissionIds
// 5. Migrar roles → jobRoles con templates
// 6. Extender users con nuevas subcolecciones
```

---

## 🎯 Ventajas de esta Estructura

1. ✅ **Compatible con lo existente** - No rompe nada
2. ✅ **Escalable** - Soporta 100+ permisos por sistema
3. ✅ **Real-time** - Listeners de Firestore funcionan
4. ✅ **Granular** - Permisos por recurso y acción
5. ✅ **Flexible** - Overrides y accesos temporales
6. ✅ **Auditable** - Historial completo de cambios
7. ✅ **Seguro** - Firestore Security Rules aplicables

---

## 📝 Próximos Pasos

1. ✅ Crear estructura de colecciones
2. ✅ Seed inicial de permisos (100+)
3. ✅ API de permisos efectivos
4. ✅ Middleware de validación
5. ✅ UI de gestión (Metronic)
