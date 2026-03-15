# Integración AWS System con hybrid-system

## 📌 Descripción General

Este documento describe cómo integrar el nuevo **AWS System** (sistema externo) con el **hybrid-system** (sistema principal) existente.

---

## 🎯 Objetivo

Permitir que cuando un usuario es creado o modificado en hybrid-system, automáticamente se sincronice su acceso al sistema AWS con:
- Sus credenciales temporales
- Su rol y nivel de acceso
- Sus módulos disponibles

---

## 🔧 Pasos de Integración

### Paso 1: Copiar Servicio de Sincronización

El archivo `aws-sync.service.ts` debe copiarse al hybrid-system:

```bash
# Desde la raíz del Tesis
cp aws-system/aws-sync.service.example.ts \
   hybrid-system/services/aws-sync.service.ts
```

**Ruta final**: `hybrid-system/services/aws-sync.service.ts`

### Paso 2: Configurar Variables de Entorno

En `hybrid-system/.env.local` agregar:

```env
# AWS System Integration
NEXT_PUBLIC_AWS_SYSTEM_URL=http://localhost:3000
AWS_SYSTEM_TOKEN=your_secret_token_here
```

**Notas:**
- En desarrollo: `http://localhost:3000`
- En producción: URL del servidor AWS System
- Token: Coordinar con equipo DevOps para generar token seguro

### Paso 3: Integrar en User Management

Actualizando `hybrid-system/app/components/management/user-list.tsx`:

#### 3.1 Importar el servicio

```typescript
import { awsSyncService } from '@/services/aws-sync.service';
```

#### 3.2 Sincronizar al crear usuario

En la función que crea usuarios, agregar:

```typescript
async function handleCreateUser(userData: CreateUserPayload) {
  try {
    // Crear usuario en sistema principal
    const newUser = await createUser(userData);
    
    // Generar contraseña temporal
    const temporaryPassword = generateTemporaryPassword();
    
    // Sincronizar al AWS System
    const syncResult = await awsSyncService.syncSingleUser(
      {
        userId: newUser.id,
        email: newUser.email,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        roleId: newUser.roleId,
        isActive: true,
        isLocked: false,
      },
      temporaryPassword
    );

    if (syncResult.success) {
      toast({ 
        description: 'Usuario sincronizado a AWS System',
        variant: 'default'
      });
      
      // Enviar email con credenciales
      await sendUserCredentialsEmail(newUser.email, temporaryPassword);
    } else {
      console.warn('Fallo la sincronización con AWS:', syncResult.error);
      // Aún así el usuario se creó lokalmente
    }
  } catch (error) {
    console.error('Error creating user:', error);
    toast({ 
      description: 'Error al crear usuario',
      variant: 'destructive'
    });
  }
}
```

#### 3.3 Sincronizar al cambiar rol

En la función que modifica roles:

```typescript
async function handleUpdateUserRole(userId: string, newRoleId: string) {
  try {
    // Actualizar rol en sistema principal
    const updatedUser = await updateUserRole(userId, newRoleId);
    
    // Sincronizar cambio al AWS System
    const syncResult = await awsSyncService.syncSingleUser(
      {
        userId: updatedUser.id,
        email: updatedUser.email,
        firstName: updatedUser.firstName,
        lastName: updatedUser.lastName,
        roleId: updatedUser.roleId,
        isActive: updatedUser.isActive,
        isLocked: updatedUser.isLocked,
      },
      updatedUser.systemPassword // Usar contraseña existente
    );

    if (syncResult.success) {
      toast({ description: 'Permisos actualizados en AWS' });
    }
  } catch (error) {
    console.error('Error updating role:', error);
  }
}
```

#### 3.4 Revocar acceso al eliminar usuario

En la función que elimina usuarios:

```typescript
async function handleDeleteUser(userId: string) {
  try {
    // Revocar acceso al AWS System primero
    await awsSyncService.revokeAccess(userId);
    
    // Luego eliminar del sistema principal
    await deleteUser(userId);
    
    toast({ description: 'Usuario eliminado y acceso revocado' });
  } catch (error) {
    console.error('Error deleting user:', error);
  }
}
```

### Paso 4: Sincronización en Batch

Para sincronizar múltiples usuarios existentes:

En `hybrid-system/app/components/management/user-list.tsx` agregar botón:

```typescript
async function handleBulkSyncToAWS() {
  try {
    setIsSyncing(true);
    
    // Obtener todos los usuarios activos
    const activeUsers = await getActiveUsers();
    
    // Generar contraseñas temporales
    const passwordGenerator = (email: string) => generateTemporaryPassword();
    
    // Sincronizar en batch
    const result = await awsSyncService.syncBulkUsers(
      activeUsers.map(u => ({
        userId: u.id,
        email: u.email,
        firstName: u.firstName,
        lastName: u.lastName,
        roleId: u.roleId,
        isActive: u.isActive,
        isLocked: u.isLocked,
      })),
      passwordGenerator
    );

    console.log(`Sincronización completada: ${result.summary.successful}/${result.summary.total}`);
    
    toast({
      description: `${result.summary.successful}/${result.summary.total} usuarios sincronizados`,
      variant: result.summary.failed === 0 ? 'default' : 'destructive',
    });
  } catch (error) {
    console.error('Error in bulk sync:', error);
    toast({ description: 'Error en sincronización masiva', variant: 'destructive' });
  } finally {
    setIsSyncing(false);
  }
}
```

