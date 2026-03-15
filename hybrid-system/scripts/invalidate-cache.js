// Script para invalidar caché de recursos
// Ejecuta en el servidor Node.js

const cacheStore = new Map();

function invalidateCache(key) {
  console.log(`🧹 Invalidando caché: ${key}`);
  cacheStore.delete(key);
}

invalidateCache('resources');
invalidateCache('permissions');
invalidateCache('systems');

console.log('✅ Caché invalidado');
