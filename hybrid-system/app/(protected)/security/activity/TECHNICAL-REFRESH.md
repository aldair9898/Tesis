# 🔧 Documentación Técnica - Sistema de Actualización

## Arquitectura de Actualización

### Flujo de Datos

```
Usuario → Acción (ej: actualizar usuario)
  ↓
Firestore recibe cambios
  ↓
Cliente hace clic en "Actualizar"
  ↓
getUserActivity() (Server Action)
  ↓
withCache() → Busca en caché (10s) o DB
  ↓
Firestore retorna últimos 100 registros
  ↓
setActivities() actualiza estado local
  ↓
Toast muestra confirmación
  ↓
UI se renderiza con nuevos datos
```

## Componentes Involucrados

### 1. `security-activity-client.tsx` (Cliente)
**Responsabilidad**: Interfaz y gestión de estado del cliente

```typescript
// Estado del componente
const [activities, setActivities] = useState<UserActivity[]>(initialActivities);
const [isRefreshing, setIsRefreshing] = useState(false);

// Función que maneja el refresh
const handleRefresh = async () => {
  setIsRefreshing(true);
  try {
    const newActivities = await getUserActivity(MAX_ACTIVITY_RECORDS);
    setActivities(newActivities); // Actualiza estado
    toast({ title: 'Actualizado', ... });
  } finally {
    setIsRefreshing(false);
  }
};
```

**UI del Botón**:
- Deshabilitado mientras carga (`disabled={isRefreshing}`)
- Icono rota mientras carga (`animate-spin`)
- Texto cambia a "Actualizando..."

### 2. `security-actions.ts` (Servidor)
**Responsabilidad**: Obtener datos del servidor

```typescript
export async function getUserActivity(limit: number = 50): Promise<UserActivity[]> {
  const safeLimit = Math.min(limit, 100); // Máximo 100
  
  return withCache(`user-activity-${safeLimit}`, async () => {
    const snapshot = await db
      .collection('userActivity')
      .orderBy('timestamp', 'desc')
      .limit(safeLimit)
      .get();
    
    return snapshot.docs.map(doc => ({...})) as UserActivity[];
  }, 10); // Cache 10 segundos en desarrollo
}
```

**Caché Strategy**:
- `withCache()` verifica si ya existe caché válido
- Si el caché no ha expirado (10s), devuelve datos en caché
- Si ha expirado, consulta Firestore nuevamente

### 3. `page.tsx` (Servidor)
**Responsabilidad**: Obtener datos iniciales en carga de página

```typescript
export default async function SecurityActivityPage() {
  // Pre-obtiene datos en el servidor
  const activities = await getUserActivity(MAX_ACTIVITY_RECORDS);
  
  return <SecurityActivityClient initialActivities={activities} />;
}
```

### 4. `constants.ts` (Configuración)
**Responsabilidad**: Centralizar valores configurables

```typescript
export const ACTIVITY_CACHE_TTL = 
  process.env.NODE_ENV === 'development' ? 10 : 300;

export const MAX_ACTIVITY_RECORDS = 100;
```

## Flujo de Caché

### Primera Carga
```
Usuario abre página
  ↓
page.tsx llamа getUserActivity()
  ↓
Caché vacío → consulta Firestore
  ↓
Firestore retorna 100 registros
  ↓
Guarda en caché (expira en 10s)
  ↓
Renderiza inicial activities
```

### Actualización Manual (antes de 10s)
```
Usuario hace clic "Actualizar"
  ↓
handleRefresh() → getUserActivity()
  ↓
Caché aún válido → devuelve datos guardados
  ↓
setActivities() actualiza UI
  ↓
No hay consulta a Firestore (más rápido)
```

### Actualización Manual (después de 10s)
```
Usuario hace clic "Actualizar"
  ↓
handleRefresh() → getUserActivity()
  ↓
Caché expirado → consulta Firestore
  ↓
Firestore retorna nuevos registros
  ↓
Guarda en caché (reset de 10s)
  ↓
setActivities() actualiza UI con nuevos datos
```

## Configuración por Ambiente

### Desarrollo (`NODE_ENV === 'development'`)
```typescript
ACTIVITY_CACHE_TTL = 10 segundos

Ventajas:
✅ Cambios visibles casi al instante
✅ Perfecto para testing y debugging
✅ Menos datos en caché

Desventajas:
❌ Más consultas a Firestore
❌ Posible alcanzar límites de cuota
```

### Producción (`NODE_ENV === 'production'`)
```typescript
ACTIVITY_CACHE_TTL = 300 segundos (5 minutos)

Ventajas:
✅ Reduce consumo de cuota Firestore
✅ Mejor rendimiento general
✅ Datos más eficientemente almacenados en caché

Desventajas:
❌ Los cambios tardan más en verse
❌ Puede necesitar clic manual en Actualizar
```

## Métricas de Rendimiento

### Antes de la Actualización
- **Tiempo de visualización**: 5 minutos (caché automático)
- **Interactividad**: Solo mediante recarga de página
- **Registros visibles**: 50
- **Consultas a DB**: 1 cada 5 minutos

### Después de la Actualización
- **Tiempo de visualización**: 10 segundos (desarrollo)
- **Interactividad**: Botón Actualizar disponible
- **Registros visibles**: 100
- **Consultas a DB**: Según clicks del usuario

## Manejo de Errores

### Error al Obtener Datos
```typescript
try {
  const newActivities = await getUserActivity(MAX_ACTIVITY_RECORDS);
  setActivities(newActivities);
  // ✅ Éxito - mostrar toast positivo
} catch (error) {
  console.error('Error...', error);
  // ❌ Error - mostrar toast destructivo
  toast({
    variant: 'destructive',
    description: MESSAGES.ERROR_LOADING
  });
}
```

### Estados del Botón
- **Normal**: `Actualizar` (clickeable)
- **Cargando**: `Actualizando...` (disabled, icono spinning)
- **Error**: Vuelve a `Actualizar` (clickeable, mostrar toast)

## Seguridad y Permisos

El acceso a `getUserActivity` está protegido por:
1. **Middleware de autenticación** en Next.js
2. **Reglas de Firestore** que validan permisos
3. **Validación de límites** (máximo 100 registros)

```typescript
// En security-actions.ts
const safeLimit = Math.min(limit, 100); // Previene solicitudes excesivas
```

## Optimizaciones Implementadas

### 1. Caché Inteligente
- Solo recarga cuando caduca el caché (10s)
- Reduce consultaas innecesarias a Firestore

### 2. Limites de Datos
- Máximo 100 registros (vs 50 anterior)
- Solo últimos registros ordenados por timestamp

### 3. Feedback Visual
- Animación de icono mientras carga
- Toast confirmación al finalizar
- Estado disabled mientras carga

### 4. Configuración Centralizada
- `constants.ts` facilita cambios futuros
- Mensajes traducibles
- Opciones de acciones dinámicas

## Próximas Mejoras Potenciales

### Corto Plazo
- [ ] Implementar polling automático (auto-refresh)
- [ ] Agregar indicador visual de edad de datos
- [ ] Sonido/notificación al detectar nuevas actividades

### Mediano Plazo
- [ ] WebSocket para actualizaciones en tiempo real
- [ ] Paginación para mejor rendimiento
- [ ] Filtrado avanzado con persistencia

### Largo Plazo
- [ ] Dashboard en tiempo real con gráficos
- [ ] Análisis predictivo de patrones
- [ ] Alertas automáticas de actividades sospechosas

---

**Documentación técnica**: Sistema de Actualización de Actividades
**Última actualización**: 2024
**Versión**: 1.0
