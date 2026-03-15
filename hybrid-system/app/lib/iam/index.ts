/**
 * IAM Library - Exportaciones principales
 * 
 * Exporta todas las funciones y tipos del sistema IAM
 */

// Helper functions
export {
  checkPermission,
  checkPermissionDetailed,
  getEffectivePermissions,
  type PermissionCheckResult,
  type EffectivePermission,
} from './check-permission';

// Middleware
export {
  requirePermission,
  requireAnyPermission,
  requireAllPermissions,
  handlePermissionError,
  withPermission,
  withAnyPermission,
  PermissionDeniedError,
} from './middleware';

// React hooks (client-side only)
export {
  usePermission,
  usePermissions,
  useEffectivePermissions,
  type UsePermissionResult,
  type UsePermissionsResult,
} from './hooks';
