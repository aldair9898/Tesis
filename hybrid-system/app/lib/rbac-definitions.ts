/**
 * RBAC (Role-Based Access Control) - Definiciones de tipos
 * Sistema robusto de control de accesos granulares usando Firestore
 */

// ==========================================
// SISTEMAS (antes categories)
// ==========================================
export type AccessSystem = {
  id: string;
  code: string; // "accessmatrix", "cortex-xdr", "qualys"
  name: string;
  description?: string;
  isActive: boolean;
  baseUrl?: string; // URL del sistema externo
  icon?: string; // Icono para UI
  color?: string; // Color hex para UI
  order: number;
  createdAt: string; // ISO timestamp
  updatedAt: string; // ISO timestamp
};

// ==========================================
// RECURSOS
// ==========================================
export type AccessResource = {
  id: string;
  systemId: string;
  code: string; // "usuarios", "roles", "incidentes"
  name: string;
  description?: string;
  icon?: string;
  order: number;
  createdAt: string;
  updatedAt: string;
};

// ==========================================
// PERMISOS GRANULARES
// ==========================================
export type Permission = {
  id: string;
  systemId: string;
  resourceId?: string;
  code: string; // "accessmatrix.usuarios.read_list"
  name: string;
  description?: string;
  action: string; // "read_list", "create", "update", "delete"
  category?: string; // "read", "write", "admin"
  isActive: boolean;
  isPrivileged: boolean;
  createdAt: string;
  updatedAt: string;
};

// ==========================================
// PERFILES DE ACCESO (antes Access)
// ==========================================
export type AccessProfile = {
  id: string;
  systemId: string;
  code: string; // "admin", "analyst-l1", "readonly"
  name: string;
  description?: string;
  permissionIds: string[]; // Array de IDs de permisos
  isDefault: boolean;
  isPrivileged: boolean;
  createdAt: string;
  updatedAt: string;
};

// ==========================================
// RELACIÓN PERFIL ↔ PERMISO (en Firestore es un array)
// ==========================================
// En Firestore, los permisos se almacenan como array en AccessProfile.permissionIds
// Esta interfaz es solo para cuando necesites el detalle expandido
export type ProfilePermission = {
  profileId: string;
  permissionId: string;
  permission?: Permission; // Expandido opcionalmente
};

// ==========================================
// ROLES/PUESTOS DE TRABAJO
// ==========================================
export type JobRole = {
  id: string;
  code: string; // "finanzas-analista", "seguridad-soc-l1"
  name: string;
  area?: string; // "Finanzas", "Seguridad"
  level?: string; // "Junior", "Senior"
  description?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

// ==========================================
// PLANTILLA ROL → PERFILES (subcolección)
// ==========================================
export type JobRoleTemplate = {
  id: string; // systemId (en la subcolección)
  jobRoleId: string; // ID del rol padre
  profileId: string; // Perfil asignado para este sistema
  isAutoAssign: boolean; // Asignar automáticamente al crear usuario
  createdAt: string;
  updatedAt: string;
};

// ==========================================
// EXCEPCIONES DE USUARIO
// ==========================================
export type OverrideType = 'GRANT' | 'REVOKE';

export type UserPermissionOverride = {
  id: string;
  userId: string;
  permissionId: string;
  type: OverrideType;
  isTemporary: boolean;
  startAt?: string;
  endAt?: string;
  reason?: string;
  ticketId?: string;
  createdBy: string;
  approvedBy?: string;
  createdAt: string;
  updatedAt: string;
};

// ==========================================
// HISTORIAL DE ACCESOS TEMPORALES
// ==========================================
export type TemporaryAccessLog = {
  id: string;
  userId: string;
  permissionId: string;
  grantedAt: string;
  revokedAt?: string;
  expiresAt?: string;
  reason?: string;
  grantedBy: string;
  revokedBy?: string;
  status: 'active' | 'expired' | 'revoked';
  createdAt: string;
};

// ==========================================
// SOLICITUDES DE ACCESO
// ==========================================
export type RequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

export type AccessRequest = {
  id: string;
  userId: string;
  requestedFor?: string;
  systemId?: string;
  profileId?: string;
  permissionIds: string[];
  isTemporary: boolean;
  startAt?: string;
  endAt?: string;
  reason: string;
  ticketId?: string;
  status: RequestStatus;
  requestedBy: string;
  approvedBy?: string;
  processedAt?: string;
  comments?: string;
  createdAt: string;
  updatedAt: string;
};

// ==========================================
// TIPOS COMPUESTOS (Para UI)
// ==========================================

export type AccessSystemWithStats = AccessSystem & {
  resourceCount: number;
  permissionCount: number;
  profileCount: number;
  userCount: number;
};

export type PermissionWithRelations = Permission & {
  system?: AccessSystem;
  resource?: AccessResource;
};

export type AccessProfileWithPermissions = AccessProfile & {
  system?: AccessSystem;
  permissions: PermissionWithRelations[];
  permissionCount: number;
};

export type JobRoleWithTemplates = JobRole & {
  templates: (JobRoleTemplate & {
    system: AccessSystem;
    profile: AccessProfile;
  })[];
};

export type UserEffectivePermissions = {
  userId: string;
  systemId: string;
  permissions: PermissionWithRelations[];
  source: 'role' | 'override' | 'temporary';
  expiresAt?: string;
};

export type PermissionCheckResult = {
  allowed: boolean;
  reason?: string;
  expiresAt?: string;
  source?: 'role' | 'grant' | 'temporary';
};

// ==========================================
// FILTROS Y BÚSQUEDAS
// ==========================================

export type PermissionFilters = {
  systemId?: string;
  resourceId?: string;
  action?: string;
  category?: string;
  isPrivileged?: boolean;
  isActive?: boolean;
  search?: string;
};

export type AccessRequestFilters = {
  status?: RequestStatus;
  userId?: string;
  systemId?: string;
  isTemporary?: boolean;
  startDate?: string;
  endDate?: string;
};

export type TemporaryAccessFilters = {
  userId?: string;
  status?: 'active' | 'expired' | 'revoked';
  expiresInDays?: number; // Próximos a expirar
};
