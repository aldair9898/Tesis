import { format, formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

/**
 * Formats a date/time to a short relative format (e.g., "Ahora mismo", "Hace 5m")
 */
export const formatDateTime = (date: Date | string | null): string => {
  try {
    if (!date) return 'N/A';
    
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return 'Fecha inválida';
    
    const now = new Date();
    const diffSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);
    
    if (diffSeconds < 60) return 'Ahora mismo';
    if (diffSeconds < 3600) return `Hace ${Math.floor(diffSeconds / 60)}m`;
    if (diffSeconds < 86400) return `Hace ${Math.floor(diffSeconds / 3600)}h`;
    if (diffSeconds < 604800) return `Hace ${Math.floor(diffSeconds / 86400)}d`;
    
    return format(dateObj, 'dd MMM yyyy', { locale: es });
  } catch {
    return 'Fecha desconocida';
  }
};

/**
 * Formats a date/time to a long detailed format (e.g., "24 Ene 2026, 16:45:30")
 */
export const formatDateTimeLong = (date: Date | string | null): string => {
  try {
    if (!date) return 'N/A';
    
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    if (isNaN(dateObj.getTime())) return 'Fecha inválida';
    
    return format(dateObj, 'dd MMM yyyy, HH:mm:ss', { locale: es });
  } catch {
    return 'Fecha desconocida';
  }
};

/**
 * Translates action keys to Spanish readable names
 */
export const translateAction = (action: string): string => {
  const translations: Record<string, string> = {
    'login_success': 'Inicio de Sesión Exitoso',
    'login_failed': 'Fallo en Inicio de Sesión',
    'logout': 'Cierre de Sesión',
    'user_created': 'Usuario Creado',
    'user_updated': 'Usuario Actualizado',
    'user_deleted': 'Usuario Eliminado',
    'role_assigned': 'Rol Asignado',
    'role_removed': 'Rol Removido',
    'permission_granted': 'Permiso Otorgado',
    'permission_revoked': 'Permiso Revocado',
    'access_granted': 'Acceso Otorgado',
    'access_denied': 'Acceso Denegado',
    'data_exported': 'Datos Exportados',
    'data_imported': 'Datos Importados',
    'profile_updated': 'Perfil Actualizado',
    'password_changed': 'Contraseña Cambiada',
    'mfa_enabled': 'MFA Habilitado',
    'mfa_disabled': 'MFA Deshabilitado',
    'suspicious_activity': 'Actividad Sospechosa',
    'account_locked': 'Cuenta Bloqueada',
    'account_unlocked': 'Cuenta Desbloqueada',
  };

  return translations[action.toLowerCase()] || action;
};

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

/**
 * Safely converts unknown user agent string to readable format
 */
export const parseUserAgent = (userAgent: string | null): { browser: string; os: string } => {
  try {
    if (!userAgent) return { browser: 'Desconocido', os: 'Desconocido' };

    let browser = 'Desconocido';
    let os = 'Desconocido';

    // Browser detection
    if (userAgent.includes('Edg')) browser = 'Edge';
    else if (userAgent.includes('Chrome')) browser = 'Chrome';
    else if (userAgent.includes('Safari') && !userAgent.includes('Chrome')) browser = 'Safari';
    else if (userAgent.includes('Firefox')) browser = 'Firefox';
    else if (userAgent.includes('Opera') || userAgent.includes('OPR')) browser = 'Opera';
    else if (userAgent.includes('Trident')) browser = 'Internet Explorer';

    // OS detection
    if (userAgent.includes('Windows')) os = 'Windows';
    else if (userAgent.includes('Mac')) os = 'macOS';
    else if (userAgent.includes('Linux')) os = 'Linux';
    else if (userAgent.includes('Android')) os = 'Android';
    else if (userAgent.includes('iPhone') || userAgent.includes('iPad')) os = 'iOS';

    return { browser, os };
  } catch {
    return { browser: 'Desconocido', os: 'Desconocido' };
  }
};

/**
 * Generates a summary of an activity for quick viewing
 */
export const getActivitySummary = (action: string, description: string): string => {
  const translated = translateAction(action);
  return description || translated;
};

/**
 * Validates if a date is valid
 */
export const isValidDate = (date: any): boolean => {
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return !isNaN(dateObj.getTime());
  } catch {
    return false;
  }
};
