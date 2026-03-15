/**
 * Server Actions para Matriz IAM
 * Gestión de permisos rol-sistema
 */

'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/firebase-admin';

// ======================== TYPES ========================

export type AccessLevel = 'A' | 'RW' | 'R' | 'X'; // Admin, ReadWrite, Read, No Access

export interface RoleSystemPermission {
  id: string;
  roleId: string;
  roleName?: string;
  systemId: string;
  systemName?: string;
  accessLevel: AccessLevel;
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
  updatedBy?: string;
}

interface ActionResult<T = void> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

// ======================== OBTENER DATOS PARA LA MATRIZ ========================

/**
 * Obtener todas las asignaciones de permisos rol-sistema
 */
export async function getIamMatrixData(): Promise<ActionResult<{
  permissions: RoleSystemPermission[];
  roles: Array<{ id: string; name: string }>;
  systems: Array<{ id: string; name: string }>;
}>> {
  try {
    // Obtener roles
    const rolesSnapshot = await db.collection('roles').get();
    const roles = rolesSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));

    // Obtener sistemas/categorías
    const systemsSnapshot = await db.collection('categories').get();
    const systems = systemsSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name || '',
    }));

    // Obtener permisos rol-sistema
    const permissionsSnapshot = await db.collection('roleSystemPermissions').get();
    const permissions: RoleSystemPermission[] = permissionsSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        roleId: data.roleId,
        roleName: roles.find(r => r.id === data.roleId)?.name,
        systemId: data.systemId,
        systemName: systems.find(s => s.id === data.systemId)?.name,
        accessLevel: data.accessLevel,
        createdAt: data.createdAt,
        createdBy: data.createdBy,
        updatedAt: data.updatedAt,
        updatedBy: data.updatedBy,
      };
    });

    return {
      success: true,
      data: {
        permissions,
        roles: roles.sort((a, b) => a.name.localeCompare(b.name)),
        systems: systems.sort((a, b) => a.name.localeCompare(b.name)),
      },
    };
  } catch (error) {
    console.error('Error al obtener datos de matriz IAM:', error);
    return {
      success: false,
      error: 'Error al obtener los datos de la matriz',
      data: {
        permissions: [],
        roles: [],
        systems: [],
      },
    };
  }
}

// ======================== ACTUALIZAR PERMISOS ========================

/**
 * Actualizar permiso de un rol en un sistema
 */
export async function updateRoleSystemPermission(
  roleId: string,
  systemId: string,
  accessLevel: AccessLevel,
  updatedBy: string
): Promise<ActionResult<string>> {
  try {
    // Buscar si ya existe este permiso
    const existingSnapshot = await db
      .collection('roleSystemPermissions')
      .where('roleId', '==', roleId)
      .where('systemId', '==', systemId)
      .limit(1)
      .get();

    if (!existingSnapshot.empty) {
      // Actualizar existente
      const docId = existingSnapshot.docs[0].id;
      await db.collection('roleSystemPermissions').doc(docId).update({
        accessLevel,
        updatedAt: new Date().toISOString(),
        updatedBy,
      });
      
      revalidatePath('/access/management');
      return {
        success: true,
        message: `Permiso actualizado`,
        data: docId,
      };
    } else {
      // Crear nuevo
      const docRef = await db.collection('roleSystemPermissions').add({
        roleId,
        systemId,
        accessLevel,
        createdAt: new Date().toISOString(),
        createdBy: updatedBy,
      });

      revalidatePath('/access/management');
      return {
        success: true,
        message: `Permiso creado`,
        data: docRef.id,
      };
    }
  } catch (error) {
    console.error('Error al actualizar permiso:', error);
    return {
      success: false,
      error: 'Error al actualizar el permiso',
    };
  }
}

/**
 * Eliminar permiso de un rol en un sistema
 */
export async function deleteRoleSystemPermission(
  roleId: string,
  systemId: string
): Promise<ActionResult> {
  try {
    const existingSnapshot = await db
      .collection('roleSystemPermissions')
      .where('roleId', '==', roleId)
      .where('systemId', '==', systemId)
      .limit(1)
      .get();

    if (!existingSnapshot.empty) {
      await db
        .collection('roleSystemPermissions')
        .doc(existingSnapshot.docs[0].id)
        .delete();

      revalidatePath('/access/management');
      return {
        success: true,
        message: 'Permiso eliminado',
      };
    }

    return {
      success: true,
      message: 'Permiso no encontrado',
    };
  } catch (error) {
    console.error('Error al eliminar permiso:', error);
    return {
      success: false,
      error: 'Error al eliminar el permiso',
    };
  }
}

/**
 * Asignar permisos en lote (para importar matriz)
 */
export async function bulkUpdatePermissions(
  permissions: Array<{
    roleId: string;
    systemId: string;
    accessLevel: AccessLevel;
  }>,
  updatedBy: string
): Promise<ActionResult<number>> {
  try {
    let createdCount = 0;

    for (const perm of permissions) {
      const existingSnapshot = await db
        .collection('roleSystemPermissions')
        .where('roleId', '==', perm.roleId)
        .where('systemId', '==', perm.systemId)
        .limit(1)
        .get();

      if (!existingSnapshot.empty) {
        // Actualizar
        await db.collection('roleSystemPermissions').doc(existingSnapshot.docs[0].id).update({
          accessLevel: perm.accessLevel,
          updatedAt: new Date().toISOString(),
          updatedBy,
        });
      } else {
        // Crear
        await db.collection('roleSystemPermissions').add({
          roleId: perm.roleId,
          systemId: perm.systemId,
          accessLevel: perm.accessLevel,
          createdAt: new Date().toISOString(),
          createdBy: updatedBy,
        });
        createdCount++;
      }
    }

    revalidatePath('/access/management');
    return {
      success: true,
      message: `${createdCount} nuevos permisos creados`,
      data: createdCount,
    };
  } catch (error) {
    console.error('Error en actualización en lote:', error);
    return {
      success: false,
      error: 'Error al actualizar permisos en lote',
    };
  }
}
