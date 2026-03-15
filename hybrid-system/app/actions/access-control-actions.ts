'use server';

import { db } from '@/lib/firebase-admin';
import { withCache, invalidateCache } from '@/app/lib/cache';

/**
 * Estadísticas generales del sistema IAM
 */
export async function getIAMStats() {
  try {
    // Obtener sistemas activos
    const systemsSnapshot = await db
      .collection('systems')
      .where('isActive', '==', true)
      .get();
    const activeSystems = systemsSnapshot.size;

    // Obtener total de permisos
    const permissionsSnapshot = await db
      .collection('permissions')
      .get();
    const totalPermissions = permissionsSnapshot.size;

    // Obtener perfiles de acceso
    const profilesSnapshot = await db
      .collection('accessProfiles')
      .get();
    const totalProfiles = profilesSnapshot.size;

    // Obtener usuarios con permisos asignados (aproximación)
    const usersSnapshot = await db
      .collection('userPermissions')
      .get();
    
    // Contar usuarios únicos
    const uniqueUsers = new Set();
    usersSnapshot.docs.forEach((doc: any) => {
      uniqueUsers.add(doc.data().userId);
    });
    const usersWithAccess = uniqueUsers.size;

    return {
      success: true,
      data: {
        activeSystems,
        totalPermissions,
        totalProfiles,
        usersWithAccess,
      },
    };
  } catch (error) {
    console.error('Error getting IAM stats:', error);
    return {
      success: false,
      error: 'Error al obtener estadísticas del IAM',
    };
  }
}

/**
 * Obtener sistemas registrados en el IAM
 */
export async function getSystems() {
  try {
    // Cache de 10 minutos (los sistemas no cambian frecuentemente)
    const systems = await withCache('systems', async () => {
      const systemsSnapshot = await db
        .collection('categories')
        .orderBy('name', 'asc')
        .get();

      return systemsSnapshot.docs.map((doc: any) => ({
        id: doc.id,
        code: doc.data().code || doc.data().name || '',
        name: doc.data().name || '',
        description: doc.data().description || '',
        createdAt: doc.data().createdAt || new Date().toISOString(),
      }));
    }, 600);

    return {
      success: true,
      data: systems,
    };
  } catch (error) {
    console.error('Error getting systems:', error);
    return {
      success: false,
      error: 'Error al obtener sistemas',
      data: [],
    };
  }
}

/**
 * Obtener perfiles de acceso con detalles completos
 */
export async function getAccessProfiles() {
  try {
    // Cache de 5 minutos (los perfiles cambian ocasionalmente)
    const profiles = await withCache('accessProfiles', async () => {
      const profilesSnapshot = await db
        .collection('accessProfiles')
        .get();

      const profiles = profilesSnapshot.docs.map((doc: any) => {
        const data = doc.data();
        
        // Firestore usa 'permissionIds' en el seed
        const permissionIds = data.permissionIds || data.permissions || [];
        
        return {
          id: doc.id,
          name: data.name || '',
          description: data.description || '',
          code: data.code || '',
          systemId: data.systemId || 'accessmatrix',
          permissions: permissionIds,
          permissionsCount: permissionIds.length,
          isActive: data.isActive ?? true,
          isPrivileged: data.isPrivileged ?? false,
          isDefault: data.isDefault ?? false,
          createdAt: data.createdAt || new Date().toISOString(),
          updatedAt: data.updatedAt || new Date().toISOString(),
        };
      });

      // Ordenar por nombre
      profiles.sort((a, b) => a.name.localeCompare(b.name));
      
      return profiles;
    }, 300);

    return {
      success: true,
      data: profiles,
    };
  } catch (error) {
    console.error('Error getting access profiles:', error);
    return {
      success: false,
      error: 'Error al obtener perfiles de acceso',
      data: [],
    };
  }
}

/**
 * Obtener actividad reciente del sistema IAM
 */
export async function getRecentActivity(limit: number = 10) {
  try {
    // Por ahora, simulamos actividad basada en datos del sistema
    // En producción, esto vendría de una colección de audit logs
    const systemsSnapshot = await db
      .collection('systems')
      .orderBy('order', 'asc')
      .limit(limit)
      .get();

    const profilesSnapshot = await db
      .collection('access_profiles')
      .limit(limit)
      .get();

    const activities: any[] = [];

    // Actividades de sistemas
    systemsSnapshot.docs.forEach((doc: any) => {
      const data = doc.data();
      activities.push({
        id: `system-${doc.id}`,
        type: 'system_initialized',
        title: `Sistema ${data.name} inicializado`,
        description: data.description,
        icon: 'check-circle',
        iconColor: 'success',
        timestamp: data.createdAt?.toDate?.() || new Date(),
      });
    });

    // Actividades de perfiles
    profilesSnapshot.docs.forEach((doc: any) => {
      const data = doc.data();
      activities.push({
        id: `profile-${doc.id}`,
        type: 'profile_created',
        title: `Perfil "${data.name}" creado`,
        description: `${data.permissions?.length || 0} permisos asignados`,
        icon: 'profile-circle',
        iconColor: 'info',
        timestamp: data.createdAt?.toDate?.() || new Date(),
      });
    });

    // Ordenar por timestamp descendente
    activities.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    // Retornar solo el límite solicitado
    const limitedActivities = activities.slice(0, limit).map(activity => ({
      ...activity,
      timestamp: activity.timestamp.toISOString(),
    }));

    return {
      success: true,
      data: limitedActivities,
    };
  } catch (error) {
    console.error('Error getting recent activity:', error);
    return {
      success: false,
      error: 'Error al obtener actividad reciente',
      data: [],
    };
  }
}

