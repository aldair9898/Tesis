# 🚀 Sistema de Control de Accesos Granular (RBAC)

## ✅ Lo que se ha implementado

### 1. **Schema de Base de Datos (Prisma)**
- ✅ 11 nuevas tablas agregadas a `prisma/schema.prisma`
- ✅ Compatible con estructura existente (sin romper nada)
- ✅ Cliente Prisma generado correctamente

**Tablas creadas:**
- `access_systems` - Sistemas externos/internos
- `access_resources` - Recursos/módulos de cada sistema
- `permissions` - Permisos granulares (100+ permisos)
- `access_profiles` - Perfiles de acceso (agrupadores de permisos)
- `profile_permissions` - Relación Perfil ↔ Permiso
- `job_roles` - Puestos de trabajo
- `job_role_templates` - Plantilla Rol → Perfiles por Sistema
- `user_permission_overrides` - Excepciones/Overrides de usuario
- `temporary_access_logs` - Historial de accesos temporales
- `access_requests` - Solicitudes de acceso (workflow)

### 2. **Interfaces TypeScript**
- ✅ Archivo: `app/lib/rbac-definitions.ts`
- ✅ 20+ tipos definidos
- ✅ Tipos compuestos para UI
- ✅ Filtros y búsquedas

### 3. **Seed de Permisos**
- ✅ Archivo: `prisma/seed-rbac.ts`
- ✅ 80+ permisos de AccessMatrix predefinidos
- ✅ 11 recursos del sistema
- ✅ 4 perfiles predefinidos (SuperAdmin, Admin, Manager, Analyst)

---

## 📋 Próximos Pasos

### **Paso 1: Configurar PostgreSQL**

Necesitas tener las siguientes variables en tu archivo `.env`:

```env
# PostgreSQL
DATABASE_URL="postgresql://usuario:password@localhost:5432/accessmatrix?schema=public"
DIRECT_URL="postgresql://usuario:password@localhost:5432/accessmatrix?schema=public"
```

**Opciones:**
1. **PostgreSQL local:** Instalar PostgreSQL en tu máquina
2. **Neon.tech:** Base de datos serverless gratuita (recomendado para desarrollo)
3. **Supabase:** Alternativa gratuita
4. **Railway.app:** Deployment gratuito

### **Paso 2: Ejecutar Migración**

Una vez configurada la base de datos:

```bash
cd hybrid-system
npx prisma migrate dev --name add_rbac_granular_permissions
```

Esto creará todas las tablas en PostgreSQL.

### **Paso 3: Ejecutar Seed**

Poblar la base de datos con permisos iniciales:

```bash
npx tsx prisma/seed-rbac.ts
```

Esto creará:
- ✅ Sistema "Access Matrix"
- ✅ 11 recursos (usuarios, roles, sistemas, etc.)
- ✅ 80+ permisos granulares
- ✅ 4 perfiles predefinidos con sus permisos

---

## 🎨 Arquitectura del Sistema

### **Flujo de Permisos**

```
Usuario → JobRole → JobRoleTemplate → AccessProfile → Permission
                              ↓
                    UserPermissionOverride (excepciones)
```

### **Ejemplo Práctico**

```typescript
// 1. Usuario: Juan Pérez
User {
  id: "user-123",
  email: "juan.perez@empresa.com"
}

// 2. Tiene el puesto: Analista SOC Nivel 1
JobRole {
  id: "role-soc-l1",
  code: "seguridad-soc-l1",
  name: "Analista SOC Nivel 1"
}

// 3. Este puesto tiene plantillas para sistemas:
JobRoleTemplate [
  {
    jobRoleId: "role-soc-l1",
    systemId: "cortex-xdr",
    profileId: "cortex-analyst-l1"  // Perfil asignado
  }
]

// 4. El perfil tiene permisos:
AccessProfile {
  id: "cortex-analyst-l1",
  name: "Analista Cortex Nivel 1"
}

ProfilePermission [
  { permissionId: "cortex-xdr.incidents.read" },
  { permissionId: "cortex-xdr.incidents.update" },
  { permissionId: "cortex-xdr.dashboards.read" }
]

// 5. Usuario tiene excepción temporal:
UserPermissionOverride {
  userId: "user-123",
  permissionId: "cortex-xdr.incidents.delete",
  type: "GRANT",
  isTemporary: true,
  endAt: "2024-12-15T23:59:59Z",
  reason: "Proyecto de limpieza de incidentes antiguos"
}
```

**Permisos efectivos de Juan:**
- ✅ `cortex-xdr.incidents.read` (del perfil)
- ✅ `cortex-xdr.incidents.update` (del perfil)
- ✅ `cortex-xdr.incidents.delete` (temporal, expira 15/12)
- ✅ `cortex-xdr.dashboards.read` (del perfil)

---

## 📊 Permisos de AccessMatrix

### Recursos y Acciones