Agregar botón en UI:

```tsx
<button
  onClick={handleBulkSyncToAWS}
  disabled={isSyncing}
  className="flex items-center gap-2 px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition-colors"
>
  {isSyncing ? <Loader className="w-4 h-4 animate-spin" /> : <Cloud className="w-4 h-4" />}
  Sincronizar a AWS
</button>
```

---

## 📊 Mapeo de Datos

La sincronización mapea datos del hybrid-system al AWS System:

```
hybrid-system                 AWS System
────────────────             ────────────────
User:                        users/:
├── id                       ├── userId (id del doc)
├── email ─────────────────► ├── email
├── firstName ──────────────► ├── firstName
├── lastName ───────────────► ├── lastName
├── roleId ─────────────────► ├── roleId
├── isActive ───────────────► ├── isActive
├── isLocked ───────────────► ├── isLocked
├── (temp password) ────────► └── systemAccess/AWS/password

Role:                        roles/:
├── id                       ├── roleId (referencia)
├── name ───────────────────► ├── name
└── awsAccessLevel ────────► └── accessLevel
```

---

## 🔄 Flujos de Sincronización

### Flujo 1: Crear Usuario

```
┌──────────────────┐
│ Admin crea       │
│ usuario en       │
│ hybrid-system    │
└────────┬─────────┘
         │
         ├─ Validar datos
         ├─ Crear en Firestore
         ├─ Generar contraseña temporal
         │
┌────────▼──────────────────────┐
│ awsSyncService.syncSingleUser()│
└────────┬───────────────────────┘
         │
         ├─ POST /api/sync-accesses
         ├─ AWS System crea documento
         ├─ Registra en logs
         │
         └─ Enviar email con credenciales
```

### Flujo 2: Cambiar Rol

```
┌──────────────────┐
│ Admin cambia     │
│ rol en           │
│ hybrid-system    │
└────────┬─────────┘
         │
         ├─ Actualizar en Firestore
         │
┌────────▼──────────────────────┐
│ awsSyncService.syncSingleUser()│
└────────┬───────────────────────┘
         │
         ├─ POST /api/sync-accesses
         ├─ AWS System actualiza
         ├─ Recalcula permisos
         │
         └─ Notificar cambio
```

### Flujo 3: Eliminar Usuario

```
┌──────────────────┐
│ Admin elimina    │
│ usuario en       │
│ hybrid-system    │
└────────┬─────────┘
         │
┌────────▼──────────────────────┐
│ awsSyncService.revokeAccess() │
└────────┬───────────────────────┘
         │
         ├─ DELETE /api/sync-accesses
         ├─ AWS System desactiva acceso
         ├─ Mantiene historial
         │
         └─ Eliminar del sistema principal
```

---

## 🔐 Manejo de Errores

### Reintentos Automáticos

```typescript
async function syncWithRetry(
  user: AWSSyncUser,
  password: string,
  maxRetries = 3
) {
  let lastError: any;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      const result = await awsSyncService.syncSingleUser(user, password);
      if (result.success) return result;
      lastError = result.error;
    } catch (error) {
      lastError = error;
      // Esperar antes de reintentar (exponential backoff)
      await new Promise(r => setTimeout(r, Math.pow(2, i) * 1000));
    }
  }
  
  // Si fallan todos los intentos, registrar en base de datos
  await logFailedSync(user.userId, lastError);
  throw new Error(`Sync failed after ${maxRetries} attempts`);
}
```

### Cola de Sincronización Pendiente

Para usuarios que fallan al sincronizar:

```typescript
interface PendingSync {
  userId: string;
  userEmail: string;
  attemptCount: number;
  lastAttempt: Date;
  error: string;
}

// Tabla: pendingSyncs
// Procesar cada 5 minutos

async function processPendingSyncs() {
  const pending = await getPendingSyncs();
  
  for (const sync of pending) {
    try {
      const user = await getUser(sync.userId);
      const result = await awsSyncService.syncSingleUser(user, user.systemPassword);
      
      if (result.success) {
        await removePendingSync(sync.userId);
      } else {
        await updatePendingSync(sync.userId, sync.attemptCount + 1);
      }
    } catch (error) {
      await updatePendingSync(sync.userId, sync.attemptCount + 1);
    }
  }
}

// Ejecutar con intervalo
setInterval(processPendingSyncs, 5 * 60 * 1000);
```

---

## 📱 UI en hybrid-system

### Agregar indicador de sincronización

En la tabla de usuarios, agregar columna:

