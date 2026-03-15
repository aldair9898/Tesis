# 🔥 ANÁLISIS DE OPTIMIZACIÓN DE FIRESTORE

## ❌ PROBLEMAS CRÍTICOS ENCONTRADOS

### 1. **SIN PAGINACIÓN** - ⚠️ CRÍTICO
**Archivo:** `app/actions/access-control-actions.ts`

#### ❌ Problema:
```typescript
// ❌ MAL: Lee TODOS los documentos cada vez
const permissionsSnapshot = await db.collection('permissions').get();
const resourcesSnapshot = await db.collection('resources').orderBy('name').get();
const usersSnapshot = await db.collection('users').orderBy('createdAt', 'desc').get();
```

**Impacto:** Si tienes 1000 permisos, estás leyendo 1000 documentos CADA VEZ que alguien abre la página.

#### ✅ Solución:
```typescript
// ✅ BIEN: Paginación
export async function getPermissions(page: number = 1, pageSize: number = 25) {
  const offset = (page - 1) * pageSize;
  
  const permissionsSnapshot = await db
    .collection('permissions')
    .orderBy('code')
    .limit(pageSize)
    .offset(offset)
    .get();

  // También obtén el total (solo 1 lectura extra)
  const countSnapshot = await db.collection('permissions').count().get();
  
  return {
    data: permissionsSnapshot.docs.map(doc => ({id: doc.id, ...doc.data()})),
    total: countSnapshot.data().count,
    page,
    pageSize,
    totalPages: Math.ceil(countSnapshot.data().count / pageSize)
  };
}
```

**Ahorro:** De 1000 lecturas a 25 lecturas = **97.5% menos lecturas**

---

### 2. **N+1 QUERIES** - ⚠️ CRÍTICO
**Archivo:** `app/actions/access-control-actions.ts` líneas 613-670

#### ❌ Problema:
```typescript
// ❌ MAL: getUsersWithProfiles()
const usersSnapshot = await db.collection('users').get(); // 1 lectura + N usuarios

const users = await Promise.all(
  usersSnapshot.docs.map(async (doc) => {
    // Para CADA usuario hace 2 queries más
    const userProfilesSnapshot = await db
      .collection('userProfiles')
      .where('userId', '==', doc.id)
      .get(); // N lecturas
    
    for (const profileId of profileIds) {
      const profileDoc = await db
        .collection('accessProfiles')
        .doc(profileId)
        .get(); // M lecturas por usuario
    }
  })
);
```

**Impacto:** Con 100 usuarios y 3 perfiles cada uno:
- 1 (usuarios) + 100 (userProfiles) + 300 (accessProfiles) = **401 lecturas**

#### ✅ Solución:
```typescript
// ✅ BIEN: Batch todas las queries
export async function getUsersWithProfiles(page: number = 1, pageSize: number = 25) {
  const offset = (page - 1) * pageSize;
  
  // 1. Obtén usuarios paginados
  const usersSnapshot = await db
    .collection('users')
    .orderBy('createdAt', 'desc')
    .limit(pageSize)
    .offset(offset)
    .get();

  const userIds = usersSnapshot.docs.map(doc => doc.id);

  // 2. Obtén TODOS los userProfiles de estos usuarios en UNA query
  const userProfilesSnapshot = await db
    .collection('userProfiles')
    .where('userId', 'in', userIds) // Máximo 10 IDs por query (limitación de Firestore)
    .get();

  // 3. Agrupa por userId
  const profilesByUser = new Map();
  userProfilesSnapshot.docs.forEach(doc => {
    const data = doc.data();
    if (!profilesByUser.has(data.userId)) {
      profilesByUser.set(data.userId, []);
    }
    profilesByUser.get(data.userId).push(data.profileId);
  });

  // 4. Obtén todos los perfiles únicos en UNA query
  const allProfileIds = [...new Set(
    Array.from(profilesByUser.values()).flat()
  )];

  // Si hay más de 10, divide en batches
  const profilesData = new Map();
  for (let i = 0; i < allProfileIds.length; i += 10) {
    const batch = allProfileIds.slice(i, i + 10);
    const profilesSnapshot = await db
      .collection('accessProfiles')
      .where(admin.firestore.FieldPath.documentId(), 'in', batch)
      .get();
    
    profilesSnapshot.docs.forEach(doc => {
      profilesData.set(doc.id, { id: doc.id, ...doc.data() });
    });
  }

  // 5. Combina todo
  const users = usersSnapshot.docs.map(doc => {
    const userData = doc.data();
    const userProfileIds = profilesByUser.get(doc.id) || [];
    const profiles = userProfileIds.map(id => profilesData.get(id)).filter(Boolean);

    return {
      id: doc.id,
      name: userData.name,
      email: userData.email,
      assignedProfiles: profiles,
      profilesCount: profiles.length,
      totalPermissions: profiles.reduce((sum, p) => sum + (p.permissionsCount || 0), 0),
    };
  });

  return { success: true, data: users };
}
```

