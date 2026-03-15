/**
 * Helper functions para validar permisos de usuario
 * 
 * Uso:
 * - checkPermission(userId, permissionCode): Valida un permiso específico
 * - getEffectivePermissions(userId, systemId): Obtiene todos los permisos efectivos
 */

import { getFirestore } from 'firebase-admin/firestore';

const db = getFirestore();

export interface PermissionCheckResult {
  allowed: boolean;
  permissionCode: string;
  source: 'role' | 'grant' | 'temporary' | 'revoke' | 'not_found';
  isTemporary?: boolean;
  expiresAt?: string;
  details: {
    hasBasePermission: boolean;
    overrideApplied: 'GRANT' | 'REVOKE' | null;
    jobRoleId?: string;
  };
}

export interface EffectivePermission {
  id: string;
  code: string;
  systemId: string;
  resourceId: string;
  action: string;
  category: string;
  source: 'role' | 'grant' | 'temporary';
  isTemporary?: boolean;
  expiresAt?: string;
}

/**
 * Valida si un usuario tiene un permiso específico
 * 
 * @param userId - ID del usuario en Firestore
 * @param permissionCode - Código del permiso (e.g., "accessmatrix.usuarios.delete")
 * @returns boolean - true si el usuario tiene el permiso, false si no
 * @throws Error si hay problemas de conexión con Firestore
 * 
 * @example
 * ```typescript
 * const canDelete = await checkPermission(userId, 'accessmatrix.usuarios.delete');
 * if (!canDelete) {
 *   throw new Error('No tiene permiso para eliminar usuarios');
 * }
 * ```
 */
export async function checkPermission(
  userId: string,
  permissionCode: string
): Promise<boolean> {
  const result = await checkPermissionDetailed(userId, permissionCode);
  return result.allowed;
}

/**
 * Valida un permiso y retorna información detallada sobre la decisión
 * 
 * @param userId - ID del usuario en Firestore
 * @param permissionCode - Código del permiso
 * @returns PermissionCheckResult con detalles de la validación
 */
export async function checkPermissionDetailed(
  userId: string,
  permissionCode: string
): Promise<PermissionCheckResult> {
  try {
    // 1. Buscar el permiso por código
    const permissionsSnapshot = await db
      .collection('permissions')
      .where('code', '==', permissionCode)
      .limit(1)
      .get();

    if (permissionsSnapshot.empty) {
      return {
        allowed: false,
        permissionCode,
        source: 'not_found',
        details: {
          hasBasePermission: false,
          overrideApplied: null,
        },
      };
    }

    const permissionDoc = permissionsSnapshot.docs[0];
    const permissionId = permissionDoc.id;

    // 2. Obtener el usuario y su jobRole
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return {
        allowed: false,
        permissionCode,
        source: 'not_found',
        details: {
          hasBasePermission: false,
          overrideApplied: null,
        },
      };
    }

    const userData = userDoc.data();
    const jobRoleId = userData?.jobRoleId;

    // 3. Verificar permisos base del rol
    let hasBasePermission = false;

    if (jobRoleId) {
      const permission = permissionDoc.data();
      const systemId = permission.systemId;

      // Buscar el template del jobRole para este sistema
      const templateDoc = await db
        .collection('jobRoles')
        .doc(jobRoleId)
        .collection('templates')
        .doc(systemId)
        .get();

      if (templateDoc.exists) {
        const templateData = templateDoc.data();
        const profileId = templateData?.profileId;

        if (profileId) {
          // Obtener los permisos del perfil
          const profileDoc = await db
            .collection('accessProfiles')
            .doc(profileId)
            .get();

          if (profileDoc.exists) {
            const profileData = profileDoc.data();
            const permissionIds = profileData?.permissionIds || [];
            hasBasePermission = permissionIds.includes(permissionId);
          }
        }
      }
    }

    // 4. Verificar overrides del usuario
    const overridesSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('permissionOverrides')
      .where('permissionId', '==', permissionId)
      .get();

    let overrideApplied: 'GRANT' | 'REVOKE' | null = null;
    let isTemporary = false;
    let expiresAt: string | undefined;

    for (const overrideDoc of overridesSnapshot.docs) {
      const override = overrideDoc.data();

      // Verificar si es temporal y ya expiró
      if (override.isTemporary && override.endAt) {
        const endDate = new Date(override.endAt);
        if (endDate < new Date()) {
          continue; // Skip expired overrides
        }
        isTemporary = true;
        expiresAt = override.endAt;
      }

      // Aplicar override (REVOKE tiene prioridad)
      if (override.type === 'REVOKE') {
        overrideApplied = 'REVOKE';
        break;
      } else if (override.type === 'GRANT') {
        overrideApplied = 'GRANT';
      }
    }

    // 5. Determinar resultado final
    let allowed = hasBasePermission;
    let source: 'role' | 'grant' | 'temporary' | 'revoke' = 'role';

    if (overrideApplied === 'REVOKE') {
      allowed = false;
      source = 'revoke';
    } else if (overrideApplied === 'GRANT' && !hasBasePermission) {
      allowed = true;
      source = isTemporary ? 'temporary' : 'grant';
    }

    return {
      allowed,
      permissionCode,
      source,
      isTemporary,
      expiresAt,
      details: {
        hasBasePermission,
        overrideApplied,
        jobRoleId,
      },
    };
  } catch (error) {
    console.error('Error checking permission:', error);
    throw error;
  }
}

