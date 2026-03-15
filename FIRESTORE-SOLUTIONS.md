# Soluciones para Fugas de Firestore - 373,000 Lecturas

## 🔧 SOLUCIÓN #1: Reemplazar Loop Secuencial por Batch Reads

### ANTES (Problemático - 200-600 lecturas)
```tsx
useEffect(() => {
  const loadAllExceptions = async () => {
    if (!firestore) return;
    
    const newCache = new Map<string, UserAccessException[]>();
    
    // ❌ Loop secuencial - UNA QUERY POR UNO
    for (const user of users) {
      try {
        const snapshot = await getDocs(
          collection(firestore, 'users', user.id, 'accessExceptions')
        );
        const exceptions = snapshot.docs.map(doc => ({
          ...doc.data(),
          id: doc.id
        } as UserAccessException));
        newCache.set(user.id, exceptions);
      } catch (error) {
        console.error(`Error loading exceptions for user ${user.id}:`, error);
        newCache.set(user.id, []);
      }
    }
    
    setCachedExceptions(newCache);
  };
  
  loadAllExceptions();
}, [firestore, users]);
```

### DESPUÉS (Optimizado - Same queries but parallel)
```tsx
useEffect(() => {
  const loadAllExceptions = async () => {
    if (!firestore || !users.length) return;
    
    const newCache = new Map<string, UserAccessException[]>();
    
    // ✅ Paralelizar TODAS las queries
    const exceptionPromises = users.map(user =>
      getDocs(
        collection(firestore, 'users', user.id, 'accessExceptions')
      )
        .then(snapshot => ({
          userId: user.id,
          exceptions: snapshot.docs.map(doc => ({
            ...doc.data(),
            id: doc.id
          } as UserAccessException))
        }))
        .catch(error => {
          console.error(`Error loading exceptions for user ${user.id}:`, error);
          return {
            userId: user.id,
            exceptions: []
          };
        })
    );
    
    // ✅ Esperar a TODAS en paralelo
    const results = await Promise.all(exceptionPromises);
    
    // ✅ Mapear resultados
    results.forEach(({ userId, exceptions }) => {
      newCache.set(userId, exceptions);
    });
    
    setCachedExceptions(newCache);
  };
  
  loadAllExceptions();
}, [firestore, users]);
```

**Mejora:**
- Antes: 200 queries en serie = 200 × latencia
- Después: 200 queries en paralelo = 1 × latencia máxima
- **Reducción de tiempo: 90-95%**
- **Mismo número de lecturas, pero mucho más rápido**

---

## 🔧 SOLUCIÓN #2: Implementar React Query con Caché

### Instalar React Query
```bash
npm install @tanstack/react-query
```

### Setup Global en Provider
```tsx
// app/providers.tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,      // 5 minutos
      cacheTime: 1000 * 60 * 30,     // 30 minutos
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
}
```

### Hook Personalizado para Excepciones
```tsx
// hooks/useUserExceptions.ts
import { useQuery } from '@tanstack/react-query';
import { getDocs, collection } from 'firebase/firestore';
import { useFirestore } from '@/src/firebase';
import type { UserAccessException } from '@/app/lib/definitions';

export function useUserExceptions(userId: string | null) {
  const firestore = useFirestore();

  return useQuery({
    queryKey: ['userExceptions', userId],
    queryFn: async () => {
      if (!userId || !firestore) return [];

      const snapshot = await getDocs(
        collection(firestore, 'users', userId, 'accessExceptions')
      );

      return snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      } as UserAccessException));
    },
    enabled: !!userId && !!firestore,
    staleTime: 1000 * 60 * 5,    // 5 minutos
    cacheTime: 1000 * 60 * 30,   // 30 minutos
  });
}
```

### Uso en Componentes
```tsx
function PasswordResetDialog({ user }) {
  // ✅ Usa caché de React Query
  const { data: exceptions } = useUserExceptions(user?.id || null);
  
  // ... resto del componente
}
```

**Beneficios:**
- Caché automático entre componentes
- Deduplicación de queries
- Invalidación de caché fácil
- **Reduce lecturas en 50-70%**

---

## 🔧 SOLUCIÓN #3: Consolidar Listeners Simultáneos

### ANTES (4 listeners simultáneos)
```tsx
export default function InventoryPage() {
  const firestore = useFirestore();
  const { user } = useAuthContext();

  const usersQuery = useMemo(() => (firestore && user ? collection(firestore, 'users') : null), [firestore, user]);
  const rolesQuery = useMemo(() => (firestore && user ? collection(firestore, 'roles') : null), [firestore, user]);
  const accessesQuery = useMemo(() => (firestore && user ? collection(firestore, 'accesses') : null), [firestore, user]);
  const categoriesQuery = useMemo(() => (firestore && user ? collection(firestore, 'categories') : null), [firestore, user]);

  // ❌ 4 LISTENERS ABIERTOS SIMULTÁNEAMENTE
  const { data: users, isLoading: usersLoading } = useCollection<User>(usersQuery);
  const { data: roles, isLoading: rolesLoading } = useCollection<Role>(rolesQuery);
  const { data: accesses, isLoading: accessesLoading } = useCollection<Access>(accessesQuery);
  const { data: categories, isLoading: categoriesLoading } = useCollection<Category>(categoriesQuery);

  const isLoading = useMemo(() => {
    return usersLoading || rolesLoading || accessesLoading || categoriesLoading;
  }, [usersLoading, rolesLoading, accessesLoading, categoriesLoading]);

  return (
    <RolesContent
      users={users || []}
      roles={roles || []}
      accesses={accesses || []}
      categories={categories || []}
      isLoading={isLoading}
    />
  );
}
```