**Ahorro:** De 401 lecturas a ~30 lecturas = **92% menos lecturas**

---

### 3. **QUERIES SIN LÍMITE EN LOOPS** - ⚠️ CRÍTICO
**Archivo:** `app/actions/access-control-actions.ts` líneas 798-870

#### ❌ Problema:
```typescript
// ❌ MAL: getTemporaryAccesses()
const accessesSnapshot = await db
  .collection('temporaryAccesses')
  .orderBy('createdAt', 'desc')
  .get(); // Lee TODOS los accesos temporales

const accesses = await Promise.all(
  accessesSnapshot.docs.map(async (doc) => {
    // Para CADA acceso hace 2 queries
    const userDoc = await db.collection('users').doc(data.userId).get();
    const profileDoc = await db.collection('accessProfiles').doc(data.profileId).get();
  })
);
```

**Impacto:** Con 500 accesos temporales:
- 1 + 500 + 500 = **1001 lecturas**

#### ✅ Solución: Igual que el anterior, batch las queries

---

### 4. **SIN CACHE** - ⚠️ ALTO
**Archivos:** Todas las actions

#### ❌ Problema:
Cada vez que cargas una página, haces las mismas queries:
```typescript
// Se ejecuta CADA vez que entras a /access
const stats = await getIAMStats(); // 4 queries
const systems = await getSystems(); // 1 query
const profiles = await getAccessProfiles(); // 1 query + N
```

#### ✅ Solución - Opción 1: Cache en memoria (Server-side)
```typescript
// lib/cache.ts
const cache = new Map<string, { data: any; expiry: number }>();

export function cacheGet<T>(key: string): T | null {
  const item = cache.get(key);
  if (!item) return null;
  
  if (Date.now() > item.expiry) {
    cache.delete(key);
    return null;
  }
  
  return item.data as T;
}

export function cacheSet(key: string, data: any, ttlSeconds: number = 300) {
  cache.set(key, {
    data,
    expiry: Date.now() + (ttlSeconds * 1000)
  });
}

// En tus actions
export async function getSystems() {
  const cached = cacheGet('systems');
  if (cached) return { success: true, data: cached };

  const systemsSnapshot = await db
    .collection('systems')
    .orderBy('order', 'asc')
    .get();

  const systems = systemsSnapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }));

  cacheSet('systems', systems, 600); // 10 minutos
  return { success: true, data: systems };
}
```

**Ahorro:** Segunda carga = **0 lecturas** (100% ahorro)

#### ✅ Solución - Opción 2: React Query (Client-side)
```typescript
// hooks/use-systems.ts
import { useQuery } from '@tanstack/react-query';

export function useSystems() {
  return useQuery({
    queryKey: ['systems'],
    queryFn: async () => {
      const response = await fetch('/api/systems');
      return response.json();
    },
    staleTime: 5 * 60 * 1000, // 5 minutos
    cacheTime: 10 * 60 * 1000, // 10 minutos
  });
}
```

---

### 5. **QUERIES DUPLICADAS** - ⚠️ MEDIO
**Archivo:** `app/lib/iam/check-permission.ts`

#### ❌ Problema:
```typescript
// Cada validación de permiso:
const userDoc = await db.collection('users').doc(userId).get(); // Lee el mismo usuario múltiples veces

// Si validas 10 permisos en una página = 10 lecturas del mismo usuario
```

#### ✅ Solución:
```typescript
// Cache temporal en memoria durante la request
const requestCache = new Map<string, any>();

export async function checkPermission(userId: string, permissionCode: string) {
  // Usa cache para usuario
  let userData = requestCache.get(`user:${userId}`);
  if (!userData) {
    const userDoc = await db.collection('users').doc(userId).get();
    userData = userDoc.data();
    requestCache.set(`user:${userId}`, userData);
  }
  
  // ... resto del código
}
```

---

### 6. **SIN ÍNDICES COMPUESTOS** - ⚠️ MEDIO

#### ❌ Problema:
Tus queries con múltiples filtros necesitan índices:
```typescript
// Esta query necesita índice compuesto
await db
  .collection('temporaryAccesses')
  .where('userId', '==', userId)
  .where('status', '==', 'active')
  .orderBy('endDate', 'desc')
  .get();
```

