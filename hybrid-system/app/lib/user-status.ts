/**
 * Calculates user status based on their system access locks and account status
 */

export type UserStatus = 'Activo' | 'Bloqueado' | 'Bloqueado Parcialmente' | 'Desactivado';

export interface SystemLockStatus {
  categoryId: string;
  systemName: string;
  isLocked: boolean;
}

export function calculateUserStatus(systemAccessDocs: any[], isActive?: boolean, isLocked?: boolean): UserStatus {
  // If user is deactivated, show that status regardless of system locks
  if (isActive === false) {
    return 'Desactivado';
  }

  // If user is locked (failed login attempts), show as blocked
  if (isLocked === true) {
    return 'Bloqueado';
  }

  if (!systemAccessDocs || systemAccessDocs.length === 0) {
    return 'Activo';
  }

  const lockedSystems = systemAccessDocs.filter(doc => doc?.isLocked === true);
  
  if (lockedSystems.length === 0) {
    return 'Activo';
  }
  
  if (lockedSystems.length === systemAccessDocs.length) {
    return 'Bloqueado';
  }
  
  return 'Bloqueado Parcialmente';
}

export function getLockedSystems(systemAccessDocs: any[]): SystemLockStatus[] {
  if (!systemAccessDocs) return [];
  
  return systemAccessDocs
    .filter(doc => doc?.isLocked === true)
    .map(doc => ({
      categoryId: doc.id || doc.categoryId,
      systemName: doc.systemName,
      isLocked: true,
    }));
}

export function getStatusColor(status: UserStatus): string {
  switch (status) {
    case 'Activo':
      return 'bg-green-100 text-green-800';
    case 'Bloqueado':
      return 'bg-red-100 text-red-800';
    case 'Bloqueado Parcialmente':
      return 'bg-yellow-100 text-yellow-800';
    case 'Desactivado':
      return 'bg-gray-100 text-gray-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}
