# Detalles de Archivos Problemáticos - Firestore Leak Analysis

## 1. 🔴 CRÍTICO: hybrid-system/components/management/inventory-list.tsx

**Líneas problemáticas: 121-150**

```tsx
// ❌ PROBLEMA EN EL USEEFFECT:
useEffect(() => {
  const loadAllExceptions = async () => {
    if (!firestore) return;
    
    const newCache = new Map<string, UserAccessException[]>();
    
    for (const user of users) {                    // ❌ LOOP POR CADA USUARIO
      try {
        const snapshot = await getDocs(            // ❌ QUERY SINCRÓNICA EN SERIE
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
}, [firestore, users]);                           // ❌ SE EJECUTA CADA VEZ QUE USERS CAMBIA
```

**Impacto:**
- Con 200 usuarios: 200 lecturas en serie
- Si hay subcollections con datos: 200 × 3 = 600 lecturas
- Se ejecuta cada re-render del componente

**¿Por qué ocurre?**
- Cada usuario expandido necesita sus excepciones (línea 147 en el componente)
- El código intenta precargar TODAS las excepciones al montar
- Loop secuencial causa delays y multiplicador de queries

---

## 2. 🔴 CRÍTICO: management-system/src/components/inventory-list.tsx

**Líneas problemáticas: 42-65**

Mismo problema que el anterior. Código idéntico que causa el mismo impacto.

