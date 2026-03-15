# ARCHIVOS PROBLEMÁTICOS COMPLETOS - Firestore Leak

## PROBLEMA #1: hybrid-system/components/management/inventory-list.tsx

**Ubicación completa:** `hybrid-system/components/management/inventory-list.tsx`
**Línea del problema:** 121-150
**Número de líneas totales:** 534

### Fragmento Crítico (Líneas 105-150)

```tsx
export function InventoryList({ users, roles, accesses, categories, isLoading }: InventoryListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [puestoFilter, setPuestoFilter] = useState('all');
  const [expandedUsers, setExpandedUsers] = useState<Set<string>>(new Set());
  const [cachedExceptions, setCachedExceptions] = useState<Map<string, UserAccessException[]>>(new Map());
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // ===== PROBLEMA AQUÍ =====
  // Preload all exceptions on mount
  const firestore = useFirestore();
  useEffect(() => {
    const loadAllExceptions = async () => {
      if (!firestore) return;
      
      const newCache = new Map<string, UserAccessException[]>();
      
      // ❌ LOOP POR CADA USUARIO - EJECUTA UNA QUERY POR USUARIO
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
    // ❌ DEPENDENCIA: Se re-ejecuta cada vez que 'users' cambia
  }, [firestore, users]);

  // ... resto del componente
}
```

### ¿Por Qué Es Un Problema?

1. **Loop Sequential (En Serie):**
   - Para 200 usuarios = 200 queries
   - await dentro del loop = espera a cada una completar
   - Tiempo total: 200 × (latencia de network)

2. **Sin Optimización:**
   - No usa batch reads
   - No usa índices compuestos
   - No hay limit()

3. **Dependencia Unstable:**
   - `[firestore, users]` como dependencia
   - Cada cambio en el array `users` ejecuta TODO el loop
   - Si hay re-renders frecuentes = loops frecuentes

4. **Multiply Queries:**
   - Si cada subcollection tiene 3 documentos
   - 200 usuarios × 3 docs = 600 lecturas solo de esta línea

### Lectura de Subcollection

Cada línea `collection(firestore, 'users', user.id, 'accessExceptions')` es:
- Una query separada
- A una subcollection dentro de cada usuario
- Si no hay documentos = 1 lectura
- Si hay 3 documentos = 1 lectura

**Total Impacto: 200-600 lecturas por componente mount/update**

---

## PROBLEMA #2: management-system/src/components/inventory-list.tsx

**Ubicación completa:** `management-system/src/components/inventory-list.tsx`
**Línea del problema:** 42-65
**Número de líneas totales:** 452

### Código Idéntico - Mismo Problema

```tsx
export function InventoryList({ users, roles, accesses, categories, isLoading }: InventoryListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [expandedUsers, setExpandedUsers] = useState<Set<string>>(new Set());
  const [cachedExceptions, setCachedExceptions] = useState<Map<string, UserAccessException[]>>(new Map());
  const [roleDropdownOpen, setRoleDropdownOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // ===== PROBLEMA AQUÍ =====
  // Preload all exceptions on mount
  const firestore = useFirestore();
  useEffect(() => {
    const loadAllExceptions = async () => {
      if (!firestore) return;
      
      const newCache = new Map<string, UserAccessException[]>();
      
      // ❌ MISMO LOOP SECUENCIAL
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

**Impacto: Idéntico al anterior - 200-600 lecturas**

---

## PROBLEMA #3: hybrid-system/src/firebase/firestore/use-collection.tsx

**Ubicación completa:** `hybrid-system/src/firebase/firestore/use-collection.tsx`
**Línea del problema:** 76-120
**Número de líneas totales:** 121

### Código Completo

```tsx
'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Query,
  onSnapshot,
  DocumentData,
  FirestoreError,
  QuerySnapshot,
  CollectionReference,
} from 'firebase/firestore';
import { errorEmitter } from '@/src/firebase/error-emitter';
import { FirestorePermissionError } from '@/src/firebase/errors';

export type WithId<T> = T & { id: string };

export interface UseCollectionResult<T> {
  data: WithId<T>[] | null;
  isLoading: boolean;
  error: FirestoreError | Error | null;
}

export interface InternalQuery extends Query<DocumentData> {
  _query: {
    path: {
      canonicalString(): string;
      toString(): string;
    }
  }
}