```tsx
<TableHead>
  <TableRow>
    {/* ... otras columnas ... */}
    <TableCell>AWS Sync</TableCell>
  </TableRow>
</TableHead>

<TableBody>
  {users.map(user => (
    <TableRow key={user.id}>
      {/* ... otras celdas ... */}
      <TableCell>
        {user.awsStatust === 'synced' ? (
          <CheckCircle className="w-5 h-5 text-green-500" title="Sincronizado" />
        ) : user.awsStatus === 'syncing' ? (
          <Loader className="w-5 h-5 text-blue-500 animate-spin" title="Sincronizando" />
        ) : (
          <AlertCircle className="w-5 h-5 text-yellow-500" title="Pendiente" />
        )}
      </TableCell>
    </TableRow>
  ))}
</TableBody>
```

### Panel de Control de Sincronización

Crear página: `hybrid-system/app/components/management/aws-sync-status.tsx`

```tsx
export default function AWSSyncStatus() {
  const [syncs, setSyncs] = useState<any[]>([]);
  const [stats, setStats] = useState({ total: 0, synced: 0, failed: 0, pending: 0 });

  useEffect(() => {
    async function loadSyncStatus() {
      const response = await fetch('/api/aws-sync-status');
      const data = await response.json();
      setStats(data.stats);
      setSyncs(data.syncs);
    }

    loadSyncStatus();
    const interval = setInterval(loadSyncStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-white p-6 rounded-lg border">
      <h3 className="font-semibold text-lg mb-4">Estado de sincronización con AWS</h3>
      
      <div className="grid grid-cols-4 gap-4 mb-6">
        <StatCard label="Total" value={stats.total} />
        <StatCard label="Sincronizados" value={stats.synced} color="green" />
        <StatCard label="Pendientes" value={stats.pending} color="yellow" />
        <StatCard label="Errores" value={stats.failed} color="red" />
      </div>

      <table className="w-full text-sm">
        <thead>
          <tr>
            <th>Usuario</th>
            <th>Última sincronización</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>
        <tbody>
          {syncs.map(sync => (
            <tr key={sync.userId} className="border-t">
              <td>{sync.email}</td>
              <td>{new Date(sync.lastSync).toLocaleString()}</td>
              <td>
                <Badge variant={sync.status === 'synced' ? 'default' : 'destructive'}>
                  {sync.status}
                </Badge>
              </td>
              <td>
                <button onClick={() => retrySyncUser(sync.userId)}>
                  Reintentar
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
```

---

## 📈 Monitoreo

### Crear Dashboard de Sincronización

Endpoint: `hybrid-system/app/api/aws-sync-status/route.ts`

```typescript
export async function GET(request: NextRequest) {
  try {
    // Obtener estadísticas de sincronización
    const stats = await getSyncStats();
    const recentSyncs = await getRecentSyncs(10);

    return NextResponse.json({
      stats,
      syncs: recentSyncs,
      lastUpdate: new Date(),
    });
  } catch (error) {
    return NextResponse.json({ error: 'Unable to fetch sync status' }, { status: 500 });
  }
}
```

### Alertas

```typescript
// Alertar si más del 10% de sincronizaciones fallan
if (stats.failed / stats.total > 0.1) {
  const message = `${stats.failed} usuarios con error de sincronización a AWS`;
  await sendAdminAlert(message);
}
```

---

## ✅ Checklist de Integración

- [ ] Copiar `aws-sync.service.ts` a hybrid-system
- [ ] Añadir variables de entorno
- [ ] Importar servicio en user-list.tsx
- [ ] Integrar sincronización en crear usuario
- [ ] Integrar sincronización en cambiar rol
- [ ] Integrar revocación en eliminar usuario
- [ ] Crear panel de estado de sincronización
- [ ] Implementar reintentos automáticos
- [ ] Implementar cola de sincronización pendiente
- [ ] Agregar UI indicadores de sincronización
- [ ] Tested con múltiples usuarios
- [ ] Documentar procedimientos en equipo

---

## 🆘 Troubleshooting

### Sincronización Fallida

**Síntoma**: Error "Unauthorized"
**Solución**: Verificar token en `.env.local`

**Síntoma**: Error "User not found"
**Solución**: Verificar que usuario existe en Firestore

**Síntoma**: Sincronización lenta
**Solución**: Revisar logs, posible problema de red

### Desincronización de Datos

Si usuario se crea en hybrid-system pero no en AWS System:

```bash
# Reintenta haciendo:
1. Abrir modal de usuario
2. Cambiar cualquier campo
3. Hacer clic en "Guardar"
# Esto disparará sincronización

O

# Usar botón de sincronización manual:
# Admin > Ver usuario > Acciones > Sincronizar AWS
```

---

## 📞 Soporte

Para problemas de integración:
1. Revisar logs en consola del navegador (F12)
2. Revisar logs del servidor AWS System
3. Verificar conectividad entre servidores
4. Contactar equipo DevOps

---

**¡Integración completada!** 🚀
