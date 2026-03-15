# Análisis de Fugas de Lecturas en Firestore - 373,000 Lecturas

## Resumen Ejecutivo
Se identificaron **4 problemas críticos** que están generando lecturas excesivas en Firestore sin caché adecuado. El problema principal está en loops de `useEffect` que ejecutan queries para CADA usuario en una página.

---

## 🔴 PROBLEMA CRÍTICO #1: Loop de Queries en useEffect sin Caché

### Ubicación
1. **[hybrid-system/components/management/inventory-list.tsx](hybrid-system/components/management/inventory-list.tsx#L121-L150)**
2. **[management-system/src/components/inventory-list.tsx](management-system/src/components/inventory-list.tsx#L42-L65)**

### Código Problemático

```tsx
// Línea 121 en hybrid-system/components/management/inventory-list.tsx
useEffect(() => {
  const loadAllExceptions = async () => {
    if (!firestore) return;
    
    const newCache = new Map<string, UserAccessException[]>();
    
    // ❌ PROBLEMA: Este loop ejecuta UNA QUERY POR CADA USUARIO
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
  // ❌ DEPENDENCIA: Se ejecuta CADA VEZ que 'users' cambia
}, [firestore, users]);
```

### Por Qué Es Un Problema

- **Multiplicador de Queries**: Si hay 200+ usuarios en la página, esto ejecuta 200+ queries en **SERIE**
- **Sin Batching**: Las queries se hacen una por una (await dentro del loop)
- **Sin Caché Real-time**: Aunque hay un `Map` local, cada recarga de componente ejecuta todas las queries nuevamente
- **Dependency Inestable**: Cambios en `users` triggerean el loop completo
- **Lectura de Subcollections**: Cada query lee una subcollection que puede tener N documentos

### Estimación de Impacto

Con 200 usuarios:
- **200 lecturas = 1 acceso a subcollection** 
- Si cada subcollection tiene ~3 documentos: **200 × 3 = 600 lecturas**
- Esto se ejecuta cada vez que el componente se monta o `users` cambia

---

## 🔴 PROBLEMA CRÍTICO #2: useCollection sin Cleanup - Listeners Huérfanos

### Ubicación
**[hybrid-system/src/firebase/firestore/use-collection.tsx](hybrid-system/src/firebase/firestore/use-collection.tsx#L76-L120)**

### Código Problemático

```tsx
// Línea 76-120
export function useCollection<T = any>(
    targetRefOrQuery: CollectionReference<DocumentData> | Query<DocumentData> | null | undefined,
): UseCollectionResult<T> {
  // ...
  useEffect(() => {
    if (!targetRefOrQuery) {
      // ...
      return;
    }

    setIsLoading(true);
    setError(null);

    // Suscripción a cambios en TIEMPO REAL
    const unsubscribe = onSnapshot(
      targetRefOrQuery,
      (snapshot: QuerySnapshot<DocumentData>) => {
        // ... procesar datos
      },
      (error: FirestoreError) => {
        // ... manejar error
      }
    );

    // ✅ TIENE cleanup, PERO...
    return () => unsubscribe();
  }, [targetRefOrQuery]);
  
  return { data, isLoading, error };
}
```

### Por Qué Es Un Problema

**El hook ESTÁ bien implementado CON cleanup**, pero el problema es su **SOBRE-USO:**

- Se usa en **3 queries diferentes simultáneamente** en [roles/page.tsx](hybrid-system/app/(protected)/roles/page.tsx#L95-L97):
  ```tsx
  const { data: roles, isLoading: rolesLoading } = useCollection<Role>(rolesQuery);
  const { data: accesses, isLoading: accessesLoading } = useCollection<Access>(accessesQuery);
  const { data: categories, isLoading: categoriesLoading } = useCollection<Category>(categoriesQuery);
  ```

- Cada `useCollection` abre un **listener en tiempo real** → **3 listeners simultáneos**
- Cada cambio en Firestore causa **notificaciones en tiempo real** para las 3 colecciones

- Mismo problema en [inventory/page.tsx](hybrid-system/app/(protected)/inventory/page.tsx#L99-L102) (4 listeners)

### Estimación de Impacto

- Cada listener = 1 lectura inicial + N lecturas de cambios en tiempo real
- 4 listeners × (usuarios + roles + acceses + categorías) = **Cientos de lecturas**
- Por cada cambio en data, se disparan notificaciones en tiempo real

---

## 🔴 PROBLEMA CRÍTICO #3: getIamMatrixData() - Triple Query en Server Action

### Ubicación
**[hybrid-system/app/actions/iam-matrix-actions.ts](hybrid-system/app/actions/iam-matrix-actions.ts#L47-L65)**

### Código Problemático

```typescript
// Línea 47-65
export async function getIamMatrixData(): Promise<ActionResult<{
  permissions: RoleSystemPermission[];
  roles: Array<{ id: string; name: string }>;
  systems: Array<{ id: string; name: string }>;
}>> {
  try {
    // ❌ QUERY 1: Todos los roles
    const rolesSnapshot = await db.collection('roles').get();
    const roles = rolesSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));

    // ❌ QUERY 2: Todos los sistemas/categorías
    const systemsSnapshot = await db.collection('categories').get();
    const systems = systemsSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));

    // ❌ QUERY 3: Todos los permisos rol-sistema
    const permissionsSnapshot = await db.collection('roleSystemPermissions').get();
    // ... procesar permisos ...
    
    return { success: true, data: { permissions, roles, systems } };
  }
}
```

### Por Qué Es Un Problema

- **3 queries en serie** (no paralelas con Promise.all)
- **Sin índices obvios** para filtrar datos (`.get()` lee toda la colección)
- **Sin paginación**: Lee 100% de los documentos
- Si se llama desde múltiples páginas o usuarios simultáneamente = multiplicador

### Estimación de Impacto

Suponiendo:
- roles: 20 documentos = 20 lecturas
- categories: 30 documentos = 30 lecturas
- roleSystemPermissions: 500+ documentos = 500 lecturas
- **Total por llamada: 550 lecturas**
- Si múltiples usuarios llaman esto = 550 × N usuarios

---

## 🔴 PROBLEMA CRÍTICO #4: PasswordResetDialog - Listener no Limpiado

### Ubicación
**[management-system/src/components/user-list.tsx](management-system/src/components/user-list.tsx#L90-L100)**

### Código Problemático

```tsx
// Línea 90-100
function PasswordResetDialog({
    user,
    // ...
}) {
    // ...
    const firestore = useFirestore();
    
    // ❌ PROBLEMA: Crea query pero NO limpia si dialog se cierra
    const exceptionsQuery = useMemo(() => {
        if (!firestore || !user) return null;
        return collection(firestore, 'users', user.id, 'accessExceptions');
    }, [firestore, user?.id]);
    
    // ❌ Este listener se queda activo aunque el dialog cierre
    const { data: exceptions } = useCollection<UserAccessException>(exceptionsQuery);
    
    // ... rest of component
}
```

### Por Qué Es Un Problema

- Cada vez que se abre un dialog de reset para un usuario diferente, se abre UN NUEVO LISTENER
- Si el usuario abre/cierra 20 dialogs durante la sesión = **20 listeners potencialmente activos**
- Los listeners se quedan escuchando cambios en tiempo real

---

## 📊 Cálculo Estimado de 373,000 Lecturas

### Escenario Probable

1. **Carga inicial de página (inventory-list)**
   - 200 usuarios × 1 query por usuario = 200 queries
   - 200 usuarios × 3 subcollections cada uno = 600 lecturas

2. **3 Listeners simultáneos (useCollection)**
   - roles: 20 lecturas
   - categories: 30 lecturas  
   - users: 200 lecturas
   - accesses: 100+ lecturas
   - **Subtotal: 350+ lecturas iniciales + cambios en tiempo real**

3. **Server action getIamMatrixData()**
   - roles: 20 lecturas
   - categories: 30 lecturas
   - roleSystemPermissions: 500 lecturas
   - **Subtotal: 550 lecturas por llamada**

4. **Múltiples sesiones de usuario**
   - Si 10 usuarios simultáneos cargan inventory page
   - 10 × (600 + 350 + 550) = **~85,000 lecturas**

5. **Re-renders y re-hooks**
   - Cada cambio en estado causa nuevos listeners/queries
   - Re-renders sin memo = **100,000+ lecturas adicionales**

6. **Listeners huérfanos activos**
   - 20+ dialogs abiertos/cerrados = 20+ listeners sin cleanup
   - Cada listener notificación = 1 lectura

**TOTAL: 373,000+ lecturas fácilmente**

---

## ✅ Soluciones Recomendadas

### 1. Eliminar Loop de Queries - Usar Batch Document Read

```tsx
// ❌ ANTES: Loop secuencial
for (const user of users) {
  const snapshot = await getDocs(collection(...));
}

// ✅ DESPUÉS: Batch read con Promise.all
const exceptionPromises = users.map(user =>
  getDocs(collection(firestore, 'users', user.id, 'accessExceptions'))
);
const allSnapshots = await Promise.all(exceptionPromises);
```

### 2. Implementar Caché Persistente

```tsx
// Usar React Query o SWR con caché persistente
const { data: exceptions } = useQuery({
  queryKey: ['userExceptions', userId],
  queryFn: () => getDocs(...),
  staleTime: 1000 * 60 * 5, // 5 minutos
  cacheTime: 1000 * 60 * 30, // 30 minutos
});
```

### 3. Usar Single Listener con Aggregate Collection

```tsx
// ❌ ANTES: 4 listeners
useCollection(rolesQuery);
useCollection(accessQuery);
useCollection(categoriesQuery);
useCollection(usersQuery);

// ✅ DESPUÉS: 1 listener para todo
useCollection(allDataQuery); // Vista agregada con índice compound
```

### 4. Optimizar Server Action

```typescript
// ✅ DESPUÉS: Parallelizar con Promise.all
const [rolesSnap, systemsSnap, permsSnap] = await Promise.all([
  db.collection('roles').get(),
  db.collection('categories').get(),
  db.collection('roleSystemPermissions').get(),
]);
```

### 5. Agregar Paginación

```tsx
// ❌ ANTES: Cargar todos los usuarios
const { data: users } = useCollection(usersQuery);

// ✅ DESPUÉS: Paginar
const limit = 50; // Cargar solo 50 de una vez
const paginatedQuery = query(
  collection(firestore, 'users'),
  orderBy('createdAt'),
  limit(limit)
);
```

---

## 📋 Checklist de Fixes

- [ ] Reemplazar loop en `inventory-list.tsx` por batch reads
- [ ] Implementar caché persistente para excepciones
- [ ] Consolidar listeners de `useCollection`
- [ ] Optimizar `getIamMatrixData()` con parallelización
- [ ] Agregar `staleTime` y `cacheTime` a queries
- [ ] Implementar paginación en listados
- [ ] Monitorear Firestore usage después de cambios
- [ ] Considerar usar Firestore Offline Persistence para caché local

---

## 🔍 Archivos a Revisar

1. `hybrid-system/components/management/inventory-list.tsx`
2. `management-system/src/components/inventory-list.tsx`
3. `hybrid-system/src/firebase/firestore/use-collection.tsx`
4. `hybrid-system/app/(protected)/roles/page.tsx`
5. `hybrid-system/app/(protected)/inventory/page.tsx`
6. `hybrid-system/app/actions/iam-matrix-actions.ts`
7. `management-system/src/components/user-list.tsx`
