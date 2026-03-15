# IAM System - Testing & Usage Guide

## 📋 Resumen de Implementación

### ✅ Completado

#### 1. Estructura de Firestore
- ✅ **Collections creadas:**
  - `systems` (3 documentos)
  - `resources` (11 documentos)
  - `permissions` (91 documentos)
  - `accessProfiles` (4 perfiles)
  - `jobRoles` (con subcollection `templates`)
  - `users/{userId}/permissionOverrides` (GRANT/REVOKE)

#### 2. Seed Data
- ✅ **91 permisos** para AccessMatrix
- ✅ **4 perfiles predefinidos:**
  - Super Administrador: 91 permisos
  - Administrador: 63 permisos
  - Gerente: 40 permisos
  - Analista: 40 permisos

#### 3. APIs
- ✅ `GET /api/iam/effective-permissions` - Obtener permisos efectivos
- ✅ `GET /api/iam/check-permission` - Validar permiso específico

#### 4. Backend IAM Library (`app/lib/iam/`)
- ✅ **check-permission.ts** - Helper functions:
  ```typescript
  checkPermission(userId, permissionCode) → boolean
  checkPermissionDetailed(userId, permissionCode) → PermissionCheckResult
  getEffectivePermissions(userId, systemId?) → EffectivePermission[]
  ```

- ✅ **middleware.ts** - Protección de API routes:
  ```typescript
  requirePermission(userId, permissionCode) → void | throws
  requireAnyPermission(userId, codes[]) → void | throws
  requireAllPermissions(userId, codes[]) → void | throws
  withPermission(code, handler) → API route handler
  handlePermissionError(error) → NextResponse
  ```

- ✅ **hooks.ts** - React hooks (client-side):
  ```typescript
  usePermission(permissionCode, userId) → { hasPermission, isLoading }
  usePermissions(codes[], userId) → { permissions, isLoading }
  useEffectivePermissions(userId, systemId) → { permissions, isLoading }
  ```

#### 5. Tests Realizados
- ✅ Seed de permisos (91 permisos creados)
- ✅ JobRole y template creados
- ✅ API effective-permissions (40 permisos base)
- ✅ API check-permission (permitido y denegado)
- ✅ Override GRANT temporal (DELETE por 1 hora)
- ✅ Override REVOKE (READ_LIST bloqueado)
- ✅ Middleware con overrides (5/5 tests passed)

---

## 🧪 Testing

### Prerequisitos
```powershell
# Asegúrate de que el servidor Next.js esté corriendo
npm run dev
```

### 1. Test de APIs Base
```powershell
npx tsx scripts/test-iam-api.ts
```

**Resultado esperado:**
```
✅ Status: 200
📊 Resumen: { basePermissions: 40, finalPermissions: 40, overridesApplied: 0 }
🔐 Allowed: true (accessmatrix.usuarios.read_list)
🔐 Allowed: false (accessmatrix.usuarios.delete)
```

### 2. Test de Overrides
```powershell
# Crear overrides de prueba
npx tsx scripts/test-permission-overrides.ts

# Verificar que funcionan
npx tsx scripts/test-iam-middleware.ts
```

**Resultado esperado:**
```
✅ 5/5 pruebas pasaron
   ✅ Permisos base del rol
   ✅ Overrides GRANT temporales
   ✅ Overrides REVOKE permanentes
```

### 3. Limpiar Overrides
```powershell
npx tsx scripts/cleanup-overrides.ts
```

---

## 💻 Ejemplos de Uso

### Backend - API Route Protegida

```typescript
// app/api/users/route.ts
import { NextRequest, NextResponse } from 'next/server';
import { requirePermission, handlePermissionError } from '@/app/lib/iam';

export async function DELETE(request: NextRequest) {
  try {
    const userId = await getUserIdFromSession(request);
    
    // Validar permiso - lanza error si no tiene acceso
    await requirePermission(userId, 'accessmatrix.usuarios.delete');
    
    // Código protegido
    const result = await deleteUser();
    return NextResponse.json({ success: true, result });
    
  } catch (error) {
    return handlePermissionError(error);
  }
}
```

### Backend - Server Component

```typescript
// app/users/page.tsx (Server Component)
import { checkPermission } from '@/app/lib/iam';

export default async function UsersPage() {
  const userId = await getCurrentUserId();
  
  const canDelete = await checkPermission(userId, 'accessmatrix.usuarios.delete');
  
  return (
    <div>
      {canDelete && <DeleteButton />}
    </div>
  );
}
```

### Frontend - Client Component

```typescript
'use client';
import { usePermission } from '@/app/lib/iam';

export function DeleteUserButton({ userId }: { userId: string }) {
  const { hasPermission, isLoading } = usePermission(
    'accessmatrix.usuarios.delete',
    userId
  );
  
  if (isLoading) return <Spinner />;
  if (!hasPermission) return null;
  
  return <button onClick={handleDelete}>Eliminar</button>;
}
```

### Multiple Permissions