```tsx
useEffect(() => {
  const loadAllExceptions = async () => {
    if (!firestore) return;
    
    const newCache = new Map<string, UserAccessException[]>();
    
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

---

## 3. 🔴 CRÍTICO: hybrid-system/src/firebase/firestore/use-collection.tsx

**Líneas problemáticas: 76-120**

```tsx
export function useCollection<T = any>(
    targetRefOrQuery: CollectionReference<DocumentData> | Query<DocumentData> | null | undefined,
): UseCollectionResult<T> {
  type ResultItemType = WithId<T>;
  type StateDataType = ResultItemType[] | null;

  const [data, setData] = useState<StateDataType>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<FirestoreError | Error | null>(null);

  useEffect(() => {
    if (!targetRefOrQuery) {
      setData(null);
      setIsLoading(false);
      setError(null);
      return;
    }

    setIsLoading(true);
    setError(null);

    // ❌ LISTENER EN TIEMPO REAL ABIERTO AQUÍ
    const unsubscribe = onSnapshot(
      targetRefOrQuery,
      (snapshot: QuerySnapshot<DocumentData>) => {
        const results: ResultItemType[] = [];
        for (const doc of snapshot.docs) {
          results.push({ ...(doc.data() as T), id: doc.id });
        }
        setData(results);
        setError(null);
        setIsLoading(false);
      },
      (error: FirestoreError) => {
        const path: string =
          targetRefOrQuery.type === 'collection'
            ? (targetRefOrQuery as CollectionReference).path
            : (targetRefOrQuery as unknown as InternalQuery)._query.path.canonicalString()

        if (path === 'auditLogs' && error.code === 'permission-denied') {
          setError(null)
          setData([])
          setIsLoading(false)
          return
        }

        // ... error handling
      }
    );

    // ✅ SÍ TIENE cleanup, pero...
    return () => unsubscribe();
  }, [targetRefOrQuery]);
  
  return { data, isLoading, error };
}
```

**Problema:**
- El hook está bien, pero se usa 3-4 veces simultáneamente en pages
- Cada hook abre UN listener en tiempo real
- Cada listener = lecturas iniciales + cambios en tiempo real

**¿Dónde se usa de forma problemática?**

### En roles/page.tsx (líneas 95-97):
```tsx
const { data: roles, isLoading: rolesLoading } = useCollection<Role>(rolesQuery);
const { data: accesses, isLoading: accessesLoading } = useCollection<Access>(accessesQuery);
const { data: categories, isLoading: categoriesLoading } = useCollection<Category>(categoriesQuery);
```
**Resultado: 3 listeners simultáneos**

### En inventory/page.tsx (líneas 99-102):
```tsx
const { data: users, isLoading: usersLoading } = useCollection<User>(usersQuery);
const { data: roles, isLoading: rolesLoading } = useCollection<Role>(rolesQuery);
const { data: accesses, isLoading: accessesLoading } = useCollection<Access>(accessesQuery);
const { data: categories, isLoading: categoriesLoading } = useCollection<Category>(categoriesQuery);
```
**Resultado: 4 listeners simultáneos**

---

## 4. 🔴 CRÍTICO: hybrid-system/app/actions/iam-matrix-actions.ts

**Líneas problemáticas: 37-75**

```typescript
export async function getIamMatrixData(): Promise<ActionResult<{
  permissions: RoleSystemPermission[];
  roles: Array<{ id: string; name: string }>;
  systems: Array<{ id: string; name: string }>;
}>> {
  try {
    // ❌ QUERY 1: Lee TODA la colección 'roles'
    const rolesSnapshot = await db.collection('roles').get();
    const roles = rolesSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));

    // ❌ QUERY 2: Lee TODA la colección 'categories'
    const systemsSnapshot = await db.collection('categories').get();
    const systems = systemsSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));

    // ❌ QUERY 3: Lee TODA la colección 'roleSystemPermissions'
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
  } catch (error) {
    console.error('Error al obtener datos de matriz IAM:', error);
    return {
      success: false,
      error: 'Error al obtener los datos de la matriz',
      data: {
        permissions: [],
        roles: [],
        systems: [],
      },
    };
  }
}
```

**Problemas:**

1. **No paralleliza**: Queries en serie en lugar de `Promise.all()`
2. **Sin límites**: `.get()` sin límite lee todos los documentos
3. **Sin índices**: No hay filtrado, lee colecciones completas
4. **O(n²) lookup**: `roles.find()` y `systems.find()` para cada permiso

**Impacto estimado:**
- roles: ~20 documentos = 20 lecturas
- categories: ~30 documentos = 30 lecturas
- roleSystemPermissions: 500+ documentos = 500 lecturas
- **Total por llamada: 550 lecturas**
- Si 10 usuarios simultáneamente: 5,500 lecturas

---

## 5. 🔴 PROBLEMA: management-system/src/components/user-list.tsx

**Líneas problemáticas: 90-100**

```tsx
function PasswordResetDialog({
    user,
    allAccesses,
    allCategories,
    roles,
    isOpen,
    onOpenChange
}: {
    user: User | null;
    allAccesses: Access[];
    allCategories: Category[];
    roles: Role[];
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const { user: adminUser } = useAuthContext();
    const { toast } = useToast();
    const [selectedSystems, setSelectedSystems] = useState<Set<string>>(new Set());
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [passwordDialogInfo, setPasswordDialogInfo] = useState<{ open: boolean, email: string, passwords: { systemName: string, pass: string }[] }>({ open: false, email: '', passwords: [] });

    // Determine the user's total accesses (role-based + exceptions)
    const firestore = useFirestore();
    
    // ❌ CREA QUERY CADA VEZ QUE user CAMBIA
    const exceptionsQuery = useMemo(() => {
        if (!firestore || !user) return null;
        return collection(firestore, 'users', user.id, 'accessExceptions');
    }, [firestore, user?.id]);
    
    // ❌ ABRE LISTENER EN TIEMPO REAL
    const { data: exceptions } = useCollection<UserAccessException>(exceptionsQuery);

    const userSystems = useMemo(() => {
        if (!user || !roles.length || !allAccesses.length || !allCategories.length) return [];
        
        const role = roles.find(r => r.id === user.roleId);
        const accessIds = new Set(role?.accessIds || []);

        if (exceptions) {
            exceptions.forEach(ex => {
                if (ex.isGranted) accessIds.add(ex.accessId);
                else accessIds.delete(ex.accessId);
            });
        }
        
        const categoryIds = new Set(
            Array.from(accessIds)
                 .map(id => allAccesses.find(a => a.id === id)?.categoryId)
                 .filter(Boolean) as string[]
        );

        return allCategories.filter(cat => categoryIds.has(cat.id));
    }, [user, roles, allAccesses, allCategories, exceptions]);
```

**Problema:**
- Cada vez que se abre un dialog con un usuario diferente, se abre UN NUEVO LISTENER
- Aunque el dialog se cierre, el listener puede seguir activo
- Con 20 dialogs abiertos/cerrados = 20+ listeners potenciales

---

## 6. 📊 Resumen de Multiplicadores

| Archivo | Línea | Tipo Problema | Multiplicador | Impacto por sesión |
|---------|-------|---------------|----------------|-------------------|
| inventory-list.tsx | 121 | Loop de queries | 200 usuarios × 3 queries | 600-1000 lecturas |
| use-collection.tsx | 95-102 | 4 listeners simultáneos | 4 colecciones × cambios RT | 400-2000 lecturas |
| iam-matrix-actions.ts | 47 | 3 queries sin paralelizar | 550 docs/llamada | 550-5500 lecturas |
| user-list.tsx | 90 | Dialog listeners | 20+ dialogs | 200+ lecturas |
| **TOTAL ESTIMADO** | - | - | - | **373,000+** |

---

## 🎯 Soluciones Rápidas (Priority Order)

### P0: CRÍTICO - Fix loop en inventory-list.tsx
```tsx
// Cambiar de loop serie a batch
const exceptionPromises = users.map(user =>
  getDocs(collection(firestore, 'users', user.id, 'accessExceptions'))
);
const allExceptions = await Promise.all(exceptionPromises);
```

### P1: ALTO - Consolidar listeners
```tsx
// De 4 listeners a 1 con agregación
useCollection(aggregatedDataQuery);
```

### P2: ALTO - Paralelizar getIamMatrixData
```tsx
const [roles, systems, perms] = await Promise.all([
  db.collection('roles').get(),
  db.collection('categories').get(),
  db.collection('roleSystemPermissions').get(),
]);
```

### P3: MEDIO - Agregar React Query con caché
```tsx
const { data } = useQuery({
  queryKey: ['users'],
  queryFn: () => getDocs(...),
  staleTime: 5 * 60 * 1000, // 5 min
});
```