/**
 * Obtener resumen de permisos por categoría
 */
export async function getPermissionsByCategory() {
  try {
    const permissionsSnapshot = await db
      .collection('permissions')
      .get();

    const categoryCounts = {
      read: 0,
      write: 0,
      admin: 0,
    };

    permissionsSnapshot.docs.forEach((doc: any) => {
      const data = doc.data();
      const category = data.category || 'read';
      if (category in categoryCounts) {
        categoryCounts[category as keyof typeof categoryCounts]++;
      }
    });

    return {
      success: true,
      data: categoryCounts,
    };
  } catch (error) {
    console.error('Error getting permissions by category:', error);
    return {
      success: false,
      error: 'Error al obtener permisos por categoría',
      data: { read: 0, write: 0, admin: 0 },
    };
  }
}

/**
 * Obtener permisos de un sistema específico
 */
export async function getSystemPermissions(systemCode: string) {
  try {
    const permissionsSnapshot = await db
      .collection('permissions')
      .where('systemCode', '==', systemCode)
      .orderBy('resource', 'asc')
      .orderBy('action', 'asc')
      .get();

    const permissions = permissionsSnapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return {
      success: true,
      data: permissions,
    };
  } catch (error) {
    console.error('Error getting system permissions:', error);
    return {
      success: false,
      error: 'Error al obtener permisos del sistema',
      data: [],
    };
  }
}

/**
 * Buscar permisos
 */
export async function searchPermissions(query: string) {
  try {
    const permissionsSnapshot = await db
      .collection('permissions')
      .get();

    const lowerQuery = query.toLowerCase();
    const permissions = permissionsSnapshot.docs
      .map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
      }))
      .filter((permission: any) => {
        return (
          permission.code?.toLowerCase().includes(lowerQuery) ||
          permission.name?.toLowerCase().includes(lowerQuery) ||
          permission.description?.toLowerCase().includes(lowerQuery)
        );
      });

    return {
      success: true,
      data: permissions,
    };
  } catch (error) {
    console.error('Error searching permissions:', error);
    return {
      success: false,
      error: 'Error al buscar permisos',
      data: [],
    };
  }
}

/**
 * Crear un nuevo perfil de acceso
 */