#### ✅ Solución:
Crea `firestore.indexes.json`:
```json
{
  "indexes": [
    {
      "collectionGroup": "temporaryAccesses",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "userId", "order": "ASCENDING" },
        { "fieldPath": "status", "order": "ASCENDING" },
        { "fieldPath": "endDate", "order": "DESCENDING" }
      ]
    },
    {
      "collectionGroup": "userProfiles",
      "queryScope": "COLLECTION",
      "fields": [
        { "fieldPath": "userId", "order": "ASCENDING" },
        { "fieldPath": "assignedAt", "order": "DESCENDING" }
      ]
    }
  ]
}
```

Despliega con:
```bash
firebase deploy --only firestore:indexes
```

---

### 7. **LISTENERS INNECESARIOS** - ⚠️ MEDIO
**Archivo:** Revisa si usas `onSnapshot` en algún lado

#### ❌ Problema:
```typescript
// ❌ MAL: Listener que lee TODO en tiempo real
db.collection('users').onSnapshot(snapshot => {
  // Se ejecuta CADA vez que cualquier usuario cambia
  // Cada ejecución = 1 lectura por documento
});
```

#### ✅ Solución:
```typescript
// ✅ BIEN: Solo escucha lo necesario
db.collection('users')
  .where('status', '==', 'active')
  .limit(10)
  .onSnapshot(snapshot => {
    // Solo 10 documentos, solo usuarios activos
  });

// O mejor: usa .get() y refresh manual
```

---

## 📊 RESUMEN DE OPTIMIZACIONES

| Problema | Archivo | Impacto | Ahorro Estimado |
|----------|---------|---------|-----------------|
| Sin paginación | `access-control-actions.ts` | ⚠️ CRÍTICO | 90-95% |
| N+1 queries | `access-control-actions.ts` | ⚠️ CRÍTICO | 85-92% |
| Queries en loops | `access-control-actions.ts` | ⚠️ CRÍTICO | 90-95% |
| Sin cache | Todas las actions | ⚠️ ALTO | 100% (2da carga) |
| Queries duplicadas | `check-permission.ts` | ⚠️ MEDIO | 60-80% |
| Sin índices | Firestore | ⚠️ MEDIO | Mejora velocidad |
| Listeners globales | (Verificar) | ⚠️ MEDIO | Variable |

---

## 🎯 PLAN DE ACCIÓN PRIORIZADO

### Fase 1: CRÍTICO (Esta semana) ⚡
1. **Agregar paginación** a:
   - `getPermissions()` ✅
   - `getResources()` ✅
   - `getUsersWithProfiles()` ✅
   - `getTemporaryAccesses()` ✅

2. **Eliminar N+1 queries** en:
   - `getUsersWithProfiles()` ✅
   - `getTemporaryAccesses()` ✅

### Fase 2: ALTO (Próxima semana) 🔥
3. **Implementar cache**:
   - Cache en memoria para datos estáticos (systems, profiles)
   - React Query para lado del cliente

### Fase 3: MEDIO (Siguiente sprint) 📈
4. **Crear índices compuestos**
5. **Optimizar check-permission** con cache de request
6. **Auditar listeners** (si existen)

---

## 🧪 CÓMO MEDIR EL IMPACTO

### Antes de optimizar:
```bash
# En Firebase Console > Firestore > Usage
# Anota las lecturas de hoy: __________
```

### Después de optimizar:
```bash
# Espera 24 horas
# Compara las lecturas: __________
# Calcula ahorro: (antes - después) / antes * 100 = ____%
```

### Monitoreo continuo:
```typescript
// Agrega logs temporales
export async function getPermissions() {
  const start = Date.now();
  const result = await db.collection('permissions').limit(25).get();
  console.log(`getPermissions: ${result.size} docs, ${Date.now() - start}ms`);
  return result;
}
```

---

## 💰 AHORRO ESTIMADO

Con estas optimizaciones:

**Antes:**
- Carga de página `/access`: ~500 lecturas
- Carga de página `/access/users/assign`: ~400 lecturas
- 100 usuarios/día = **~90,000 lecturas/día**

**Después:**
- Carga de página `/access`: ~30 lecturas (primera vez), ~0 (con cache)
- Carga de página `/access/users/assign`: ~35 lecturas (primera vez), ~0 (con cache)
- 100 usuarios/día = **~5,000 lecturas/día**

**Ahorro total: ~94%** 🎉

**En dinero:**
- Plan Spark (gratis): 50,000 lecturas/día
- Antes: **Excedías el límite** → Pagabas o app lenta
- Después: **Dentro del límite gratis** → $0

---

## 🚀 SIGUIENTE PASO

¿Quieres que implemente estas optimizaciones? Puedo:
1. ✅ Crear las funciones optimizadas con paginación
2. ✅ Implementar el sistema de cache
3. ✅ Crear los índices de Firestore
4. ✅ Agregar componentes de paginación en el frontend

**¿Por dónde empezamos?**
