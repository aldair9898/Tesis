/**
 * Utility functions for formatting dates and translating actions
 */

/**
 * Format date as YYYY-MM-DD HH:MM:SS
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

/**
 * Format date as long text in Spanish
 * Example: "miércoles, 10 de diciembre de 2025, 17:30:49"
 */
export function formatDateTimeLong(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const days = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const months = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const dayName = days[d.getDay()];
  const day = d.getDate();
  const monthName = months[d.getMonth()];
  const year = d.getFullYear();
  const hours = String(d.getHours()).padStart(2, '0');
  const minutes = String(d.getMinutes()).padStart(2, '0');
  const seconds = String(d.getSeconds()).padStart(2, '0');
  return `${dayName}, ${day} de ${monthName} de ${year}, ${hours}:${minutes}:${seconds}`;
}

/**
 * Translate action codes to Spanish
 */
export function translateAction(action: string): string {
  const translations: { [key: string]: string } = {
    // Authentication
    'LOGIN_SUCCESS': 'Inicio de sesión exitoso',
    'LOGIN_FAILED': 'Inicio de sesión fallido',
    'LOGOUT': 'Cierre de sesión',
    'ACCOUNT_LOCKED': 'Cuenta bloqueada',
    
    // User Management
    'USER_CREATED': 'Usuario creado',
    'USER_UPDATED': 'Usuario actualizado',
    'USER_DELETED': 'Usuario eliminado',
    'USER_DEACTIVATED': 'Usuario desactivado',
    'USER_REACTIVATED': 'Usuario reactivado',
    'USER_UNLOCKED': 'Usuario desbloqueado',
    
    // Password Management
    'PASSWORD_RESET': 'Contraseña restablecida',
    'PASSWORD_CHANGED': 'Contraseña cambiada',
    'SYSTEM_PASSWORD_CHANGED': 'Contraseña de sistema cambiada',
    'SYSTEM_UNLOCKED': 'Sistema desbloqueado',
    
    // MFA
    'MFA_ENABLED': 'MFA habilitado',
    'MFA_DISABLED': 'MFA deshabilitado',
    'MFA_DISABLED_BY_ADMIN': 'MFA deshabilitado por admin',
    'MFA_VERIFIED': 'MFA verificado',
    
    // Role Management
    'ROLE_CREATED': 'Rol creado',
    'ROLE_UPDATED': 'Rol actualizado',
    'ROLE_DELETED': 'Rol eliminado',
    'ROLE_PERMISSIONS_UPDATED': 'Permisos de rol actualizados',
    
    // Access Management
    'ACCESS_GRANTED': 'Acceso concedido',
    'ACCESS_REVOKED': 'Acceso revocado',
    'ACCESS_CREATED': 'Acceso creado',
    'ACCESS_DELETED': 'Acceso eliminado',
    'ACCESS_MODIFIED': 'Acceso modificado',
    
    // Category Management
    'CATEGORY_CREATED': 'Categoría creada',
    'CATEGORY_UPDATED': 'Categoría actualizada',
    'CATEGORY_DELETED': 'Categoría eliminada',
    
    // Device Management
    'DEVICE_REGISTERED': 'Dispositivo registrado',
    'DEVICE_TRUSTED': 'Dispositivo confiable',
    'DEVICE_REMOVED': 'Dispositivo eliminado',
    
    // System Actions
    'EXPORT_DATA': 'Datos exportados',
    'IMPORT_DATA': 'Datos importados',
    'BACKUP_CREATED': 'Respaldo creado',
    'BACKUP_RESTORED': 'Respaldo restaurado',
    
    // Security Events
    'SECURITY_ALERT': 'Alerta de seguridad',
    'ANOMALY_DETECTED': 'Anomalía detectada',
    'SUSPICIOUS_ACTIVITY': 'Actividad sospechosa',
  };
  
  return translations[action] || action;
}

/**
 * Translate anomaly types to Spanish
 */
