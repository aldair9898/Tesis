export interface UserAccess {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  roleName: string;
  systemPassword?: string;
  accessLevel: 'SA' | 'A' | 'RW' | 'R' | 'AU' | 'X';
  modules: Module[];
  isActive: boolean;
  isLocked: boolean;
  requiresPasswordChange: boolean;
}

export interface Module {
  id: string;
  name: string;
  icon: string;
  description: string;
  accessLevel: string;
  features: string[];
}

export interface SystemAccessLog {
  id: string;
  userId: string;
  email: string;
  action: 'LOGIN_SUCCESS' | 'LOGIN_FAILED' | 'MODULE_ACCESS' | 'EXPORT_DATA';
  timestamp: string;
  ipAddress?: string;
  details?: any;
}

/**
 * Verifica credenciales del usuario y obtiene sus accesos al sistema AWS
 * Llama a la API de hybrid-system para validar acceso
 */
export async function verifyUserAccess(email: string, password: string): Promise<{ success: boolean; user?: UserAccess; error?: string }> {
  try {
    console.log('[AUTH] Starting verification for:', email);
    
    // Call hybrid-system API to verify access (using hybrid-system's Admin SDK credentials)
    const response = await fetch('http://localhost:3000/api/verify-system-access', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email.toLowerCase(),
        password,
        systemName: 'Power BI', // Verify access to Power BI system
      }),
    });

    console.log('[AUTH] API Response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('[AUTH] API Error:', errorData);
      return { success: false, error: errorData.error || 'Error al verificar acceso' };
    }

    const data = await response.json();
    console.log('[AUTH] API Success response:', data.success, 'User:', data.user?.email);

    if (!data.success) {
      console.error('[AUTH] Response not successful:', data.error);
      return { success: false, error: data.error };
    }

    const user = data.user;
    console.log('[AUTH] Fetching modules for role:', user.roleName);

    // Get modules based on user role
    const modules = await getUserModules(user.roleName);
    console.log('[AUTH] Got modules:', modules.length);

    const userAccess: UserAccess = {
      userId: user.userId,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roleName: user.roleName,
      systemPassword: user.systemPassword,
      accessLevel: mapRoleToAccessLevel(user.roleName),
      modules,
      isActive: user.isActive,
      isLocked: user.isLocked,
      requiresPasswordChange: user.requiresPasswordChange || false,
    };

    console.log('[AUTH] ✓ Verification complete!');
    return { success: true, user: userAccess };
  } catch (error) {
    console.error('[AUTH] ✗ Verification error:', error);
    return { success: false, error: 'Error al verificar acceso' };
  }
}

/**
 * Maps role name to access level
 */
export function mapRoleToAccessLevel(roleName: string): 'SA' | 'A' | 'RW' | 'R' | 'AU' | 'X' {
  if (!roleName) return 'R';
  
  const roleNameUpper = (roleName || '').toUpperCase().trim();
  
  // First: Check for direct access level codes at the start (e.g., "A - AWS", "RW - AWS")
  const match = roleNameUpper.match(/^(SA|A|RW|R|AU|X)\s*[-–]|^(SA|A|RW|R|AU|X)$/);
  if (match) {
    return (match[1] || match[2]) as 'SA' | 'A' | 'RW' | 'R' | 'AU' | 'X';
  }
  
  // Second: Check for keywords in lowercase
  const roleNameLower = roleName.toLowerCase();
  if (roleNameLower.includes('superadmin') || roleNameLower.includes('super admin')) {
    return 'SA'; // SuperAdmin
  }
  if (roleNameLower.includes('administrator') || roleNameLower.includes('admin')) {
    return 'A'; // Admin
  }
  if (roleNameLower.includes('readwrite') || roleNameLower.includes('read-write') || roleNameLower.includes('read write') || roleNameLower.includes('editor')) {
    return 'RW'; // Read-Write
  }
  if (roleNameLower.includes('read') && !roleNameLower.includes('write')) {
    return 'R'; // Read-Only
  }
  if (roleNameLower.includes('audit')) {
    return 'AU'; // Audit
  }
  
  // Fallback: if exactly "RW" anywhere in string
  if (roleNameUpper.includes('RW')) return 'RW';
  if (roleNameUpper.includes('SA')) return 'SA';
  if (roleNameUpper.includes('AU')) return 'AU';
  if (roleNameUpper.includes('A') && roleNameUpper.split('-')[0].trim() === 'A') return 'A';
  
  // Default: Read-only access
  return 'R';
}

