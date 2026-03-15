/**
 * Sistema de cache en memoria para reducir lecturas de Firestore
 * 
 * Uso:
 * ```typescript
 * const data = await withCache('clave-unica', async () => {
 *   // Tu query de Firestore aquí
 *   return await db.collection('users').get();
 * }, 600); // TTL en segundos (10 minutos)
 * ```
 */

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

class CacheManager {
  private cache: Map<string, CacheEntry<any>>;

  constructor() {
    this.cache = new Map();
  }

  /**
   * Obtiene un valor del cache si existe y no ha expirado
   */
  get<T>(key: string): T | null {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }

    // Verificar si expiró
    if (Date.now() > entry.expiry) {
      this.cache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  /**
   * Guarda un valor en el cache con un TTL (tiempo de vida)
   */
  set<T>(key: string, data: T, ttlSeconds: number = 300): void {
    this.cache.set(key, {
      data,
      expiry: Date.now() + (ttlSeconds * 1000),
    });
  }

  /**
   * Invalida (elimina) una entrada específica del cache
   */
  invalidate(key: string): void {
    this.cache.delete(key);
  }

  /**
   * Invalida todas las entradas que coincidan con un patrón
   * Ejemplo: invalidatePattern('users:') elimina 'users:123', 'users:456', etc.
   */
  invalidatePattern(pattern: string): void {
    const keysToDelete: string[] = [];
    
    this.cache.forEach((_, key) => {
      if (key.startsWith(pattern)) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => this.cache.delete(key));
  }

  /**
   * Limpia todo el cache
   */
  clear(): void {
    this.cache.clear();
  }

  /**
   * Obtiene estadísticas del cache
   */
  getStats() {
    let validEntries = 0;
    let expiredEntries = 0;
    const now = Date.now();

    this.cache.forEach(entry => {
      if (now > entry.expiry) {
        expiredEntries++;
      } else {
        validEntries++;
      }
    });

    return {
      total: this.cache.size,
      valid: validEntries,
      expired: expiredEntries,
    };
  }
}

// Instancia singleton del cache
const cacheManager = new CacheManager();

/**
 * Helper function para ejecutar una función con cache automático
 * 
 * @param key - Clave única para identificar este cache
 * @param fn - Función async que retorna los datos (ej: query de Firestore)
 * @param ttlSeconds - Tiempo de vida del cache en segundos (default: 5 minutos)
 * @returns Los datos, ya sea del cache o ejecutando la función
 * 
 * @example
 * ```typescript
 * // En tus actions
 * export async function getSystems() {
 *   return withCache('systems', async () => {
 *     const snapshot = await db.collection('systems').get();
 *     return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
 *   }, 600); // 10 minutos
 * }
 * ```
 */
export async function withCache<T>(
  key: string,
  fn: () => Promise<T>,
  ttlSeconds: number = 300
): Promise<T> {
  // Intentar obtener del cache
  const cached = cacheManager.get<T>(key);
  if (cached !== null) {
    console.log(`[Cache HIT] ${key}`);
    return cached;
  }

  // Si no está en cache, ejecutar la función
  console.log(`[Cache MISS] ${key}`);
  const data = await fn();

  // Guardar en cache
  cacheManager.set(key, data, ttlSeconds);

  return data;
}

/**
 * Invalida una entrada específica del cache
 * Úsalo después de crear/actualizar/eliminar datos
 * 
 * @example
 * ```typescript
 * // Después de crear un sistema
 * await db.collection('systems').add(newSystem);
 * invalidateCache('systems'); // Limpia el cache de sistemas
 * ```
 */
export function invalidateCache(key: string): void {
  cacheManager.invalidate(key);
  console.log(`[Cache INVALIDATE] ${key}`);
}

/**
 * Invalida múltiples entradas que coincidan con un patrón
 * 
 * @example
 * ```typescript
 * // Después de actualizar un usuario
 * invalidateCachePattern('users:'); // Limpia todos los caches de usuarios
 * ```
 */
export function invalidateCachePattern(pattern: string): void {
  cacheManager.invalidatePattern(pattern);
  console.log(`[Cache INVALIDATE PATTERN] ${pattern}*`);
}

/**
 * Limpia todo el cache (útil para debugging)
 */
export function clearCache(): void {
  cacheManager.clear();
  console.log('[Cache CLEARED]');
}

/**
 * Obtiene estadísticas del cache
 */
export function getCacheStats() {
  return cacheManager.getStats();
}

export default cacheManager;