export async function createAccessProfile(data: {
  name: string;
  code: string;
  description: string;
  systemId?: string;
  permissionIds: string[];
  isPrivileged?: boolean;
  isDefault?: boolean;
}) {
  try {
    const profileData = {
      systemId: data.systemId || 'accessmatrix',
      code: data.code,
      name: data.name,
      description: data.description,
      permissionIds: data.permissionIds,
      isPrivileged: data.isPrivileged || false,
      isDefault: data.isDefault || false,
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const docRef = await db.collection('accessProfiles').add(profileData);

    // Invalidar cache de perfiles
    invalidateCache('accessProfiles');

    return {
      success: true,
      data: { id: docRef.id, ...profileData },
      message: 'Perfil creado exitosamente',
    };
  } catch (error) {
    console.error('Error creating access profile:', error);
    return {
      success: false,
      error: 'Error al crear perfil de acceso',
    };
  }
}

/**
 * Actualizar un perfil de acceso
 */
export async function updateAccessProfile(
  id: string,
  data: {
    name?: string;
    code?: string;
    description?: string;
    permissionIds?: string[];
    isPrivileged?: boolean;
    isDefault?: boolean;
    isActive?: boolean;
  }
) {
  try {
    const updateData: any = {
      ...data,
      updatedAt: new Date().toISOString(),
    };

    await db.collection('accessProfiles').doc(id).update(updateData);

    // Invalidar cache de perfiles
    invalidateCache('accessProfiles');

    return {
      success: true,
      message: 'Perfil actualizado exitosamente',
    };
  } catch (error) {
    console.error('Error updating access profile:', error);
    return {
      success: false,
      error: 'Error al actualizar perfil de acceso',
    };
  }
}

/**
 * Eliminar un perfil de acceso
 */
export async function deleteAccessProfile(id: string) {
  try {
    await db.collection('accessProfiles').doc(id).delete();

    // Invalidar cache de perfiles
    invalidateCache('accessProfiles');

    return {
      success: true,
      message: 'Perfil eliminado exitosamente',
    };
  } catch (error) {
    console.error('Error deleting access profile:', error);
    return {
      success: false,
      error: 'Error al eliminar perfil de acceso',
    };
  }
}

/**
 * Obtener un perfil de acceso por ID
 */
export async function getAccessProfileById(id: string) {
  try {
    const doc = await db.collection('accessProfiles').doc(id).get();

    if (!doc.exists) {
      return {
        success: false,
        error: 'Perfil no encontrado',
      };
    }

    const data = doc.data();
    const permissionIds = data?.permissionIds || data?.permissions || [];

    return {
      success: true,
      data: {
        id: doc.id,
        name: data?.name || '',
        description: data?.description || '',
        code: data?.code || '',
        systemId: data?.systemId || 'accessmatrix',
        permissions: permissionIds,
        permissionsCount: permissionIds.length,
        isActive: data?.isActive ?? true,
        isPrivileged: data?.isPrivileged ?? false,
        isDefault: data?.isDefault ?? false,
        createdAt: data?.createdAt || new Date().toISOString(),
        updatedAt: data?.updatedAt || new Date().toISOString(),
      },
    };
  } catch (error) {
    console.error('Error getting access profile:', error);
    return {
      success: false,
      error: 'Error al obtener perfil de acceso',
    };
  }
}

/**
 * Exportar perfiles a JSON
 */
export async function exportAccessProfiles() {
  try {
    const result = await getAccessProfiles();
    
    if (!result.success || !result.data) {
      throw new Error('No se pudieron obtener los perfiles');
    }

    const exportData = {
      exportDate: new Date().toISOString(),
      totalProfiles: result.data.length,
      profiles: result.data,
    };

    return {
      success: true,
      data: exportData,
    };
  } catch (error) {
    console.error('Error exporting profiles:', error);
    return {
      success: false,
      error: 'Error al exportar perfiles',
    };
  }
}

/**
 * Obtener permisos detallados de un perfil específico
 */
export async function getProfilePermissionsDetail(profileId: string) {
  try {

    // Obtener el perfil
    const profileDoc = await db.collection('accessProfiles').doc(profileId).get();
    
    if (!profileDoc.exists) {
      return {
        success: false,
        error: 'Perfil no encontrado',
      };
    }

    const profileData = profileDoc.data();
    const permissionIds = profileData?.permissionIds || [];

    if (permissionIds.length === 0) {
      return {
        success: true,
        data: [],
      };
    }

    // Obtener todos los permisos del perfil
    const permissionsSnapshot = await db
      .collection('permissions')
      .where('__name__', 'in', permissionIds)
      .get();

    const permissions = permissionsSnapshot.docs.map((doc: any) => ({
      id: doc.id,
      name: doc.data().name || '',
      code: doc.data().code || '',
      description: doc.data().description || '',
      resource: doc.data().resource || '',
      action: doc.data().action || '',
      systemId: doc.data().systemId || '',
    }));

    return {
      success: true,
      data: permissions,
    };
  } catch (error) {
    console.error('Error getting profile permissions:', error);
    return {
      success: false,
      error: 'Error al obtener permisos del perfil',
    };
  }
}

/**
 * Obtener todos los permisos del sistema
 */
export async function getPermissions() {
  try {
    // Cache de 5 minutos
    const permissions = await withCache('permissions', async () => {
      const permissionsSnapshot = await db.collection('permissions').orderBy('code').get();

      // Niveles de acceso que NO son permisos granulares
      const accessLevels = ['SA', 'A', 'RW', 'R', 'AU', 'X'];

      return permissionsSnapshot.docs
        .map((doc: any) => ({
          id: doc.id,
          code: doc.data().code || '',
          name: doc.data().name || '',
          description: doc.data().description || '',
          systemId: doc.data().systemId || '',
          resource: doc.data().resource || '',
          action: doc.data().action || '',
          category: doc.data().category || 'read',
          isPrivileged: doc.data().isPrivileged || false,
          createdAt: doc.data().createdAt || new Date().toISOString(),
        }))
        // Filtrar SOLO los permisos granulares, excluir niveles de acceso
        .filter(perm => !accessLevels.includes(perm.code));
    }, 300);

    return {
      success: true,
      data: permissions,
    };
  } catch (error) {
    console.error('Error getting permissions:', error);
    return {
      success: false,
      error: 'Error al obtener permisos',
    };
  }
}

/**
 * Obtener todos los recursos del sistema
 */
export async function getResources() {
  try {
    // Cache de 5 minutos
    // Los recursos se derivan de los 91 permisos granulares en la colección permissions
    const resources = await withCache('resources', async () => {
      const permissionsSnapshot = await db
        .collection('permissions')
        .orderBy('code')
        .get();

      // Extraer recursos únicos de los permisos
      const resourceMap = new Map<string, any>();
      const accessLevels = ['SA', 'A', 'RW', 'R', 'AU', 'X']; // Filtrar estos niveles de acceso
      
      permissionsSnapshot.docs.forEach((doc: any) => {
        const data = doc.data();
        const code = data.code || '';
        
        // Solo procesar permisos que NO son niveles de acceso
        if (accessLevels.includes(code)) return;

        // Usar el campo 'resource' directamente si existe
        const resourceName = data.resource || '';
        
        if (resourceName && !resourceMap.has(resourceName)) {
          resourceMap.set(resourceName, {
            id: resourceName,
            code: resourceName,
            name: resourceName.charAt(0).toUpperCase() + resourceName.slice(1),
            description: data.description || `Recurso: ${resourceName}`,
            systemId: data.systemId || 'accessmatrix',
            createdAt: data.createdAt || new Date().toISOString(),
          });
        }
      });

      return Array.from(resourceMap.values());
    }, 300);

    return {
      success: true,
      data: resources,
    };
  } catch (error) {
    console.error('Error getting resources:', error);
    return {
      success: false,
      error: 'Error al obtener recursos',
    };
  }
}

/**
 * =====================================================
 * ASIGNACIÓN DE PERMISOS A USUARIOS
 * =====================================================
 */

/**
 * Obtener usuarios con sus perfiles asignados
 */
export async function getUsersWithProfiles() {
  try {
    // Obtener todos los usuarios desde Firestore users collection
    const usersSnapshot = await db
      .collection('users')
      .orderBy('createdAt', 'desc')
      .get();

    const users = await Promise.all(
      usersSnapshot.docs.map(async (doc: any) => {
        const userData = doc.data();
        
        // Obtener perfiles asignados al usuario
        const userProfilesSnapshot = await db
          .collection('userProfiles')
          .where('userId', '==', doc.id)
          .get();

        const profileIds = userProfilesSnapshot.docs.map((pDoc: any) => pDoc.data().profileId);
        
        // Obtener detalles de los perfiles
        const profiles = [];
        for (const profileId of profileIds) {
          const profileDoc = await db.collection('accessProfiles').doc(profileId).get();
          if (profileDoc.exists) {
            profiles.push({
              id: profileDoc.id,
              ...profileDoc.data(),
            });
          }
        }

        return {
          id: doc.id,
          name: userData.name || '',
          email: userData.email || '',
          avatar: userData.avatar || null,
          status: userData.status || 'active',
          roleId: userData.roleId || '',
          roleName: userData.roleName || 'Usuario',
          assignedProfiles: profiles,
          profilesCount: profiles.length,
          totalPermissions: profiles.reduce((sum: number, p: any) => sum + (p.permissionsCount || 0), 0),
          createdAt: userData.createdAt || new Date().toISOString(),
          isActive: userData.status === 'active',
        };
      })
    );

    return {
      success: true,
      data: users,
    };
  } catch (error) {
    console.error('Error getting users with profiles:', error);
    return {
      success: false,
      error: 'Error al obtener usuarios con perfiles',
      data: [],
    };
  }
}

/**
 * Asignar perfil a un usuario
 */
export async function assignProfileToUser(userId: string, profileId: string) {
  try {
    // Verificar si ya existe la asignación
    const existingSnapshot = await db
      .collection('userProfiles')
      .where('userId', '==', userId)
      .where('profileId', '==', profileId)
      .get();

    if (!existingSnapshot.empty) {
      return {
        success: false,
        error: 'El perfil ya está asignado a este usuario',
      };
    }

    // Crear la asignación
    await db.collection('userProfiles').add({
      userId,
      profileId,
      assignedAt: new Date().toISOString(),
      assignedBy: 'system', // TODO: Obtener del contexto de usuario actual
    });

    return {
      success: true,
      message: 'Perfil asignado exitosamente',
    };
  } catch (error) {
    console.error('Error assigning profile to user:', error);
    return {
      success: false,
      error: 'Error al asignar perfil',
    };
  }
}

/**
 * Desasignar perfil de un usuario
 */
export async function unassignProfileFromUser(userId: string, profileId: string) {
  try {
    const snapshot = await db
      .collection('userProfiles')
      .where('userId', '==', userId)
      .where('profileId', '==', profileId)
      .get();

    if (snapshot.empty) {
      return {
        success: false,
        error: 'La asignación no existe',
      };
    }

    // Eliminar todas las asignaciones (debería ser solo una)
    const batch = db.batch();
    snapshot.docs.forEach((doc: any) => {
      batch.delete(doc.ref);
    });
    await batch.commit();

    return {
      success: true,
      message: 'Perfil desasignado exitosamente',
    };
  } catch (error) {
    console.error('Error unassigning profile from user:', error);
    return {
      success: false,
      error: 'Error al desasignar perfil',
    };
  }
}

/**
 * Obtener perfiles asignados de un usuario específico
 */
export async function getUserAssignedProfiles(userId: string) {
  try {
    const userProfilesSnapshot = await db
      .collection('userProfiles')
      .where('userId', '==', userId)
      .get();

    const profileIds = userProfilesSnapshot.docs.map((doc: any) => doc.data().profileId);
    
    const profiles = [];
    for (const profileId of profileIds) {
      const profileDoc = await db.collection('accessProfiles').doc(profileId).get();
      if (profileDoc.exists) {
        profiles.push({
          id: profileDoc.id,
          ...profileDoc.data(),
        });
      }
    }

    return {
      success: true,
      data: profiles,
    };
  } catch (error) {
    console.error('Error getting user assigned profiles:', error);
    return {
      success: false,
      error: 'Error al obtener perfiles del usuario',
      data: [],
    };
  }
}

/**
 * =====================================================
 * ACCESOS TEMPORALES
 * =====================================================
 */

/**
 * Obtener todos los accesos temporales
 */
export async function getTemporaryAccesses() {
  try {
    const accessesSnapshot = await db
      .collection('temporaryAccesses')
      .orderBy('createdAt', 'desc')
      .get();

    const accesses = await Promise.all(
      accessesSnapshot.docs.map(async (doc: any) => {
        const data = doc.data();
        
        // Obtener información del usuario
        const userDoc = await db.collection('users').doc(data.userId).get();
        const userData = userDoc.exists ? userDoc.data() : null;
        
        // Obtener información del perfil
        const profileDoc = await db.collection('accessProfiles').doc(data.profileId).get();
        const profileData = profileDoc.exists ? profileDoc.data() : null;
        
        // Calcular estado
        const now = new Date();
        const startDate = new Date(data.startDate);
        const endDate = new Date(data.endDate);
        
        let status: 'active' | 'pending' | 'expired' | 'revoked' = 'pending';
        
        if (data.isRevoked) {
          status = 'revoked';
        } else if (now >= startDate && now <= endDate) {
          status = 'active';
        } else if (now > endDate) {
          status = 'expired';
        }
        
        // Calcular días restantes
        const daysRemaining = Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        
        return {
          id: doc.id,
          userId: data.userId,
          userName: userData?.name || 'Usuario eliminado',
          userEmail: userData?.email || '',
          profileId: data.profileId,
          profileName: profileData?.name || 'Perfil eliminado',
          profileCode: profileData?.code || '',
          startDate: data.startDate,
          endDate: data.endDate,
          reason: data.reason || '',
          createdBy: data.createdBy || 'system',
          createdAt: data.createdAt,
          isRevoked: data.isRevoked || false,
          revokedAt: data.revokedAt || null,
          revokedBy: data.revokedBy || null,
          revokedReason: data.revokedReason || null,
          status,
          daysRemaining: status === 'active' ? daysRemaining : 0,
        };
      })
    );

    return {
      success: true,
      data: accesses,
    };
  } catch (error) {
    console.error('Error getting temporary accesses:', error);
    return {
      success: false,
      error: 'Error al obtener accesos temporales',
      data: [],
    };
  }
}

/**
 * Crear un nuevo acceso temporal
 */
export async function createTemporaryAccess(data: {
  userId: string;
  profileId: string;
  startDate: string;
  endDate: string;
  reason: string;
}) {
  try {
    // Validar fechas
    const start = new Date(data.startDate);
    const end = new Date(data.endDate);
    
    if (end <= start) {
      return {
        success: false,
        error: 'La fecha de fin debe ser posterior a la fecha de inicio',
      };
    }
    
    // Verificar que el usuario existe
    const userDoc = await db.collection('users').doc(data.userId).get();
    if (!userDoc.exists) {
      return {
        success: false,
        error: 'El usuario no existe',
      };
    }
    
    // Verificar que el perfil existe
    const profileDoc = await db.collection('accessProfiles').doc(data.profileId).get();
    if (!profileDoc.exists) {
      return {
        success: false,
        error: 'El perfil no existe',
      };
    }
    
    // Crear el acceso temporal
    await db.collection('temporaryAccesses').add({
      userId: data.userId,
      profileId: data.profileId,
      startDate: data.startDate,
      endDate: data.endDate,
      reason: data.reason,
      createdBy: 'system', // TODO: Obtener del contexto
      createdAt: new Date().toISOString(),
      isRevoked: false,
      revokedAt: null,
      revokedBy: null,
      revokedReason: null,
    });

    return {
      success: true,
      message: 'Acceso temporal creado exitosamente',
    };
  } catch (error) {
    console.error('Error creating temporary access:', error);
    return {
      success: false,
      error: 'Error al crear acceso temporal',
    };
  }
}

/**
 * Renovar/Extender un acceso temporal
 */
export async function extendTemporaryAccess(accessId: string, newEndDate: string) {
  try {
    const accessDoc = await db.collection('temporaryAccesses').doc(accessId).get();
    
    if (!accessDoc.exists) {
      return {
        success: false,
        error: 'El acceso temporal no existe',
      };
    }
    
    const data = accessDoc.data();
    const currentEndDate = new Date(data?.endDate);
    const newEnd = new Date(newEndDate);
    
    if (newEnd <= currentEndDate) {
      return {
        success: false,
        error: 'La nueva fecha debe ser posterior a la fecha actual de expiración',
      };
    }
    
    await db.collection('temporaryAccesses').doc(accessId).update({
      endDate: newEndDate,
      extendedAt: new Date().toISOString(),
      extendedBy: 'system', // TODO: Obtener del contexto
    });

    return {
      success: true,
      message: 'Acceso temporal extendido exitosamente',
    };
  } catch (error) {
    console.error('Error extending temporary access:', error);
    return {
      success: false,
      error: 'Error al extender acceso temporal',
    };
  }
}

/**
 * Revocar un acceso temporal
 */
export async function revokeTemporaryAccess(accessId: string, reason: string) {
  try {
    const accessDoc = await db.collection('temporaryAccesses').doc(accessId).get();
    
    if (!accessDoc.exists) {
      return {
        success: false,
        error: 'El acceso temporal no existe',
      };
    }
    
    await db.collection('temporaryAccesses').doc(accessId).update({
      isRevoked: true,
      revokedAt: new Date().toISOString(),
      revokedBy: 'system', // TODO: Obtener del contexto
      revokedReason: reason,
    });

    return {
      success: true,
      message: 'Acceso temporal revocado exitosamente',
    };
  } catch (error) {
    console.error('Error revoking temporary access:', error);
    return {
      success: false,
      error: 'Error al revocar acceso temporal',
    };
  }
}

/**
 * Eliminar un acceso temporal
 */
export async function deleteTemporaryAccess(accessId: string) {
  try {
    await db.collection('temporaryAccesses').doc(accessId).delete();

    return {
      success: true,
      message: 'Acceso temporal eliminado exitosamente',
    };
  } catch (error) {
    console.error('Error deleting temporary access:', error);
    return {
      success: false,
      error: 'Error al eliminar acceso temporal',
    };
  }
}

// ========================================================================================
// ACCESS REQUESTS - Solicitudes de Acceso
// ========================================================================================

/**
 * Obtiene todas las solicitudes de acceso con información completa
 * Filtra según el rol del usuario (se debe pasar el userEmail y userRole)
 */
export async function getAccessRequests(userEmail?: string, userRole?: string) {
  try {
    let requestsSnapshot;

    // Admin y SuperAdmin ven todas las solicitudes
    if (userRole === 'admin' || userRole === 'superadmin') {
      requestsSnapshot = await db.collection('accessRequests').orderBy('createdAt', 'desc').get();
    } else if (userEmail) {
      // Otros roles solo ven sus propias solicitudes
      requestsSnapshot = await db
        .collection('accessRequests')
        .where('createdBy', '==', userEmail)
        .orderBy('createdAt', 'desc')
        .get();
    } else {
      // Si no hay email, retornar todas (fallback)
      requestsSnapshot = await db.collection('accessRequests').orderBy('createdAt', 'desc').get();
    }

    const requests = [];
    for (const docSnap of requestsSnapshot.docs) {
      const data = docSnap.data();

      // Obtener información del beneficiario (usuario que recibirá los permisos)
      const beneficiaryDoc = await db.collection('users').doc(data.beneficiaryId).get();
      const beneficiaryData = beneficiaryDoc.data();

      // Obtener información del perfil solicitado
      const profileDoc = await db.collection('accessProfiles').doc(data.profileId).get();
      const profileData = profileDoc.data();

      // Obtener información del revisor si existe
      let reviewerName = null;
      if (data.reviewedBy) {
        const reviewerDoc = await db.collection('users').doc(data.reviewedBy).get();
        const reviewerData = reviewerDoc.data();
        reviewerName = reviewerData?.name || 'Usuario Desconocido';
      }

      requests.push({
        id: docSnap.id,
        createdBy: data.createdBy || 'Desconocido',
        createdByName: data.createdByName || 'Usuario Desconocido',
        beneficiaryId: data.beneficiaryId,
        beneficiaryName: beneficiaryData?.name || 'Usuario Desconocido',
        beneficiaryEmail: beneficiaryData?.email || '',
        profileId: data.profileId,
        profileName: profileData?.name || 'Perfil Desconocido',
        profileCode: profileData?.code || '',
        isTemporary: data.isTemporary || false,
        startDate: data.startDate || null,
        endDate: data.endDate || null,
        reason: data.reason || '',
        status: data.status || 'pending',
        priority: data.priority || 'normal',
        createdAt: data.createdAt || new Date().toISOString(),
        reviewedBy: data.reviewedBy || null,
        reviewedByName: reviewerName,
        reviewedAt: data.reviewedAt || null,
        reviewComments: data.reviewComments || null,
      });
    }

    return {
      success: true,
      data: requests,
    };
  } catch (error) {
    console.error('Error fetching access requests:', error);
    return {
      success: false,
      error: 'No se pudieron cargar las solicitudes de acceso',
      data: [],
    };
  }
}

/**
 * Crea una nueva solicitud de acceso
 * Puede crear solicitud para sí mismo o para otro usuario (beneficiario)
 */
export async function createAccessRequest({
  beneficiaryId,
  profileId,
  isTemporary,
  startDate,
  endDate,
  reason,
  priority = 'normal',
  currentUserEmail,
  currentUserName,
}: {
  beneficiaryId?: string;
  profileId: string;
  isTemporary: boolean;
  startDate?: string;
  endDate?: string;
  reason: string;
  priority?: 'low' | 'normal' | 'high' | 'urgent';
  currentUserEmail: string;
  currentUserName: string;
}) {
  try {
    // Si no se especifica beneficiario, la solicitud es para el mismo usuario
    const finalBeneficiaryId = beneficiaryId || currentUserEmail.replace('@', '_').replace('.', '_');

    // Verificar que el beneficiario existe
    const beneficiaryDoc = await db.collection('users').doc(finalBeneficiaryId).get();
    if (!beneficiaryDoc.exists) {
      return {
        success: false,
        error: 'El usuario beneficiario no existe',
      };
    }

    // Verificar que el perfil existe
    const profileDoc = await db.collection('accessProfiles').doc(profileId).get();
    if (!profileDoc.exists) {
      return {
        success: false,
        error: 'El perfil de acceso no existe',
      };
    }

    // Validar fechas si es temporal
    if (isTemporary) {
      if (!startDate || !endDate) {
        return {
          success: false,
          error: 'Debes especificar fechas de inicio y fin para accesos temporales',
        };
      }

      const start = new Date(startDate);
      const end = new Date(endDate);

      if (end <= start) {
        return {
          success: false,
          error: 'La fecha de fin debe ser posterior a la fecha de inicio',
        };
      }
    }

    // Verificar si ya existe una solicitud pendiente para este beneficiario y perfil
    const existingRequests = await db
      .collection('accessRequests')
      .where('beneficiaryId', '==', finalBeneficiaryId)
      .where('profileId', '==', profileId)
      .where('status', '==', 'pending')
      .get();

    if (!existingRequests.empty) {
      return {
        success: false,
        error: 'Ya existe una solicitud pendiente para este usuario y perfil',
      };
    }

    const beneficiaryData = beneficiaryDoc.data();

    // Crear la solicitud
    const requestData = {
      beneficiaryId: finalBeneficiaryId,
      beneficiaryName: beneficiaryData?.name || 'Desconocido',
      profileId,
      isTemporary,
      startDate: isTemporary ? startDate : null,
      endDate: isTemporary ? endDate : null,
      reason,
      priority,
      status: 'pending',
      createdAt: new Date().toISOString(),
      createdBy: currentUserEmail,
      createdByName: currentUserName,
    };

    const docRef = await db.collection('accessRequests').add(requestData);

    return {
      success: true,
      message: 'Solicitud de acceso creada exitosamente',
      data: { id: docRef.id, ...requestData },
    };
  } catch (error) {
    console.error('Error creating access request:', error);
    return {
      success: false,
      error: 'No se pudo crear la solicitud de acceso',
    };
  }
}

/**
 * Aprueba una solicitud de acceso
 * Solo Admin y SuperAdmin pueden aprobar
 */
export async function approveAccessRequest(
  requestId: string,
  userRole: string,
  userId: string,
  comments?: string
) {
  try {
    // Validar que el usuario tiene permisos para aprobar
    if (userRole !== 'admin' && userRole !== 'superadmin') {
      return {
        success: false,
        error: 'No tienes permisos para aprobar solicitudes',
      };
    }

    const requestRef = db.collection('accessRequests').doc(requestId);
    const requestDoc = await requestRef.get();

    if (!requestDoc.exists) {
      return {
        success: false,
        error: 'La solicitud no existe',
      };
    }

    const requestData = requestDoc.data();

    if (requestData?.status !== 'pending') {
      return {
        success: false,
        error: 'La solicitud ya fue procesada',
      };
    }

    // Actualizar la solicitud
    await requestRef.update({
      status: 'approved',
      reviewedBy: userId,
      reviewedAt: new Date().toISOString(),
      reviewComments: comments || null,
    });

    // Si es temporal, crear el acceso temporal
    if (requestData?.isTemporary) {
      await createTemporaryAccess({
        userId: requestData.beneficiaryId,
        profileId: requestData.profileId,
        startDate: requestData.startDate,
        endDate: requestData.endDate,
        reason: `Aprobado desde solicitud: ${requestData.reason}`,
      });
    } else {
      // Si es permanente, asignar el perfil directamente
      await assignProfileToUser(requestData?.beneficiaryId, requestData?.profileId);
    }

    return {
      success: true,
      message: 'Solicitud aprobada exitosamente',
    };
  } catch (error) {
    console.error('Error approving access request:', error);
    return {
      success: false,
      error: 'No se pudo aprobar la solicitud',
    };
  }
}

/**
 * Rechaza una solicitud de acceso
 * Solo Admin y SuperAdmin pueden rechazar
 */
export async function rejectAccessRequest(
  requestId: string,
  userRole: string,
  userId: string,
  comments: string
) {
  try {
    // Validar que el usuario tiene permisos para rechazar
    if (userRole !== 'admin' && userRole !== 'superadmin') {
      return {
        success: false,
        error: 'No tienes permisos para rechazar solicitudes',
      };
    }

    if (!comments) {
      return {
        success: false,
        error: 'Debes proporcionar un motivo de rechazo',
      };
    }

    const requestRef = db.collection('accessRequests').doc(requestId);
    const requestDoc = await requestRef.get();

    if (!requestDoc.exists) {
      return {
        success: false,
        error: 'La solicitud no existe',
      };
    }

    const requestData = requestDoc.data();

    if (requestData?.status !== 'pending') {
      return {
        success: false,
        error: 'La solicitud ya fue procesada',
      };
    }

    await requestRef.update({
      status: 'rejected',
      reviewedBy: userId,
      reviewedAt: new Date().toISOString(),
      reviewComments: comments,
    });

    return {
      success: true,
      message: 'Solicitud rechazada',
    };
  } catch (error) {
    console.error('Error rejecting access request:', error);
    return {
      success: false,
      error: 'No se pudo rechazar la solicitud',
    };
  }
}

/**
 * Cancela una solicitud de acceso
 * Solo el creador de la solicitud puede cancelar (o Admin/SuperAdmin)
 */
export async function cancelAccessRequest(
  requestId: string,
  userEmail: string,
  userRole: string
) {
  try {
    const requestRef = db.collection('accessRequests').doc(requestId);
    const requestDoc = await requestRef.get();

    if (!requestDoc.exists) {
      return {
        success: false,
        error: 'La solicitud no existe',
      };
    }

    const requestData = requestDoc.data();

    // Puede cancelar si es el creador o si es Admin/SuperAdmin
    const canCancel = 
      requestData?.createdBy === userEmail ||
      userRole === 'admin' ||
      userRole === 'superadmin';

    if (!canCancel) {
      return {
        success: false,
        error: 'Solo puedes cancelar tus propias solicitudes',
      };
    }

    if (requestData?.status !== 'pending') {
      return {
        success: false,
        error: 'Solo se pueden cancelar solicitudes pendientes',
      };
    }

    await requestRef.update({
      status: 'cancelled',
      cancelledAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: 'Solicitud cancelada',
    };
  } catch (error) {
    console.error('Error cancelling access request:', error);
    return {
      success: false,
      error: 'No se pudo cancelar la solicitud',
    };
  }
}

/**
 * Elimina una solicitud de acceso
 * Solo Admin y SuperAdmin pueden eliminar
 */
export async function deleteAccessRequest(requestId: string, userRole: string) {
  try {
    // Validar que el usuario tiene permisos para eliminar
    if (userRole !== 'admin' && userRole !== 'superadmin') {
      return {
        success: false,
        error: 'No tienes permisos para eliminar solicitudes',
      };
    }

    const requestRef = db.collection('accessRequests').doc(requestId);
    const requestDoc = await requestRef.get();

    if (!requestDoc.exists) {
      return {
        success: false,
        error: 'La solicitud no existe',
      };
    }

    await requestRef.delete();

    return {
      success: true,
      message: 'Solicitud eliminada exitosamente',
    };
  } catch (error) {
    console.error('Error deleting access request:', error);
    return {
      success: false,
      error: 'No se pudo eliminar la solicitud',
    };
  }
}

/**
 * =====================================================
 * ASIGNACIÓN DE PERMISOS POR NIVEL DE ACCESO
 * =====================================================
 */

/**
 * Guardar asignación de permisos por nivel
 */
export async function saveLevelPermissions(data: {
  levelPermissions: Record<string, string[]>;
  system: string;
}) {
  try {
    const { levelPermissions, system } = data;

    // Crear/actualizar documento para cada nivel
    const batch = db.batch();
    const levels = ['SA', 'A', 'RW', 'R', 'AU', 'X'];

    for (const level of levels) {
      const docRef = db
        .collection('levelPermissions')
        .doc(`${system}_${level}`);

      batch.set(docRef, {
        level,
        system,
        permissions: levelPermissions[level] || [],
        count: (levelPermissions[level] || []).length,
        updatedAt: new Date().toISOString(),
      }, { merge: true });
    }

    await batch.commit();

    // Invalidar caché de perfiles de acceso ya que necesitan actualizarse
    invalidateCache('accessProfiles');
    invalidateCache('levelPermissions');

    return {
      success: true,
      message: 'Permisos guardados exitosamente',
    };
  } catch (error) {
    console.error('Error saving level permissions:', error);
    return {
      success: false,
      error: 'Error al guardar permisos por nivel',
    };
  }
}

/**
 * Obtener permisos asignados a un nivel
 */
export async function getLevelPermissions(level: string, system: string = 'accessmatrix') {
  try {
    const doc = await db
      .collection('levelPermissions')
      .doc(`${system}_${level}`)
      .get();

    if (!doc.exists) {
      return {
        success: true,
        data: {
          level,
          system,
          permissions: [],
          count: 0,
        },
      };
    }

    return {
      success: true,
      data: doc.data(),
    };
  } catch (error) {
    console.error('Error getting level permissions:', error);
    return {
      success: false,
      error: 'Error al obtener permisos del nivel',
      data: { level, system, permissions: [], count: 0 },
    };
  }
}

/**
 * Obtener todos los permisos de todos los niveles para un sistema
 */
export async function getAllLevelPermissions(system: string = 'accessmatrix') {
  try {
    const snapshot = await db
      .collection('levelPermissions')
      .where('system', '==', system)
      .get();

    const allPermissions: Record<string, any> = {};

    snapshot.docs.forEach(doc => {
      const data = doc.data();
      allPermissions[data.level] = data.permissions || [];
    });

    return {
      success: true,
      data: allPermissions,
    };
  } catch (error) {
    console.error('Error getting all level permissions:', error);
    return {
      success: false,
      error: 'Error al obtener permisos',
      data: {},
    };
  }
}