/**
 * Obtiene los módulos disponibles para el usuario
 */
export async function getUserModules(roleName: string): Promise<Module[]> {
  try {
    // Módulos disponibles en AWS
    const allModules: Module[] = [
      {
        id: 'ec2',
        name: 'EC2 Instances',
        icon: 'Box',
        description: 'Gestionar instancias EC2',
        accessLevel: 'RW',
        features: ['crear instancias', 'terminar instancias', 'monitorear', 'ver logs'],
      },
      {
        id: 's3',
        name: 'S3 Buckets',
        icon: 'Database',
        description: 'Gestionar buckets S3',
        accessLevel: 'RW',
        features: ['crear buckets', 'subir archivos', 'descargar', 'configurar permisos'],
      },
      {
        id: 'iam',
        name: 'IAM Users',
        icon: 'Users',
        description: 'Gestionar usuarios y roles IAM',
        accessLevel: 'A',
        features: ['crear usuarios', 'asignar políticas', 'generar credenciales', 'auditar acceso'],
      },
      {
        id: 'cloudwatch',
        name: 'CloudWatch',
        icon: 'Activity',
        description: 'Monitoreo y logs',
        accessLevel: 'R',
        features: ['ver métricas', 'ver logs', 'crear alertas', 'dashboards'],
      },
    ];

    // Filter modules based on role access level
    const accessLevel = mapRoleToAccessLevel(roleName);
    
    // For now, return all modules. Can be filtered based on access level.
    return allModules;
  } catch (error) {
    console.error('Error getting user modules:', error);
    return [];
  }
}

/**
 * Registra un intento de login (exitoso o fallido)
 */
export async function registerLoginAttempt(email: string, system: string, success: boolean): Promise<void> {
  try {
    // Aquí podrías registrar en una colección de logs si lo deseas
    console.log(`[${system}] Login ${success ? 'exitoso' : 'fallido'} para ${email}`);
  } catch (error) {
    console.error('Error registering login attempt:', error);
  }
}

/**
 * Changes user password
 */
export async function changePassword(
  email: string,
  currentPassword: string,
  newPassword: string
): Promise<{ success: boolean; error?: string; user?: UserAccess }> {
  try {
    console.log('[AUTH] Changing password for:', email);

    const response = await fetch('/api/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email.toLowerCase(),
        currentPassword,
        newPassword,
      }),
    });

    console.log('[AUTH] Change password response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('[AUTH] Change password error:', errorData);
      return { success: false, error: errorData.error || 'Failed to change password' };
    }

    // Password changed successfully! Return immediately without waiting for revalidation
    // This is fast and the flag is already false in Firestore
    console.log('[AUTH] ✓ Password changed, returning success');
    
    // Try to revalidate in background (fire and forget)
    try {
      console.log('[AUTH] Background revalidation starting...');
      const revalidateResult = await verifyUserAccess(email, newPassword);
      if (revalidateResult.success && revalidateResult.user) {
        console.log('[AUTH] ✓ User revalidated in background');
        // Return the revalidated user if successful
        return { success: true, user: revalidateResult.user };
      }
    } catch (err) {
      console.warn('[AUTH] Background revalidation failed (non-critical):', err);
    }
    
    // If revalidation fails, still return success because password WAS changed
    // The client will use localStorage fallback
    return { success: true };
  } catch (error) {
    console.error('[AUTH] Error changing password:', error);
    return { success: false, error: 'Error changing password' };
  }
}