/**
 * Obtiene todos los permisos efectivos de un usuario para un sistema
 * 
 * @param userId - ID del usuario en Firestore
 * @param systemId - ID del sistema (opcional, si no se envía retorna todos)
 * @returns Array de permisos efectivos con sus detalles
 */
export async function getEffectivePermissions(
  userId: string,
  systemId?: string
): Promise<EffectivePermission[]> {
  try {
    // 1. Obtener el usuario y su jobRole
    const userDoc = await db.collection('users').doc(userId).get();
    if (!userDoc.exists) {
      return [];
    }

    const userData = userDoc.data();
    const jobRoleId = userData?.jobRoleId;

    if (!jobRoleId) {
      return [];
    }

    // 2. Obtener templates del jobRole
    let templatesQuery = db.collection('jobRoles').doc(jobRoleId).collection('templates');

    if (systemId) {
      const templateDoc = await templatesQuery.doc(systemId).get();
      if (!templateDoc.exists) {
        return [];
      }

      // Procesar un solo sistema
      return await processTemplatePermissions(userId, systemId, templateDoc.data()?.profileId);
    } else {
      // Procesar todos los sistemas
      const templatesSnapshot = await templatesQuery.get();
      const allPermissions: EffectivePermission[] = [];

      for (const templateDoc of templatesSnapshot.docs) {
        const systemId = templateDoc.id;
        const templateData = templateDoc.data();
        const permissions = await processTemplatePermissions(userId, systemId, templateData.profileId);
        allPermissions.push(...permissions);
      }

      return allPermissions;
    }
  } catch (error) {
    console.error('Error getting effective permissions:', error);
    throw error;
  }
}

/**
 * Helper interno: Procesa permisos de un template específico
 */
async function processTemplatePermissions(
  userId: string,
  systemId: string,
  profileId: string
): Promise<EffectivePermission[]> {
  if (!profileId) return [];

  // Obtener permisos del perfil
  const profileDoc = await db.collection('accessProfiles').doc(profileId).get();
  if (!profileDoc.exists) return [];

  const profileData = profileDoc.data();
  const permissionIds = profileData?.permissionIds || [];

  // Obtener detalles de cada permiso
  const permissionsMap = new Map<string, EffectivePermission>();

  for (const permissionId of permissionIds) {
    const permDoc = await db.collection('permissions').doc(permissionId).get();
    if (permDoc.exists) {
      const perm = permDoc.data();
      if (perm) {
        permissionsMap.set(permissionId, {
          id: permissionId,
          code: perm.code,
          systemId: perm.systemId,
          resourceId: perm.resourceId,
          action: perm.action,
          category: perm.category,
          source: 'role',
        });
      }
    }
  }

  // Aplicar overrides del usuario
  const overridesSnapshot = await db
    .collection('users')
    .doc(userId)
    .collection('permissionOverrides')
    .get();

  const now = new Date();

  for (const overrideDoc of overridesSnapshot.docs) {
    const override = overrideDoc.data();
    const permissionId = override.permissionId;

    // Verificar si está expirado
    if (override.isTemporary && override.endAt) {
      const endDate = new Date(override.endAt);
      if (endDate < now) {
        continue; // Skip expired
      }
    }

    // Obtener detalles del permiso
    const permDoc = await db.collection('permissions').doc(permissionId).get();
    if (!permDoc.exists) continue;

    const perm = permDoc.data();
    if (!perm) continue;

    // Filtrar por sistema si es necesario
    if (systemId && perm.systemId !== systemId) continue;

    if (override.type === 'GRANT' && !permissionsMap.has(permissionId)) {
      // Agregar permiso otorgado
      permissionsMap.set(permissionId, {
        id: permissionId,
        code: perm.code,
        systemId: perm.systemId,
        resourceId: perm.resourceId,
        action: perm.action,
        category: perm.category,
        source: override.isTemporary ? 'temporary' : 'grant',
        isTemporary: override.isTemporary,
        expiresAt: override.endAt,
      });
    } else if (override.type === 'REVOKE' && permissionsMap.has(permissionId)) {
      // Remover permiso revocado
      permissionsMap.delete(permissionId);
    }
  }

  return Array.from(permissionsMap.values());
}
