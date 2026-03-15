/**
 * Permission Constants
 * Centralized definition of all permission types used in the system
 */

export const PERMISSIONS = {
  // Sistema/Category permissions
  SISTEMAS_CREATE: 'sistema:crear',
  SISTEMAS_UPDATE: 'sistema:editar',
  SISTEMAS_DELETE: 'sistema:eliminar',

  // Access permissions
  ACCESOS_CREATE: 'acceso:crear',
  ACCESOS_UPDATE: 'acceso:editar',
  ACCESOS_DELETE: 'acceso:eliminar',
} as const;

export type PermissionType = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