```typescript
'use client';
import { usePermissions } from '@/app/lib/iam';

export function UserActions({ userId }: { userId: string }) {
  const { permissions, isLoading } = usePermissions(
    [
      'accessmatrix.usuarios.update',
      'accessmatrix.usuarios.delete',
      'accessmatrix.usuarios.view_detail',
    ],
    userId
  );
  
  if (isLoading) return <Spinner />;
  
  return (
    <>
      {permissions['accessmatrix.usuarios.view_detail'] && <ViewButton />}
      {permissions['accessmatrix.usuarios.update'] && <EditButton />}
      {permissions['accessmatrix.usuarios.delete'] && <DeleteButton />}
    </>
  );
}
```

---

## 🔧 Gestión de Overrides

### Otorgar Permiso Temporal

```typescript
// Otorgar permiso DELETE por 24 horas
import { db } from '@/app/lib/db';

const userId = 'user-123';
const permissionId = 'perm-456';
const now = new Date();
const endAt = new Date(now.getTime() + 24 * 60 * 60 * 1000);

await db.collection('users').doc(userId).collection('permissionOverrides').add({
  permissionId,
  type: 'GRANT',
  isTemporary: true,
  startAt: now.toISOString(),
  endAt: endAt.toISOString(),
  reason: 'Acceso temporal para auditoría',
  grantedBy: 'admin-user-id',
  createdAt: now.toISOString(),
});
```

### Revocar Permiso

```typescript
// Revocar permiso permanentemente
await db.collection('users').doc(userId).collection('permissionOverrides').add({
  permissionId,
  type: 'REVOKE',
  isTemporary: false,
  reason: 'Usuario suspendido temporalmente',
  grantedBy: 'admin-user-id',
  createdAt: new Date().toISOString(),
});
```

---

## 📊 Estructura de Permisos

### Formato de Códigos
```
{systemId}.{resourceCode}.{action}
```

Ejemplos:
- `accessmatrix.usuarios.read_list`
- `accessmatrix.usuarios.create`
- `accessmatrix.usuarios.delete`
- `cortex-xdr.incidents.view_detail`
- `qualys.vulnerabilities.export`

### Categorías
- **read**: Permisos de lectura
- **write**: Permisos de escritura/modificación
- **admin**: Permisos administrativos

### Privileged Permissions
Algunos permisos están marcados como `isPrivileged: true`:
- `accessmatrix.sistemas.create`
- `accessmatrix.sistemas.delete`
- `accessmatrix.perfiles.delete`
- Cualquier permiso `delete` de recursos críticos

---

## 🎯 Próximos Pasos

### Pending Implementation

1. **UI Components** (con Metronic styling)
   - [ ] Permission Matrix Editor
   - [ ] User Permission Override Dialog
   - [ ] Temporary Access Request Form
   - [ ] Access Approval Workflow
   - [ ] Permission Summary Dashboard

2. **Integration**
   - [ ] Conectar con sistema de autenticación real
   - [ ] Migrar roles/accesos existentes
   - [ ] Agregar validación en todas las rutas protegidas

3. **Advanced Features**
   - [ ] Audit Log para cambios de permisos
   - [ ] Notificaciones de permisos temporales próximos a expirar
   - [ ] Solicitudes de acceso con workflow de aprobación
   - [ ] Reportes de permisos por usuario/rol

---

## 📁 Archivos Creados

### Core IAM Library
```
app/lib/iam/
├── index.ts              # Exportaciones principales
├── check-permission.ts   # Helper functions
├── middleware.ts         # API route protection
└── hooks.ts              # React hooks

app/api/iam/
├── effective-permissions/route.ts
└── check-permission/route.ts

app/api/demo/
└── users/route.ts        # Ejemplo de API protegida
```

### Scripts de Testing
```
scripts/
├── seed-firestore-iam.ts           # Seed inicial (91 permisos)
├── create-test-data.ts             # JobRole y usuario de prueba
├── test-iam-api.ts                 # Test de APIs base
├── test-permission-overrides.ts    # Crear overrides de prueba
├── test-iam-middleware.ts          # Test completo de middleware
└── test-protected-api.ts           # Test de API protegida
```

### Documentation
```
docs/
└── FIRESTORE-IAM-STRUCTURE.md    # Estructura de Firestore
```

---

## ⚠️ Notas Importantes

1. **Production Ready:**
   - ✅ Lógica de permisos completamente funcional
   - ✅ Tests pasando (5/5)
   - ⚠️ Falta integración con auth real
   - ⚠️ Falta UI para gestión

2. **Performance:**
   - Firestore queries optimizadas
   - Usar índices compuestos para consultas frecuentes
   - Considerar caché en cliente para permisos

3. **Security:**
   - Validar siempre en el servidor (no confiar solo en cliente)
   - Los overrides REVOKE tienen prioridad sobre GRANT
   - Permisos expirados se ignoran automáticamente

---

## 📞 Support

Para dudas o issues con el IAM system:
1. Revisar esta documentación
2. Ejecutar tests de diagnóstico
3. Verificar logs de Firestore
