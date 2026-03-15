"use server";

import { revalidatePath } from 'next/cache';
import { createAuditLog } from './audit-actions';
import { getDb } from '@/src/firebase/init-server-stub';
import type { User, Role, Access, Category } from '@/app/lib/definitions';
import { logUserActivity, logAccessChange, logSecurityEvent } from './security-logging-actions';
import { runAnomalyDetection } from './anomaly-detection';

// Data Fetching Functions
export async function getAllUsers(): Promise<User[]> {
    try {
        const { firestore } = await getDb();
        const usersSnapshot = await firestore.collection('users').get();
        return usersSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as User));
    } catch (error) {
        console.error('Error fetching users:', error);
        return [];
    }
}

export async function getAllRoles(): Promise<Role[]> {
    try {
        const { firestore } = await getDb();
        const rolesSnapshot = await firestore.collection('roles').get();
        return rolesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Role));
    } catch (error) {
        console.error('Error fetching roles:', error);
        return [];
    }
}

export async function getAllAccesses(): Promise<Access[]> {
    try {
        const { firestore } = await getDb();
        const accessesSnapshot = await firestore.collection('accesses').get();
        return accessesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Access));
    } catch (error) {
        console.error('Error fetching accesses:', error);
        return [];
    }
}

export async function getAllCategories(): Promise<Category[]> {
    try {
        const { firestore } = await getDb();
        const categoriesSnapshot = await firestore.collection('categories').get();
        return categoriesSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as Category));
    } catch (error) {
        console.error('Error fetching categories:', error);
        return [];
    }
}