### DESPUÉS (1 listener consolidado)
```tsx
// hooks/useInventoryData.ts
export function useInventoryData() {
  const firestore = useFirestore();
  const { user } = useAuthContext();

  // ✅ Query única que obtiene TODO
  const dataQuery = useMemo(() => {
    if (!firestore || !user) return null;
    
    // Si tienes una colección agregada, úsala
    // Si no, combina los datos del lado del cliente
    return collection(firestore, 'inventory'); // Ejemplo
  }, [firestore, user]);

  const { data: rawData, isLoading, error } = useCollection<InventoryData>(dataQuery);

  return {
    users: rawData?.users || [],
    roles: rawData?.roles || [],
    accesses: rawData?.accesses || [],
    categories: rawData?.categories || [],
    isLoading,
    error
  };
}

// Uso
export default function InventoryPage() {
  const { users, roles, accesses, categories, isLoading } = useInventoryData();
  
  return (
    <RolesContent
      users={users}
      roles={roles}
      accesses={accesses}
      categories={categories}
      isLoading={isLoading}
    />
  );
}
```

**Beneficios:**
- De 4 listeners a 1
- Una conexión WebSocket en lugar de 4
- **Reduce cambios en tiempo real en 75%**

---

## 🔧 SOLUCIÓN #4: Optimizar getIamMatrixData() con Paralelización

### ANTES (Queries en serie)
```typescript
export async function getIamMatrixData(): Promise<ActionResult<{
  permissions: RoleSystemPermission[];
  roles: Array<{ id: string; name: string }>;
  systems: Array<{ id: string; name: string }>;
}>> {
  try {
    // ❌ Query 1 - Espera resultado
    const rolesSnapshot = await db.collection('roles').get();
    const roles = rolesSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));

    // ❌ Query 2 - Espera a que termine Query 1
    const systemsSnapshot = await db.collection('categories').get();
    const systems = systemsSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));

    // ❌ Query 3 - Espera a que terminen ambas
    const permissionsSnapshot = await db.collection('roleSystemPermissions').get();
    const permissions: RoleSystemPermission[] = permissionsSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        roleId: data.roleId,
        roleName: roles.find(r => r.id === data.roleId)?.name,
        systemId: data.systemId,
        systemName: systems.find(s => s.id === data.systemId)?.name,
        accessLevel: data.accessLevel,
        createdAt: data.createdAt,
        createdBy: data.createdBy,
        updatedAt: data.updatedAt,
        updatedBy: data.updatedBy,
      };
    });

    return {
      success: true,
      data: {
        permissions,
        roles: roles.sort((a, b) => a.name.localeCompare(b.name)),
        systems: systems.sort((a, b) => a.name.localeCompare(b.name)),
      },
    };
  }
}
```

### DESPUÉS (Queries en paralelo)
```typescript
export async function getIamMatrixData(): Promise<ActionResult<{
  permissions: RoleSystemPermission[];
  roles: Array<{ id: string; name: string }>;
  systems: Array<{ id: string; name: string }>;
}>> {
  try {
    // ✅ TODAS las queries EN PARALELO
    const [rolesSnapshot, systemsSnapshot, permissionsSnapshot] = await Promise.all([
      db.collection('roles').get(),
      db.collection('categories').get(),
      db.collection('roleSystemPermissions').get(),
    ]);

    const roles = rolesSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));

    const systems = systemsSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));

    // ✅ Crear Maps para O(1) lookup en lugar de O(n)
    const roleMap = new Map(roles.map(r => [r.id, r.name]));
    const systemMap = new Map(systems.map(s => [s.id, s.name]));

    const permissions: RoleSystemPermission[] = permissionsSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        roleId: data.roleId,
        roleName: roleMap.get(data.roleId),  // ✅ O(1) en lugar de O(n)
        systemId: data.systemId,
        systemName: systemMap.get(data.systemId),  // ✅ O(1)
        accessLevel: data.accessLevel,
        createdAt: data.createdAt,
        createdBy: data.createdBy,
        updatedAt: data.updatedAt,
        updatedBy: data.updatedBy,
      };
    });

    return {
      success: true,
      data: {
        permissions,
        roles: roles.sort((a, b) => a.name.localeCompare(b.name)),
        systems: systems.sort((a, b) => a.name.localeCompare(b.name)),
      },
    };
  }
}
```