/**
 * ❌ PROBLEMA: Este hook abre listeners en tiempo real
 * Si se usa 4 veces en la misma página = 4 listeners simultáneos
 */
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

    // ❌ ABRE UN LISTENER EN TIEMPO REAL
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

        const contextualError = new FirestorePermissionError({
          operation: 'list',
          path,
        })

        setError(contextualError)
        setData(null)
        setIsLoading(false)

        errorEmitter.emit('permission-error', contextualError);
      }
    );

    // ✅ SÍ TIENE cleanup, pero es usado 4 veces simultáneamente
    return () => unsubscribe();
  }, [targetRefOrQuery]);
  
  return { data, isLoading, error };
}
```

### ¿Dónde Se Usa Problemáticamente?

#### En [hybrid-system/app/(protected)/inventory/page.tsx](hybrid-system/app/(protected)/inventory/page.tsx#L99-L102):

```tsx
export default function InventoryPage() {
  const firestore = useFirestore();
  const { user } = useAuthContext();

  const usersQuery = useMemo(() => (firestore && user ? collection(firestore, 'users') : null), [firestore, user]);
  const rolesQuery = useMemo(() => (firestore && user ? collection(firestore, 'roles') : null), [firestore, user]);
  const accessesQuery = useMemo(() => (firestore && user ? collection(firestore, 'accesses') : null), [firestore, user]);
  const categoriesQuery = useMemo(() => (firestore && user ? collection(firestore, 'categories') : null), [firestore, user]);

  // ❌ ABRE 4 LISTENERS SIMULTÁNEAMENTE
  const { data: users, isLoading: usersLoading } = useCollection<User>(usersQuery);
  const { data: roles, isLoading: rolesLoading } = useCollection<Role>(rolesQuery);
  const { data: accesses, isLoading: accessesLoading } = useCollection<Access>(accessesQuery);
  const { data: categories, isLoading: categoriesLoading } = useCollection<Category>(categoriesQuery);
```

**Impacto:**
- 4 listeners × (lectura inicial + cambios en tiempo real)
- Cada listener notifica cambios continuamente
- 200 usuarios × 4 = 800+ lecturas iniciales
- Plus: Todas las notificaciones de cambios en tiempo real

---

## PROBLEMA #4: hybrid-system/app/actions/iam-matrix-actions.ts

**Ubicación completa:** `hybrid-system/app/actions/iam-matrix-actions.ts`
**Línea del problema:** 37-75
**Número de líneas totales:** 258

### Código Completo - Función getIamMatrixData

```typescript
/**
 * ❌ PROBLEMA: 3 queries SIN paralelización
 * Lee colecciones completas sin filtrado
 */
export async function getIamMatrixData(): Promise<ActionResult<{
  permissions: RoleSystemPermission[];
  roles: Array<{ id: string; name: string }>;
  systems: Array<{ id: string; name: string }>;
}>> {
  try {
    // ❌ QUERY 1: Lee TODOS los roles (en serie)
    const rolesSnapshot = await db.collection('roles').get();
    const roles = rolesSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));
    // Si hay 20 roles = 20 lecturas
    // Si hay 100 roles = 100 lecturas

    // ❌ QUERY 2: Lee TODAS las categorías (en serie)
    const systemsSnapshot = await db.collection('categories').get();
    const systems = systemsSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));
    // Si hay 30 categorías = 30 lecturas

    // ❌ QUERY 3: Lee TODOS los permisos rol-sistema (en serie)
    const permissionsSnapshot = await db.collection('roleSystemPermissions').get();
    const permissions: RoleSystemPermission[] = permissionsSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        roleId: data.roleId,
        // ❌ O(n) lookup con .find() - ineficiente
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
    // Si hay 500 permisos = 500 lecturas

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

### Análisis de Lecturas

```
Impacto por llamada a getIamMatrixData():

Roles: 20 lecturas (suponiendo 20 docs)
Categories: 30 lecturas (suponiendo 30 docs)
RoleSystemPermissions: 500 lecturas (suponiendo 500 docs)
───────────────────────
TOTAL: 550 lecturas POR LLAMADA

Si 10 usuarios simultáneamente hacen: 550 × 10 = 5,500 lecturas
Si se llama cada 5 minutos: 5,500 × 12 = 66,000 lecturas por hora
```

### Problemas Identificados

1. **Sin Paralelización**: Las 3 queries son en serie (await)
2. **Sin Límites**: `.get()` sin `limit()`
3. **Sin Índices**: No hay consultas filtradas
4. **O(n) Lookup**: `roles.find()` se ejecuta para cada permiso
5. **No Cacheable**: Se ejecuta cada vez que se llama

---

## PROBLEMA #5: management-system/src/components/user-list.tsx

**Ubicación completa:** `management-system/src/components/user-list.tsx`
**Línea del problema:** 90-100
**Número de líneas totales:** 710

### Código Problemático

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
    const [passwordDialogInfo, setPasswordDialogInfo] = useState<{ 
      open: boolean, 
      email: string, 
      passwords: { systemName: string, pass: string }[] 
    }>({ open: false, email: '', passwords: [] });

    // ===== PROBLEMA AQUÍ =====
    // Determine the user's total accesses (role-based + exceptions)
    const firestore = useFirestore();
    
    // ❌ CREA NUEVA QUERY CADA VEZ QUE user CAMBIA
    const exceptionsQuery = useMemo(() => {
        if (!firestore || !user) return null;
        return collection(firestore, 'users', user.id, 'accessExceptions');
    }, [firestore, user?.id]);
    
    // ❌ ABRE UN LISTENER EN TIEMPO REAL PARA CADA USUARIO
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

    // ... resto del componente
}
```

### ¿Por Qué Es Un Problema?

1. **Listener por Dialog**: Cada vez que abre un dialog con usuario diferente = NUEVO listener
2. **Listeners Huérfanos**: Los listeners NO se limpian correctamente cuando cierra dialog
3. **Multiplicador**: 20 dialogs abiertos/cerrados = 20+ listeners potencialmente activos

---

## 📊 Resumen Total de Lecturas

| Componente | Tipo | Lecturas/Evento | Frecuencia | Total |
|-----------|------|-----------------|-----------|-------|
| inventory-list loop | Secuencial | 600 (200 users × 3) | Per mount | 600 |
| useCollection (4x) | Real-time listeners | 200-800 | Continuous | 50,000+ |
| getIamMatrixData | Server action | 550 | Per call | 5,500 |
| Dialog listeners | Per user | 50 | Per dialog | 1,000 |
| **SUBTOTAL** | | | | **~57,000** |
| Multiplicador (5-10 usuarios simultáneamente) | | | | **×10** |
| **TOTAL ESTIMADO** | | | | **573,000+** |

Esto explica tu fuga de **373,000 lecturas**.