// Role Management
export async function createRole(actorId: string, actorEmail: string, name: string) {
    try {
        const { firestore } = await getDb();
        const newRoleRef = firestore.collection('roles').doc();
        const newRole = { id: newRoleRef.id, name, description: '', accessIds: [] };
        await newRoleRef.set(newRole);

        await createAuditLog(actorId, actorEmail, 'CREATE', 'Role', newRoleRef.id, { name });

        // Security Logging
        await logSecurityEvent(
            'info',
            'access_control',
            `Nuevo rol creado: ${name}`,
            actorId,
            actorEmail,
            undefined,
            { roleId: newRoleRef.id, roleName: name, action: 'create' }
        );

        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'ROLE_CREATED');

        revalidatePath('/roles');
        revalidatePath('/audit');
        return { success: true, roleId: newRoleRef.id };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function updateRoleAccesses(actorId: string, actorEmail: string, roleId: string, oldAccessIds: string[], newAccessIds: string[]) {
    try {
        const { firestore } = await getDb();
        const roleRef = firestore.collection('roles').doc(roleId);
        await roleRef.update({ accessIds: newAccessIds });

        const roleDoc = await roleRef.get();
        const roleData = roleDoc.data();

        await createAuditLog(actorId, actorEmail, 'UPDATE', 'Role', roleId, { name: roleData?.name, accessIds: { from: oldAccessIds, to: newAccessIds } });

        // Security Logging
        await logAccessChange(
            actorId,
            actorEmail,
            'update',
            'Role',
            roleId,
            roleData?.name || roleId,
            actorId,
            actorEmail,
            { oldAccessIds, newAccessIds }
        );

        await logSecurityEvent(
            'warning',
            'access_control',
            `Permisos actualizados para rol ${roleData?.name}`,
            actorId,
            actorEmail,
            undefined,
            { roleId, roleName: roleData?.name, accessesChanged: newAccessIds.length - oldAccessIds.length }
        );

        // Run anomaly detection for privilege changes
        await runAnomalyDetection(actorId, actorEmail, 'ROLE_PERMISSIONS_UPDATED');

        revalidatePath('/roles');
        revalidatePath('/audit');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function updateRoleName(actorId: string, actorEmail: string, roleId: string, oldName: string, newName: string) {
    try {
        const { firestore } = await getDb();
        const roleRef = firestore.collection('roles').doc(roleId);
        await roleRef.update({ name: newName });
        
        await createAuditLog(actorId, actorEmail, 'UPDATE', 'Role', roleId, { name: { from: oldName, to: newName }});
        revalidatePath('/roles');
        revalidatePath('/audit');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteRole(actorId: string, actorEmail: string, roleId: string) {
    const { firestore } = await getDb();
    const batch = firestore.batch();
    try {
        const roleRef = firestore.collection('roles').doc(roleId);
        const roleDoc = await roleRef.get();
        const roleData = roleDoc.data();

        // Find users with this role and set their roleId to a default/null value
        const usersQuery = firestore.collection('users').where('roleId', '==', roleId);
        const usersSnapshot = await usersQuery.get();
        usersSnapshot.forEach(userDoc => {
            batch.update(userDoc.ref, { roleId: '' }); // Or a default role ID
        });

        batch.delete(roleRef);
        await batch.commit();

        await createAuditLog(actorId, actorEmail, 'DELETE', 'Role', roleId, { deleted: { name: roleData?.name } });

        // Security Logging
        await logSecurityEvent(
            'critical',
            'access_control',
            `Rol eliminado: ${roleData?.name}`,
            actorId,
            actorEmail,
            undefined,
            { roleId, roleName: roleData?.name, usersAffected: usersSnapshot.size, action: 'delete' }
        );

        // Run anomaly detection for critical deletion
        await runAnomalyDetection(actorId, actorEmail, 'ROLE_DELETED');

        revalidatePath('/roles');
        revalidatePath('/audit');
        revalidatePath('/audit');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

// Category Management
export async function createCategory(actorId: string, actorEmail: string, name: string) {
    try {
        const { firestore } = await getDb();
        const newCatRef = firestore.collection('categories').doc();
        const newCategory = { id: newCatRef.id, name, description: '' };
        await newCatRef.set(newCategory);

        await createAuditLog(actorId, actorEmail, 'CREATE', 'Category', newCatRef.id, { name });

        // Security Logging
        await logSecurityEvent(
            'info',
            'access_control',
            `Nueva categoría de sistema creada: ${name}`,
            actorId,
            actorEmail,
            undefined,
            { categoryId: newCatRef.id, categoryName: name, action: 'create' }
        );

        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'CATEGORY_CREATED');

        revalidatePath('/settings');
        revalidatePath('/audit');
        return { success: true, categoryId: newCatRef.id };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function updateCategory(actorId: string, actorEmail: string, categoryId: string, oldName: string, newName: string) {
    try {
        const { firestore } = await getDb();
        await firestore.collection('categories').doc(categoryId).update({ name: newName });
        await createAuditLog(actorId, actorEmail, 'UPDATE', 'Category', categoryId, { name: { from: oldName, to: newName } });
        revalidatePath('/settings');
        revalidatePath('/audit');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteCategory(actorId: string, actorEmail: string, categoryId: string) {
    const { firestore } = await getDb();
    const batch = firestore.batch();
    try {
        const catRef = firestore.collection('categories').doc(categoryId);
        const catDoc = await catRef.get();
        const catData = catDoc.data();

        // Find accesses in this category and delete them
        const accessesQuery = firestore.collection('accesses').where('categoryId', '==', categoryId);
        const accessesSnapshot = await accessesQuery.get();
        accessesSnapshot.forEach(accessDoc => {
            batch.delete(accessDoc.ref);
            // Optional: Also remove this accessId from any roles that have it
        });

        batch.delete(catRef);
        await batch.commit();

        await createAuditLog(actorId, actorEmail, 'DELETE', 'Category', categoryId, { deleted: { name: catData?.name } });

        // Security Logging
        await logSecurityEvent(
            'critical',
            'access_control',
            `Categoría de sistema eliminada: ${catData?.name}`,
            actorId,
            actorEmail,
            undefined,
            { categoryId, categoryName: catData?.name, accessesDeleted: accessesSnapshot.size, action: 'delete' }
        );

        // Run anomaly detection for critical deletion
        await runAnomalyDetection(actorId, actorEmail, 'CATEGORY_DELETED');

        revalidatePath('/settings');
        revalidatePath('/roles');
        revalidatePath('/audit');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}


// Access Management
export async function createAccess(actorId: string, actorEmail: string, name: string, categoryId: string) {
    try {
        const { firestore } = await getDb();
        const newAccessRef = firestore.collection('accesses').doc();
        const newAccess = { id: newAccessRef.id, name, categoryId, description: '' };
        await newAccessRef.set(newAccess);

        const catDoc = await firestore.collection('categories').doc(categoryId).get();
        const catData = catDoc.data();

        await createAuditLog(actorId, actorEmail, 'CREATE', 'Access', newAccessRef.id, { name, category: { id: categoryId, name: catData?.name } });

        // Security Logging
        await logSecurityEvent(
            'info',
            'access_control',
            `Nuevo acceso creado: ${name} en categoría ${catData?.name}`,
            actorId,
            actorEmail,
            undefined,
            { accessId: newAccessRef.id, accessName: name, categoryId, categoryName: catData?.name, action: 'create' }
        );

        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'ACCESS_CREATED');

        revalidatePath('/settings');
        revalidatePath('/audit');
        return { success: true, accessId: newAccessRef.id };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function updateAccess(actorId: string, actorEmail: string, accessId: string, oldName: string, newName: string) {
    try {
        const { firestore } = await getDb();
        await firestore.collection('accesses').doc(accessId).update({ name: newName });
        await createAuditLog(actorId, actorEmail, 'UPDATE', 'Access', accessId, { name: { from: oldName, to: newName } });
        revalidatePath('/settings');
        revalidatePath('/audit');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function deleteAccess(actorId: string, actorEmail: string, accessId: string) {
    const { firestore } = await getDb();
    const batch = firestore.batch();
    try {
        const accessRef = firestore.collection('accesses').doc(accessId);
        const accessDoc = await accessRef.get();
        const accessData = accessDoc.data();

        // Remove the accessId from all roles that have it
        const rolesQuery = firestore.collection('roles').where('accessIds', 'array-contains', accessId);
        const rolesSnapshot = await rolesQuery.get();
        rolesSnapshot.forEach(roleDoc => {
            const currentAccessIds = roleDoc.data()?.accessIds || [];
            const newAccessIds = currentAccessIds.filter((id: string) => id !== accessId);
            batch.update(roleDoc.ref, { accessIds: newAccessIds });
        });

        batch.delete(accessRef);
        await batch.commit();
        
        await createAuditLog(actorId, actorEmail, 'DELETE', 'Access', accessId, { deleted: { name: accessData?.name } });

        // Security Logging
        await logSecurityEvent(
            'warning',
            'access_control',
            `Acceso eliminado: ${accessData?.name}`,
            actorId,
            actorEmail,
            undefined,
            { accessId, accessName: accessData?.name, rolesAffected: rolesSnapshot.size, action: 'delete' }
        );

        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'ACCESS_DELETED');

        revalidatePath('/settings');
        revalidatePath('/roles');
        revalidatePath('/audit');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

/**
 * FUNCIÓN TEMPORAL: Eliminar múltiples roles en lote
 * Esta función es para desarrollo/testing y debería removerse en producción
 */
export async function bulkDeleteRoles(actorId: string, actorEmail: string, roleIds: string[]) {
    const { firestore } = await getDb();
    const batch = firestore.batch();
    try {
        let deletedCount = 0;
        
        for (const roleId of roleIds) {
            const roleRef = firestore.collection('roles').doc(roleId);
            const roleDoc = await roleRef.get();
            
            if (roleDoc.exists) {
                const roleData = roleDoc.data();
                
                // Limpiar usuarios con este rol
                const usersQuery = firestore.collection('users').where('roleId', '==', roleId);
                const usersSnapshot = await usersQuery.get();
                usersSnapshot.forEach(userDoc => {
                    batch.update(userDoc.ref, { roleId: '' });
                });
                
                batch.delete(roleRef);
                deletedCount++;
                
                // Audit log para cada rol
                await createAuditLog(actorId, actorEmail, 'DELETE', 'Role', roleId, { 
                    deleted: { name: roleData?.name },
                    batchOperation: true 
                });
            }
        }
        
        await batch.commit();
        
        // Security Logging
        await logSecurityEvent(
            'critical',
            'access_control',
            `${deletedCount} roles eliminados en lote (FUNCIÓN TEMPORAL)`,
            actorId,
            actorEmail,
            undefined,
            { rolesDeleted: deletedCount, roleIds, action: 'bulk_delete_temporary' }
        );
        
        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'BULK_DELETE_ROLES');
        
        revalidatePath('/roles');
        revalidatePath('/audit');
        
        return { success: true, message: `${deletedCount} roles eliminados correctamente` };
    } catch (error: any) {
        console.error('Error en eliminación en lote:', error);
        return { success: false, error: error.message };
    }
}