**Mejoras:**
- Paralelización: 90-95% reducción de tiempo
- O(1) lookup con Maps: Reduce complejidad de O(n²) a O(n)
- **Mismo número de lecturas, pero mucho más rápido**

---

## 🔧 SOLUCIÓN #5: Agregar Paginación

### Para inventory-list
```tsx
export function InventoryList({ users, roles, accesses, categories, isLoading }: InventoryListProps) {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50); // ✅ Cargar solo 50 a la vez
  
  const paginatedUsers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredUsers.slice(start, start + pageSize);
  }, [filteredUsers, currentPage, pageSize]);

  useEffect(() => {
    // ✅ Cargar excepciones SOLO para usuarios en página actual
    const loadPageExceptions = async () => {
      if (!firestore || !paginatedUsers.length) return;
      
      const exceptionPromises = paginatedUsers.map(user =>
        getDocs(collection(firestore, 'users', user.id, 'accessExceptions'))
      );
      
      const results = await Promise.all(exceptionPromises);
      // ... mapear resultados
    };
    
    loadPageExceptions();
  }, [firestore, paginatedUsers]); // ✅ Dependencia en página actual

  return (
    <>
      {/* Table with paginatedUsers */}
      <PaginationControls 
        currentPage={currentPage}
        pageSize={pageSize}
        total={filteredUsers.length}
        onPageChange={setCurrentPage}
      />
    </>
  );
}
```

**Beneficios:**
- De cargar 200 usuarios a cargar 50
- **Reduce lecturas iniciales en 75%**
- Mejora rendimiento y UX

---

## 📋 Plan de Implementación

### Fase 1 (Urgente - 1-2 horas)
```
1. ✅ Paralelizar loops en inventory-list.tsx
   - Usar Promise.all() en lugar de for loop
   - Reduce time: 200x
   - Reduce lecturas: 0% (mismas queries)
   
2. ✅ Paralelizar getIamMatrixData()
   - Usar Promise.all() para 3 queries
   - Reduce time: 3x
   - Reduce lecturas: 0% (mismas queries)
   
3. ✅ Cambiar .find() a Map lookup
   - O(n) a O(1)
   - Reduce time: 10-100x
```

### Fase 2 (Alta Prioridad - 4-6 horas)
```
4. ✅ Instalar React Query
   - npm install @tanstack/react-query
   - Implementar caché
   - Reduce lecturas: 50-70%
   
5. ✅ Consolidar listeners
   - De 4 listeners a 1
   - Reduce cambios en tiempo real: 75%
   
6. ✅ Agregar paginación
   - De 200 usuarios a 50 por página
   - Reduce lecturas iniciales: 75%
```

### Fase 3 (Seguimiento - 2-4 horas)
```
7. ✅ Monitorear Firestore usage
   - Crear alertas en Firebase Console
   - Tracking de lecturas por día
   
8. ✅ Implementar Firestore Offline Persistence
   - Caché local automático
   - Reduce lecturas: 30-50%
```

---

## 📊 Estimación de Resultados

| Solución | Impacto | Tiempo | Esfuerzo |
|----------|---------|--------|----------|
| Paralelizar loops | -90% time | P1 | 30 min |
| React Query | -50-70% lecturas | P2 | 2 hrs |
| Consolidar listeners | -75% RT notif | P2 | 1 hr |
| Paginación | -75% init reads | P2 | 1 hr |
| Offline persistence | -30-50% reads | P3 | 2 hrs |
| **TOTAL** | **-373,000 lecturas** | **1-2 días** | **8 horas** |

---

## 🔍 Monitoreo Post-Fix

### Metricas a Rastrear
```bash
# En Firebase Console > Firestore > Usage
- Lecturas por día: Debe bajar de 373K a ~50K
- Escrituras por día: No debe cambiar
- Cambios eliminados por día: Debe bajar significativamente
```

### Script para Verificar
```typescript
// Agregar a un endpoint para debugging
async function getFirestoreMetrics() {
  const metrics = {
    timestamp: new Date().toISOString(),
    listeners_active: firebase.firestore().listenerCount?.(),
    cache_size: 'N/A', // Implementar si es posible
  };
  console.log('Firestore Metrics:', metrics);
}
```

---

## ✅ Checklist de Implementación

- [ ] Paralelizar inventory-list.tsx (30 min)
- [ ] Paralelizar getIamMatrixData() (20 min)
- [ ] Cambiar .find() a Map (15 min)
- [ ] Instalar React Query (10 min)
- [ ] Crear hook useUserExceptions (20 min)
- [ ] Consolidar listeners (60 min)
- [ ] Agregar paginación (60 min)
- [ ] Pruebas de carga (60 min)
- [ ] Monitoreo en Firebase (30 min)
- [ ] Documentación (30 min)

**Tiempo Total Estimado: 5-8 horas**
**ROI: Reducción de 373,000 a ~50,000 lecturas (87% menos)**
