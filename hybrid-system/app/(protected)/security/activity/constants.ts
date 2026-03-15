/**
 * Constantes de configuración para el módulo de Actividad de Usuarios
 */

// Caché TTL (Time To Live) en segundos
export const ACTIVITY_CACHE_TTL = process.env.NODE_ENV === 'development' ? 10 : 300;

// Número máximo de registros a mostrar
export const MAX_ACTIVITY_RECORDS = 100;

// Número de registros por página (si se implementa paginación)
export const ACTIVITY_RECORDS_PER_PAGE = 20;

// Intervalo automático de actualización en milisegundos (0 = deshabilitado)
export const ACTIVITY_AUTO_REFRESH_INTERVAL = 0; // Cambiar a 30000 (30 segundos) si se desea

// Opciones de acciones disponibles para filtrado
// Nota: Los valores corresponden a las categorías en ACTION_CATEGORY_MAP
export const ACTIVITY_ACTION_OPTIONS = [
  { value: 'all', label: 'Todas las acciones' },
  { value: 'login', label: '🔐 Inicio de Sesión' },
  { value: 'crear', label: '➕ Crear Usuario' },
  { value: 'actualizar', label: '✏️ Actualizar/Cambios' },
  { value: 'eliminar', label: '🗑️ Eliminar' },
  { value: 'ver', label: '👁️ Ver/Consultar' },
] as const;

// Formatos de exportación disponibles
export const EXPORT_FORMATS = [
  { value: 'csv', label: 'CSV' },
  { value: 'excel', label: 'Excel' },
  { value: 'pdf', label: 'PDF' },
] as const;

// Mensajes de la aplicación
export const MESSAGES = {
  ACTIVITY_UPDATED: 'Se han cargado {count} registros de actividad.',
  ERROR_LOADING: 'No se pudieron cargar las actividades. Intenta de nuevo.',
  ERROR_EXPORT_FORMAT: 'Por favor selecciona un formato de exportación.',
  EXPORT_SUCCESS: 'Se han exportado {count} de {total} registros.',
  NO_ACTIVITIES: 'No hay registros de actividad disponibles.',
} as const;