| Recurso | Permisos | Ejemplo |
|---------|----------|---------|
| **Usuarios** | 12 permisos | `accessmatrix.usuarios.read_list`, `create`, `update_status` |
| **Roles** | 10 permisos | `accessmatrix.roles.create`, `assign_to_user` |
| **Sistemas** | 8 permisos | `accessmatrix.sistemas.register_system`, `manage_integration` |
| **Perfiles** | 10 permisos | `accessmatrix.perfiles.create`, `mark_as_privileged` |
| **Matriz** | 10 permisos | `accessmatrix.matriz.add_resource`, `update_action_rule` |
| **Plantillas** | 8 permisos | `accessmatrix.plantillas.assign_profile_to_role` |
| **User Access** | 8 permisos | `accessmatrix.useraccess.grant_profile`, `apply_exception_permission` |
| **Temporales** | 10 permisos | `accessmatrix.temporales.grant`, `approve`, `revoke` |
| **Parámetros** | 5 permisos | `accessmatrix.parametros.create`, `update` |
| **Reportes** | 6 permisos | `accessmatrix.reportes.view_by_system`, `export_detailed` |
| **Auditoría** | 4 permisos | `accessmatrix.auditoria.read_logs`, `export` |

**Total: 91 permisos granulares para AccessMatrix**

### Perfiles Predefinidos

1. **SuperAdmin**
   - Todos los permisos (91)
   - Privilegiado: ✅

2. **Admin**
   - Permisos de lectura + escritura (60)
   - Sin permisos de admin críticos
   - Privilegiado: ✅

3. **Manager**
   - Solo lectura (30)
   - Puede aprobar accesos temporales
   - Privilegiado: ❌

4. **Analyst**
   - Solo lectura básica (15)
   - Predeterminado: ✅
   - Privilegiado: ❌

---

## 🔧 Funciones Útiles (Próximas a Implementar)

### 1. Calcular Permisos Efectivos

```typescript
async function getUserEffectivePermissions(
  userId: string,
  systemId: string
): Promise<Permission[]> {
  // 1. Obtener permisos del rol base (via JobRoleTemplate → AccessProfile)
  // 2. Aplicar overrides (GRANT + REVOKE)
  // 3. Filtrar temporales expirados
  // 4. Retornar permisos finales
}
```

### 2. Validar Permiso

```typescript
async function checkPermission(
  userId: string,
  permissionCode: string
): Promise<PermissionCheckResult> {
  const permissions = await getUserEffectivePermissions(userId, systemId);
  const hasPermission = permissions.some(p => p.code === permissionCode);
  
  return {
    allowed: hasPermission,
    reason: hasPermission ? undefined : 'Permiso no otorgado',
    source: 'role' // o 'grant' o 'temporary'
  };
}
```

### 3. Job de Expiración Automática

```typescript
async function revokeExpiredTemporaryAccess() {
  const now = new Date();
  
  const expired = await prisma.userPermissionOverride.findMany({
    where: {
      isTemporary: true,
      endAt: { lte: now },
    },
  });
  
  for (const override of expired) {
    await prisma.temporaryAccessLog.create({
      data: {
        userId: override.userId,
        permissionId: override.permissionId,
        status: 'expired',
        // ... datos del override
      },
    });
    
    await prisma.userPermissionOverride.delete({
      where: { id: override.id },
    });
  }
}
```

---

## 🎨 UI a Implementar (Con Metronic)

### 1. **Gestión de Permisos por Perfil**
Pantalla: `/access-control/profiles/[profileId]/permissions`

Referencia de diseño: `nextjs/app/(protected)/*`

### 2. **Matriz de Permisos**
Pantalla: `/access-control/systems/[systemId]/matrix`

Tabla editable con recursos × acciones

### 3. **Accesos Temporales**
Pantalla: `/access-control/temporary-access`

Dashboard con filtros, expiración, alertas

### 4. **Solicitudes de Acceso**
Pantalla: `/access-control/requests`

Workflow de aprobación con comentarios

---

## 🚧 Estado Actual

- ✅ Schema de base de datos completo
- ✅ Tipos TypeScript definidos
- ✅ Seed de permisos listo
- ✅ Cliente Prisma generado
- ⏳ **Pendiente:** Configurar PostgreSQL
- ⏳ **Pendiente:** Ejecutar migración
- ⏳ **Pendiente:** Crear APIs
- ⏳ **Pendiente:** Crear UI

---

## 📝 Notas Importantes

1. **No se modificó ninguna tabla existente** - Todo es incremental
2. **Compatible con Firestore** - Puedes seguir usando Firestore para usuarios actuales
3. **Gradual** - Puedes migrar sistema por sistema
4. **Auditable** - Todas las acciones se registran en `SystemLog`

---

## 🆘 Necesitas Ayuda con PostgreSQL?

**Opción más rápida (Neon.tech - GRATIS):**

1. Ve a https://neon.tech
2. Crea cuenta gratuita
3. Crea un nuevo proyecto
4. Copia la CONNECTION STRING
5. Pégala en `.env` como `DATABASE_URL` y `DIRECT_URL`
6. Ejecuta `npx prisma migrate dev`
7. Ejecuta `npx tsx prisma/seed-rbac.ts`

¡Listo! En 5 minutos tienes todo funcionando.

---

¿Listo para continuar? Dame luz verde cuando tengas PostgreSQL configurado y arrancamos con las APIs y la UI.