export function translateAnomalyType(type: string): string {
  const translations: { [key: string]: string } = {
    'unusual_location': 'Ubicación inusual',
    'multiple_failed_logins': 'Múltiples intentos fallidos',
    'unusual_time': 'Horario inusual',
    'rapid_actions': 'Acciones rápidas',
    'privilege_escalation': 'Escalación de privilegios',
    'suspicious_ip': 'IP sospechosa',
    'device_change': 'Cambio de dispositivo',
    'data_exfiltration': 'Extracción de datos',
  };
  
  return translations[type] || type;
}

/**
 * Translate severity levels to Spanish
 */
export function translateSeverity(severity: string): string {
  const translations: { [key: string]: string } = {
    'low': 'Baja',
    'medium': 'Media',
    'high': 'Alta',
    'critical': 'Crítica',
  };
  
  return translations[severity] || severity;
}

/**
 * Translate status to Spanish
 */
export function translateStatus(status: string): string {
  const translations: { [key: string]: string } = {
    'pending': 'Pendiente',
    'completed': 'Completado',
    'failed': 'Fallido',
    'active': 'Activo',
    'inactive': 'Inactivo',
    'locked': 'Bloqueado',
    'unlocked': 'Desbloqueado',
    'open': 'Abierto',
    'closed': 'Cerrado',
    'resolved': 'Resuelto',
    'investigating': 'Investigando',
    'passed': 'Aprobado',
    'warning': 'Advertencia',
  };
  
  return translations[status] || status;
}

/**
 * Gets the icon for an action type
 */
export const getActionIcon = (action: string): string => {
  const actionLower = action.toLowerCase();
  
  if (actionLower.includes('login') || actionLower.includes('sesión') || actionLower.includes('success')) 
    return 'entrance-left';
  if (actionLower.includes('logout') || actionLower.includes('cerr')) 
    return 'exit-right';
  if (actionLower.includes('locked') || actionLower.includes('blocked') || actionLower.includes('bloqueada')) 
    return 'lock';
  if (actionLower.includes('cre')) 
    return 'plus-circle';
  if (actionLower.includes('actualiz') || actionLower.includes('modif') || actionLower.includes('updated')) 
    return 'pencil';
  if (actionLower.includes('elimin') || actionLower.includes('deleted')) 
    return 'trash';
  if (actionLower.includes('ver') || actionLower.includes('consult')) 
    return 'eye';
  if (actionLower.includes('export')) 
    return 'file-down';
  if (actionLower.includes('denied') || actionLower.includes('denied')) 
    return 'ban';
  if (actionLower.includes('mfa') || actionLower.includes('factor')) 
    return 'shield-tick';
  
  return 'information-5';
};

/**
 * Gets the color badge for an action type
 */
export const getActionColor = (action: string): string => {
  const actionLower = action.toLowerCase();
  
  if (actionLower.includes('login') || actionLower.includes('sesión') || actionLower.includes('success')) 
    return 'bg-green-100 text-green-800 border-green-200';
  if (actionLower.includes('logout') || actionLower.includes('cerr')) 
    return 'bg-gray-100 text-gray-800 border-gray-200';
  if (actionLower.includes('cre')) 
    return 'bg-blue-100 text-blue-800 border-blue-200';
  if (actionLower.includes('actualiz') || actionLower.includes('modif') || actionLower.includes('updated')) 
    return 'bg-orange-100 text-orange-800 border-orange-200';
  if (actionLower.includes('elimin') || actionLower.includes('deleted')) 
    return 'bg-red-100 text-red-800 border-red-200';
  if (actionLower.includes('ver') || actionLower.includes('consult')) 
    return 'bg-purple-100 text-purple-800 border-purple-200';
  if (actionLower.includes('denied') || actionLower.includes('blocked') || actionLower.includes('bloqueada')) 
    return 'bg-red-100 text-red-800 border-red-200';
  if (actionLower.includes('mfa') && actionLower.includes('enabled')) 
    return 'bg-indigo-100 text-indigo-800 border-indigo-200';
  if (actionLower.includes('export')) 
    return 'bg-cyan-100 text-cyan-800 border-cyan-200';
  
  return 'bg-gray-50 text-gray-700 border-gray-200';
};
