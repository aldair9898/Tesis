
"use server";

import { revalidatePath } from 'next/cache';
import type { User, UserAccessException, Category, Access } from '@/app/lib/definitions';
import { createAuditLog } from './audit-actions';
import { getDb } from '@/src/firebase/init-server-stub';
import bcrypt from 'bcryptjs';
import { 
    logUserActivity, 
    logPasswordReset, 
    logAccessChange, 
    logSecurityEvent,
    getClientIP,
    getClientUserAgent
} from './security-logging-actions';
import { runAnomalyDetection } from './anomaly-detection';

function generatePassword(length: number = 12): string {
    const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const lowercase = 'abcdefghijklmnopqrstuvwxyz';
    const numbers = '0123456789';
    const symbols = '!@#$%^&*';
    const allChars = uppercase + lowercase + numbers + symbols;
    
    let password = '';
    password += uppercase[Math.floor(Math.random() * uppercase.length)];
    password += lowercase[Math.floor(Math.random() * lowercase.length)];
    password += numbers[Math.floor(Math.random() * numbers.length)];
    password += symbols[Math.floor(Math.random() * symbols.length)];
    
    for (let i = password.length; i < length; i++) {
        password += allChars[Math.floor(Math.random() * allChars.length)];
    }
    
    return password.split('').sort(() => 0.5 - Math.random()).join('');
}

/**
 * Hash a password using bcryptjs
 * @param password Plain text password
 * @returns Hashed password
 */
async function hashPassword(password: string): Promise<string> {
    const saltRounds = 10;
    return bcrypt.hash(password, saltRounds);
}

// This server action is now responsible for the ENTIRE user creation process.
export async function createUser(actorId: string, actorEmail: string, payload: any, allAccesses: Access[], allCategories: Category[]) {
    const { email, password, systemRole, accessExceptions, ...rest } = payload;
    const { auth, firestore } = await getDb();

    try {
        // 1. Create the user in Firebase Authentication using the Admin SDK
        const userRecord = await auth.createUser({
            email: email,
            password: password,
            displayName: `${rest.firstName} ${rest.lastName}`,
            emailVerified: false, // You can set this to true and handle email verification flows if needed
            disabled: false,
        });

        const newUserId = userRecord.uid;

        // 2. Set custom claims (like systemRole) for the new user.
        if (systemRole) {
            await auth.setCustomUserClaims(newUserId, { systemRole });
        }

        // 3. Create the user profile document in Firestore
        const newUserForDb: any = {
            firstName: rest.firstName,
            lastName: rest.lastName,
            email: email,
            dni: rest.dni,
            roleId: rest.roleId,
            isActive: true,
            requiresPasswordChange: true, // Always true on creation
            createdAt: new Date().toISOString(),
            isLocked: false,
            failedLoginAttempts: 0,
        };

        // Only add optional fields if they have values
        if (rest.leader) {
            newUserForDb.leader = rest.leader;
        }

        if (rest.puesto) {
            newUserForDb.puesto = rest.puesto;
        }

        // Only add systemRole if it has a valid value
        if (systemRole) {
            newUserForDb.systemRole = systemRole;
        }

        const userDocRef = firestore.collection('users').doc(newUserId);
        const batch = firestore.batch();

        batch.set(userDocRef, { ...newUserForDb, id: newUserId });

        // 4. Handle any access exceptions
        if (accessExceptions && accessExceptions.length > 0) {
            const exceptionsCollection = userDocRef.collection('accessExceptions');
            accessExceptions.forEach((exception: any) => {
                const newExceptionRef = exceptionsCollection.doc();
                batch.set(newExceptionRef, { ...exception, userId: newUserId, id: newExceptionRef.id });
            });
        }

        // 5. NEW: Create simulated system access records with DIFFERENT passwords per system
        const finalAccessIds = new Set(payload.finalAccessIds || []);
        const matchedAccesses = allAccesses.filter(a => finalAccessIds.has(a.id));
        const relevantCategoryIds = new Set(matchedAccesses.map(a => a.categoryId));
        const relevantCategories = allCategories.filter(c => relevantCategoryIds.has(c.id));

        // Store passwords for each system to return to frontend
        const systemPasswords: Array<{ systemId: string; systemName: string; password: string }> = [];
        
        const systemAccessCollection = userDocRef.collection('systemAccess');
        
        // First pass: generate and hash passwords
        const systemAccessData: Array<{
            categoryId: string;
            data: any;
            plainPassword: string;
        }> = [];
        
        for (const category of relevantCategories) {
            const systemAccessRef = systemAccessCollection.doc(category.id);
            // Find accesses specific to this category
            const accessesInCategory = matchedAccesses.filter(a => a.categoryId === category.id);
            const accessIdsInCategory = accessesInCategory.map(a => a.id);
            
            // Generate a UNIQUE password for this system
            const systemPassword = generatePassword();
            // TODO: Implement password hashing when bcrypt is properly configured
            // const hashedPassword = await hashPassword(systemPassword);
            
            systemPasswords.push({
                systemId: category.id,
                systemName: category.name,
                password: systemPassword
            });
            
            systemAccessData.push({
                categoryId: category.id,
                plainPassword: systemPassword,
                data: {
                    id: category.id,
                    categoryId: category.id,
                    systemName: category.name,
                    password: systemPassword, // Store plain text password for now (TODO: hash with bcrypt)
                    requiresPasswordChange: true,
                    failedLoginAttempts: 0,
                    isLocked: false,
                    accessIds: accessIdsInCategory,
                    // NEW: Store role names for easier lookup
                    roleNames: accessesInCategory.map(a => a.name),
                    roleName: accessesInCategory.length > 0 ? accessesInCategory[0].name : 'User',
                }
            });
        }
        
        // Second pass: batch write hashed passwords
        systemAccessData.forEach(item => {
            const systemAccessRef = systemAccessCollection.doc(item.categoryId);
            batch.set(systemAccessRef, item.data);
        });
        
        await batch.commit();
        
        // 6. Create audit log
        await createAuditLog(
            actorId,
            actorEmail,
            'CREATE',
            'User',
            newUserId,
            { created: { email: email, roleId: payload.roleId, name: `${payload.firstName} ${payload.lastName}` } }
        );

        // Log to security collections
        const fullName = `${payload.firstName} ${payload.lastName}`;
        const clientIP = await getClientIP();
        const clientUserAgent = await getClientUserAgent();
        
        await logUserActivity(
            newUserId,
            email,
            fullName,
            'USER_CREATED',
            `Nuevo usuario creado por ${actorEmail}`,
            clientIP,
            clientUserAgent,
            { email, roleId: payload.roleId, fullName }
        );

        await logSecurityEvent(
            'info',
            'authorization',
            `New user ${email} was created`,
            newUserId,
            email,
            undefined,
            { actorId, actorEmail, action: 'create', roleId: payload.roleId }
        );

        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'USER_CREATED');

        revalidatePath('/');
        revalidatePath('/audit');
        revalidatePath('/systems');
        revalidatePath('/external-systems', 'layout');


        // Return success with the new user's ID and all system passwords
        return { success: true, userId: newUserId, systemPasswords };

    } catch (error: any) {
        console.error("Error creating user:", error);
        // Provide a more specific error message based on the auth error code
        if (error.code === 'auth/email-already-exists') {
            return { success: false, error: 'El correo electrónico ya está en uso por otra cuenta.' };
        }
        if (error.code === 'auth/invalid-password') {
            return { success: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
        }
        if (error.code === 'auth/insufficient-permission') {
             return { success: false, error: 'Error de permisos en el servidor. Verifique los roles de la cuenta de servicio en Google Cloud.' };
        }
        return { success: false, error: error.message || "Ocurrió un error desconocido en el servidor durante la creación del usuario." };
    }
}


export async function updateUser(actorId: string, actorEmail: string, payload: any, allAccesses: Access[], allCategories: Category[]) {
    const { userId, systemRole, accessExceptions, newPassword, requiresPasswordChange, ...rest } = payload;
    const { auth, firestore } = await getDb();

    try {
        const userDocRef = firestore.collection('users').doc(userId);
        
        const userDocSnap = await userDocRef.get();
        if (!userDocSnap.exists) {
            throw new Error("User not found.");
        }
        const beforeData = userDocSnap.data();

        // If resetting password, update Firebase Auth
        if (newPassword) {
            await auth.updateUser(userId, { password: newPassword });
        }

        // Must use Admin SDK to set custom claims.
        const currentUserAuth = await auth.getUser(userId);
        const currentSystemRole = currentUserAuth.customClaims?.['systemRole'];
        // Only update custom claims if systemRole is provided and different
        if (systemRole && systemRole !== currentSystemRole) {
            await auth.setCustomUserClaims(userId, { systemRole });
        }
        
        const updatedUserForDb: any = {
            ...rest,
        };
        
        // If resetting password, mark that user needs to change it
        if (newPassword) {
            updatedUserForDb.requiresPasswordChange = true;
        }
        
        // Remove undefined values to avoid Firestore errors
        Object.keys(updatedUserForDb).forEach(key => {
            if (updatedUserForDb[key] === undefined) {
                delete updatedUserForDb[key];
            }
        });
        
        // Only set systemRole if it's provided and not undefined
        if (systemRole) {
            updatedUserForDb.systemRole = systemRole;
        }
        
        const batch = firestore.batch();
        
        // Update user document - only if there are fields to update
        if (Object.keys(updatedUserForDb).length > 0) {
            batch.update(userDocRef, updatedUserForDb);
        }

        // Update access exceptions
        const exceptionsCollection = userDocRef.collection('accessExceptions');
        const existingExceptionsSnap = await exceptionsCollection.get();
        existingExceptionsSnap.forEach(doc => {
            batch.delete(doc.ref);
        });
        
        accessExceptions.forEach((exception: any) => {
            const newExceptionRef = exceptionsCollection.doc();
            batch.set(newExceptionRef, { ...exception, id: newExceptionRef.id, userId: userId });
        });

        // Regenerate systemAccess records based on final access IDs
        const finalAccessIds = new Set(payload.finalAccessIds || []);
        
        const matchedAccessesUpdate = allAccesses.filter(a => finalAccessIds.has(a.id));
        
        const relevantCategoryIds = new Set(matchedAccessesUpdate.map(a => a.categoryId));
        const relevantCategories = allCategories.filter(c => relevantCategoryIds.has(c.id));

        const systemAccessCollection = userDocRef.collection('systemAccess');
        const existingSystemAccessSnap = await systemAccessCollection.get();
        
        // Create a map of existing systemAccess docs
        const existingSystemAccessMap = new Map<string, any>();
        existingSystemAccessSnap.forEach(doc => {
            existingSystemAccessMap.set(doc.id, doc.data());
        });
        
        // Track newly generated passwords for systems being added
        const newSystemPasswords: Array<{ systemId: string; systemName: string; password: string }> = [];

        // For each category, either update or create systemAccess doc
        // First pass: prepare all data with hashed passwords
        const systemAccessUpdates: Array<{
            categoryId: string;
            plainPassword?: string; // Only for new systems, to return to frontend
            data: any;
        }> = [];
        
        for (const category of relevantCategories) {
            const systemAccessRef = systemAccessCollection.doc(category.id);
            // Find all accesses in this category that the user has
            const accessesInCategory = matchedAccessesUpdate.filter(a => a.categoryId === category.id);
            const accessIdsInCategory = accessesInCategory.map(a => a.id);
            
            // Check if this system access existed before
            const existingDoc = existingSystemAccessMap.get(category.id);
            
            let passwordToUse: string;
            let passwordToStore: string;
            let requiresPasswordChangeFlag: boolean;
            
            if (newPassword) {
                // Admin explicitly resetting password for ALL systems
                passwordToUse = newPassword;
                passwordToStore = newPassword; // Store plain text for now (TODO: hash with bcrypt)
                requiresPasswordChangeFlag = true;
            } else if (existingDoc) {
                // Access already existed, preserve old password
                passwordToUse = existingDoc.password;
                passwordToStore = existingDoc.password;
                requiresPasswordChangeFlag = existingDoc?.requiresPasswordChange || false;
            } else {
                // Access is NEW (was removed and re-added) - generate UNIQUE password for this system
                const plainPassword = generatePassword();
                passwordToUse = plainPassword;
                passwordToStore = plainPassword; // Store plain text for now (TODO: hash with bcrypt)
                requiresPasswordChangeFlag = true;
                // Store the new password for this system (plain text for display only)
                newSystemPasswords.push({
                    systemId: category.id,
                    systemName: category.name,
                    password: plainPassword
                });
            }
            
            const failedLoginAttempts = existingDoc?.failedLoginAttempts || 0;
            const isLocked = existingDoc?.isLocked || false;
            
            systemAccessUpdates.push({
                categoryId: category.id,
                data: {
                    id: category.id,
                    categoryId: category.id,
                    systemName: category.name,
                    password: passwordToStore, // Store hashed password
                    accessIds: accessIdsInCategory,
                    // NEW: Store role names for easier lookup
                    roleNames: accessesInCategory.map(a => a.name),
                    roleName: accessesInCategory.length > 0 ? accessesInCategory[0].name : 'User',
                    requiresPasswordChange: requiresPasswordChangeFlag,
                    failedLoginAttempts: failedLoginAttempts,
                    isLocked: isLocked,
                }
            });
        }
        
        // Second pass: batch write all systemAccess updates
        systemAccessUpdates.forEach(item => {
            const systemAccessRef = systemAccessCollection.doc(item.categoryId);
            batch.set(systemAccessRef, item.data);
        });

        // Delete systemAccess docs for categories that user no longer has access to
        existingSystemAccessSnap.forEach(doc => {
            if (!relevantCategoryIds.has(doc.id)) {
                batch.delete(doc.ref);
            }
        });

        await batch.commit();
        
        const auditDetails: any = { 
            before: beforeData, 
            after: { ...updatedUserForDb, name: `${updatedUserForDb.firstName} ${updatedUserForDb.lastName}` },
        };
        
        // Include new passwords in audit if they were generated
        if (newSystemPasswords.length > 0) {
            auditDetails.newPasswordsGenerated = newSystemPasswords.map(p => ({ system: p.systemName, password: p.password }));
        }

        await createAuditLog(
            actorId,
            actorEmail,
            'UPDATE',
            'User',
            userId,
            auditDetails
        );

        // Security Logging
        const userEmail = updatedUserForDb.email || beforeData?.email || 'unknown';
        const userName = `${updatedUserForDb.firstName || beforeData?.firstName || ''} ${updatedUserForDb.lastName || beforeData?.lastName || ''}`.trim();
        
        // Get client IP and User-Agent
        const clientIP = await getClientIP();
        const clientUserAgent = await getClientUserAgent();
        
        // Build changes summary for detailed logging
        const changes: Record<string, any> = {};
        Object.keys(updatedUserForDb).forEach(key => {
          if (beforeData?.[key] !== updatedUserForDb[key]) {
            changes[key] = {
              antes: beforeData?.[key] || 'N/A',
              despues: updatedUserForDb[key] || 'N/A'
            };
          }
        });
        
        // Log profile update with detailed changes
        await logUserActivity(
            userId,
            userEmail,
            userName,
            'USER_UPDATED',
            `Perfil actualizado por ${actorEmail}`,
            clientIP,
            clientUserAgent,
            { cambios: changes, usuario: `${userName} (${userEmail})` }
        );
        
        // Log role change if occurred
        if (systemRole && systemRole !== currentSystemRole) {
            await logAccessChange(
                userId,
                userEmail,
                'update',
                'role',
                'system',
                systemRole,
                actorId,
                actorEmail,
                { oldRole: currentSystemRole, newRole: systemRole }
            );
            
            await logSecurityEvent(
                'warning',
                'access_control',
                `Cambio de rol de ${currentSystemRole} a ${systemRole} para ${userName}`,
                userId,
                userEmail,
                undefined,
                { actorId, actorEmail, oldRole: currentSystemRole, newRole: systemRole }
            );
        }
        
        // Log password reset if occurred
        if (newPassword) {
            const userName = beforeData.firstName && beforeData.lastName 
                ? `${beforeData.firstName} ${beforeData.lastName}` 
                : beforeData.firstName || 'Usuario Desconocido';
            
            await logPasswordReset(
                userId,
                userEmail,
                userName,
                actorId,
                actorEmail,
                'reset',
                'completed',
                'N/A',
                'N/A',
                ['hybrid-system']
            );
        }
        
        // Log system access changes
        if (newSystemPasswords.length > 0) {
            await logSecurityEvent(
                'info',
                'access_control',
                `Nuevos accesos a sistemas asignados a ${userName}`,
                userId,
                userEmail,
                undefined,
                { actorId, actorEmail, systemsAffected: newSystemPasswords.map(p => p.systemName) }
            );
        }

        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'USER_UPDATED');

        revalidatePath('/');
        revalidatePath('/audit');

        console.log('[updateUser] FINAL newSystemPasswords:', newSystemPasswords);
        
        return { 
            success: true,
            newSystemPasswords: newSystemPasswords.length > 0 ? newSystemPasswords : undefined
        };
    } catch (error: any) {
        console.error("Error updating user:", error);
        return { success: false, error: error.message || "An unknown server error occurred." };
    }
}

export async function deactivateUser(actorId: string, actorEmail: string, userIdToDeactivate: string) {
    const { auth, firestore } = await getDb();
    try {
        const userRef = firestore.collection('users').doc(userIdToDeactivate);
        
        const userDoc = await userRef.get();
        if (!userDoc.exists) throw new Error("User not found.");
        const userData = userDoc.data();

        // Also disable the user in Firebase Auth
        await auth.updateUser(userIdToDeactivate, { disabled: true });

        const updateData = { 
            isActive: false,
            deactivatedAt: new Date().toISOString()
        };
        await userRef.update(updateData);

        await createAuditLog(
            actorId,
            actorEmail,
            'DEACTIVATE',
            'User',
            userIdToDeactivate,
            { user: { id: userIdToDeactivate, email: userData?.email, name: `${userData?.firstName} ${userData?.lastName}` } }
        );

        // Log to security collections
        const deactivatedUserName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim();
        const clientIP = await getClientIP();
        const clientUserAgent = await getClientUserAgent();
        
        await logUserActivity(
            userIdToDeactivate,
            userData?.email || '',
            deactivatedUserName || 'Usuario Desconocido',
            'USER_DEACTIVATED',
            `Cuenta de usuario desactivada por ${actorEmail}`,
            clientIP,
            clientUserAgent,
            { usuario: userData?.email, razon: 'Desactivación administrativa' }
        );

        await logAccessChange(
            userIdToDeactivate,
            userData?.email || '',
            'revoke',
            'User',
            userIdToDeactivate,
            `${userData?.firstName} ${userData?.lastName}`,
            actorId,
            actorEmail,
            { isActive: false }
        );

        await logSecurityEvent(
            'warning',
            'authorization',
            `User ${userData?.email} was deactivated`,
            userIdToDeactivate,
            userData?.email,
            undefined,
            { actorId, actorEmail, action: 'deactivate' }
        );

        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'USER_DEACTIVATED');

        revalidatePath('/');
        revalidatePath('/audit');

        return { success: true };
    } catch (error: any) {
        console.error("Error deactivating user:", error);
        return { success: false, error: error.message };
    }
}

export async function reactivateUser(actorId: string, actorEmail: string, userIdToReactivate: string) {
    const { auth, firestore } = await getDb();
    try {
        const userRef = firestore.collection('users').doc(userIdToReactivate);
        
        const userDoc = await userRef.get();
        if (!userDoc.exists) throw new Error("User not found.");
        const userData = userDoc.data();
        
        // Also enable the user in Firebase Auth
        await auth.updateUser(userIdToReactivate, { disabled: false });

        const updateData: { [key: string]: any } = { 
            isActive: true,
            isLocked: false, // Also reset lock on reactivation
            failedLoginAttempts: 0, // Reset failed attempts
        };
        // Use Admin SDK FieldValue to delete the deactivatedAt field
        const { FieldValue } = require('firebase-admin/firestore');
        updateData.deactivatedAt = FieldValue.delete();
        
        await userRef.update(updateData);

        await createAuditLog(
            actorId,
            actorEmail,
            'REACTIVATE',
            'User',
            userIdToReactivate,
            { user: { id: userIdToReactivate, email: userData?.email, name: `${userData?.firstName} ${userData?.lastName}` } }
        );

        // Log to security collections
        const reactivatedUserName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim();
        await logUserActivity(
            userIdToReactivate,
            userData?.email || '',
            reactivatedUserName || 'Usuario Desconocido',
            'USER_REACTIVATED',
            `Cuenta de usuario reactivada por ${actorEmail}`,
        );

        await logAccessChange(
            userIdToReactivate,
            userData?.email || '',
            'grant',
            'User',
            userIdToReactivate,
            `${userData?.firstName} ${userData?.lastName}`,
            actorId,
            actorEmail,
            { isActive: true, isLocked: false }
        );

        await logSecurityEvent(
            'info',
            'authorization',
            `User ${userData?.email} was reactivated`,
            userIdToReactivate,
            userData?.email,
            undefined,
            { actorId, actorEmail, action: 'reactivate' }
        );
        
        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'USER_REACTIVATED');
        
        revalidatePath('/');
        revalidatePath('/audit');

        return { success: true };
    } catch (error: any) {
        console.error("Error reactivating user:", error);
        return { success: false, error: error.message };
    }
}


export async function deleteUser(actorId: string, actorEmail: string, userIdToDelete: string) {
    const { auth, firestore } = await getDb();
    try {
        // Get user data before deletion for audit log
        const userRef = firestore.collection('users').doc(userIdToDelete);
        const userDoc = await userRef.get();
        
        if (!userDoc.exists) {
            throw new Error("Usuario no encontrado.");
        }
        
        const userData = userDoc.data();
        const userEmail = userData?.email;
        const userName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim();

        // 1. Delete user from Firebase Authentication
        try {
            await auth.deleteUser(userIdToDelete);
        } catch (authError: any) {
            // If user doesn't exist in Auth, just log warning and continue with Firestore deletion
            if (authError.code !== 'auth/user-not-found') {
                throw authError;
            }
            console.warn(`User ${userIdToDelete} not found in Auth, continuing with Firestore deletion`);
        }

        // 2. Delete subcollections using batch operations
        const batch = firestore.batch();
        
        // Delete accessExceptions subcollection
        const exceptionsSnap = await userRef.collection('accessExceptions').get();
        exceptionsSnap.docs.forEach(doc => {
            batch.delete(doc.ref);
        });
        
        // Delete systemAccess subcollection
        const systemAccessSnap = await userRef.collection('systemAccess').get();
        systemAccessSnap.docs.forEach(doc => {
            batch.delete(doc.ref);
        });
        
        // 3. Delete the main user document
        batch.delete(userRef);
        
        await batch.commit();

        // 4. Create audit log for the deletion
        await createAuditLog(
            actorId,
            actorEmail,
            'DELETE',
            'User',
            userIdToDelete,
            { 
                deleted: { 
                    id: userIdToDelete, 
                    email: userEmail, 
                    name: userName
                } 
            }
        );

        // Security Logging
        await logUserActivity(
            userIdToDelete,
            userEmail || '',
            userName || 'Usuario Desconocido',
            'USER_DELETED',
            `Usuario eliminado permanentemente por ${actorEmail}`,
        );

        await logAccessChange(
            userIdToDelete,
            userEmail || '',
            'revoke',
            'User',
            userIdToDelete,
            userName,
            actorId,
            actorEmail,
            { action: 'permanent_deletion', systemAccessDeleted: systemAccessSnap.size }
        );

        await logSecurityEvent(
            'critical',
            'authorization',
            `Usuario ${userEmail} fue eliminado permanentemente del sistema`,
            userIdToDelete,
            userEmail,
            undefined,
            { actorId, actorEmail, action: 'delete', userName }
        );

        // Run anomaly detection for critical action
        await runAnomalyDetection(actorId, actorEmail, 'USER_DELETED');

        revalidatePath('/');
        revalidatePath('/users');
        revalidatePath('/audit');
        
        return { success: true, message: 'Usuario eliminado del sistema' };
    } catch (error: any) {
        console.error("Error deleting user:", error);
        return { 
            success: false, 
            error: error.message || "Error al eliminar el usuario del sistema"
        };
    }
}

export async function unlockUser(actorId: string, actorEmail: string, userIdToUnlock: string) {
    const { auth, firestore } = await getDb();
    try {
        const userRef = firestore.collection('users').doc(userIdToUnlock);
        
        const userDoc = await userRef.get();
        if (!userDoc.exists) throw new Error("User not found.");
        const userData = userDoc.data();
        
        // Enable the user in Firebase Auth
        await auth.updateUser(userIdToUnlock, { disabled: false });

        // Reset lock fields in Firestore and ensure user is active
        const { FieldValue } = require('firebase-admin/firestore');
        const updateData: { [key: string]: any } = { 
            isLocked: false,
            isActive: true,
            failedLoginAttempts: 0,
            deactivatedAt: FieldValue.delete()
        };
        await userRef.update(updateData);

        await createAuditLog(
            actorId,
            actorEmail,
            'UNLOCK',
            'User',
            userIdToUnlock,
            { unlocked: { id: userIdToUnlock, email: userData?.email } }
        );

        // Security Logging
        const userEmail = userData?.email || '';
        const userName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim();

        await logUserActivity(
            userIdToUnlock,
            userEmail,
            userName || 'Usuario Desconocido',
            'USER_UNLOCKED',
            `Cuenta desbloqueada por ${actorEmail}`,
        );

        await logAccessChange(
            userIdToUnlock,
            userEmail,
            'grant',
            'User',
            userIdToUnlock,
            userName,
            actorId,
            actorEmail,
            { isLocked: false, failedLoginAttempts: 0, isActive: true }
        );

        await logSecurityEvent(
            'info',
            'authentication',
            `Usuario ${userEmail} fue desbloqueado`,
            userIdToUnlock,
            userEmail,
            undefined,
            { actorId, actorEmail, action: 'unlock' }
        );
        
        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'USER_UNLOCKED');
        
        revalidatePath('/');
        revalidatePath('/audit');

        return { success: true };
    } catch (error: any) {
        console.error("Error unlocking user:", error);
        return { success: false, error: error.message };
    }
}


export async function resetUserPassword(
    actorId: string, 
    actorEmail: string, 
    userIdToReset: string,
    systemsToReset: { id: string; name: string }[]
) {
    const { auth, firestore } = await getDb();
    try {
        // 1) Resolve UID: userIdToReset may be uid or email. Try getUser, fall back to getUserByEmail.
        let uid = userIdToReset;
        try {
            // If it looks like an email (contains @) try getUserByEmail
            if (userIdToReset.includes('@')) {
                const uByEmail = await auth.getUserByEmail(userIdToReset);
                uid = uByEmail.uid;
            } else {
                // try getUser - if fails, fallback to getUserByEmail
                try {
                    await auth.getUser(userIdToReset);
                    uid = userIdToReset;
                } catch (e) {
                    const uByEmail = await auth.getUserByEmail(userIdToReset);
                    uid = uByEmail.uid;
                }
            }
        } catch (resolveErr) {
            console.error("Could not resolve UID for:", userIdToReset, resolveErr);
            return { success: false, error: "No se pudo resolver el usuario a actualizar." };
        }

        const userRef = firestore.collection('users').doc(uid);
        const userDoc = await userRef.get();
        if (!userDoc.exists) throw new Error("User not found.");
        const userData = userDoc.data();
        if (!userData) throw new Error("User data not found.");

        // 2) Generate temporary passwords for all requested systems (for UI & audit)
        const generatedPasswords: { systemId: string; systemName: string; pass: string }[] = systemsToReset.map(s => ({
            systemId: s.id,
            systemName: s.name,
            pass: generatePassword() // Use secure password generator
        }));

        // 3) Detectar si AccessMatrix (este app) fue seleccionado.
        // Comparación tolerante: lowercased, quitar espacios y guiones.
        const normalize = (v: string) => (v || '').toString().toLowerCase().replace(/[\s\-_]/g, '');
        const normalizedTargets = new Set(systemsToReset.map(s => normalize(s.name)));
        const accessMatrixKeyCandidates = ['accessmatrix', 'access-matrix', 'access_matrix', 'access matrix', 'accesmatrix'];
        const accessMatrixSelected = [...normalizedTargets].some(n => accessMatrixKeyCandidates.some(k => n === k || n.includes('access')));

        // 4) If AccessMatrix selected, find generated password for it and apply to Firebase Auth
        let appliedToAuth = false;
        let appliedPasswordForAuth: string | null = null;
        if (accessMatrixSelected) {
            // find best match in generatedPasswords using normalized names
            const found = generatedPasswords.find(gp => normalize(gp.systemName).includes('access') || normalize(gp.systemName).includes('matrix') || normalize(gp.systemName) === 'accessmatrix');
            if (found && found.pass) {
                appliedPasswordForAuth = found.pass;
                try {
                    // update password in Firebase Auth
                    await auth.updateUser(uid, { password: appliedPasswordForAuth });
                    appliedToAuth = true;
                } catch (authErr) {
                    console.error("auth.updateUser failed for uid", uid, authErr);
                    // don't throw — we will return error info below
                    appliedToAuth = false;
                }
            } else {
                console.warn("AccessMatrix selected but no generated password was found for it.", generatedPasswords, systemsToReset);
            }
        }

        // 5) Update systemAccess collection for each system being reset
        // First, get all existing systemAccess docs
        const systemAccessSnap = await userRef.collection('systemAccess').get();
        const existingSystemIds = new Set(systemAccessSnap.docs.map(doc => doc.id));
        
        const batch = firestore.batch();
        
        for (const system of systemsToReset) {
            const systemAccessRef = userRef.collection('systemAccess').doc(system.id);
            const generatedPass = generatedPasswords.find(gp => gp.systemId === system.id);
            
            if (generatedPass) {
                // Check if document exists
                if (existingSystemIds.has(system.id)) {
                    // Document exists, just update the password and reset failed attempts
                    batch.update(systemAccessRef, {
                        password: generatedPass.pass,
                        requiresPasswordChange: true,
                        lastChangedAt: new Date().toISOString(),
                        failedLoginAttempts: 0,  // Reset failed attempts when password is reset
                        isLocked: false,          // Unlock if it was locked
                    });
                } else {
                    // Document doesn't exist, create it with the password
                    batch.set(systemAccessRef, {
                        id: system.id,
                        systemName: system.name,
                        password: generatedPass.pass,
                        requiresPasswordChange: true,
                        lastChangedAt: new Date().toISOString(),
                        failedLoginAttempts: 0,
                        isLocked: false,
                    });
                }
            }
        }

        // 6) Update Firestore user document
        const updatePayload: any = {
            lastPasswordResetAt: new Date().toISOString(),
            lastPasswordResetSystems: systemsToReset.map(s => s.name),
            passwordResetApplied: appliedToAuth, // true if auth updated
        };

        if (appliedToAuth) {
            updatePayload.requiresPasswordChange = true;
            // optionally reset failed attempts
            updatePayload.failedLoginAttempts = 0;
        }

        batch.update(userRef, updatePayload);
        await batch.commit();

        // 6) Create audit log with details (include generated passwords for UI)
        await createAuditLog(
            actorId,
            actorEmail,
            'PASSWORD_RESET',
            'User',
            uid,
            { 
                passwordReset: { 
                    for: userData.email,
                    systems: systemsToReset.map(s => s.name),
                    appliedToAuth,
                },
                tempPasswords: generatedPasswords.reduce((acc, cur) => {
                    acc[cur.systemName] = cur.pass;
                    return acc;
                }, {} as Record<string,string>)
            }
        );

        // Log to security collections
        const actorUserRef = firestore.collection('users').doc(actorId);
        const actorUserDoc = await actorUserRef.get();
        const actorUserData = actorUserDoc.data();
        const actorName = `${actorUserData?.firstName || ''} ${actorUserData?.lastName || ''}`.trim() || actorEmail;
        
        await logPasswordReset(
            uid,
            userData.email,
            `${userData.firstName || ''} ${userData.lastName || ''}`.trim() || 'Usuario Desconocido',
            actorId,
            actorName,
            'reset',
            'completed',
            'N/A',
            'N/A',
            systemsToReset.map(s => s.name)
        );

        await logUserActivity(
            uid,
            userData.email,
            `${userData.firstName || ''} ${userData.lastName || ''}`.trim() || 'Usuario Desconocido',
            'PASSWORD_RESET',
            `Contraseña reiniciada por ${actorEmail} para sistemas: ${systemsToReset.map(s => s.name).join(', ')}`,
        );

        await logSecurityEvent(
            'warning',
            'authentication',
            `Password reset for user ${userData.email}`,
            uid,
            userData.email,
            undefined,
            { 
                actorId, 
                actorEmail, 
                systems: systemsToReset.map(s => s.name),
                resetMethod: 'admin_reset' 
            }
        );

        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'PASSWORD_RESET');

        revalidatePath('/audit');

        return { success: true, tempPasswords: generatedPasswords, userEmail: userData.email, appliedToAuth };

    } catch (error: any) {
        console.error("Error resetting user password:", error);
        return { success: false, error: error.message || "An unknown server error occurred during password reset." };
    }
}
    
// NEW ACTIONS FOR SIMULATED SYSTEMS
export async function getSystemAccess(userId: string, systemId: string) {
    try {
        const { firestore } = await getDb();
        const systemAccessRef = firestore.collection('users').doc(userId).collection('systemAccess').doc(systemId);
        const docSnap = await systemAccessRef.get();

        if (!docSnap.exists) {
            return { success: false, error: 'No tiene acceso a este sistema.' };
        }
        return { success: true, data: docSnap.data() };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

export async function updateSystemPassword(actorId: string, actorEmail: string, userId: string, systemId: string, newPassword: string, systemName: string) {
    try {
        const { firestore } = await getDb();
        const userRef = firestore.collection('users').doc(userId);
        const userDoc = await userRef.get();
        const userData = userDoc.data();
        const userEmail = userData?.email || '';

        const systemAccessRef = userRef.collection('systemAccess').doc(systemId);

        await systemAccessRef.update({
            password: newPassword,
            requiresPasswordChange: true,
            lastChangedAt: new Date().toISOString(),
        });
        
        await createAuditLog(
            actorId,
            actorEmail,
            'UPDATE',
            'SystemAccess',
            `${userId}/${systemId}`,
            { message: `Contraseña actualizada para el sistema ${systemName}` }
        );

        // Security Logging
        const actorUserRef = firestore.collection('users').doc(actorId);
        const actorUserDoc = await actorUserRef.get();
        const actorUserData = actorUserDoc.data();
        const actorName = `${actorUserData?.firstName || ''} ${actorUserData?.lastName || ''}`.trim() || actorEmail;
        
        await logPasswordReset(
            userId,
            userEmail,
            userData?.firstName && userData?.lastName 
                ? `${userData.firstName} ${userData.lastName}` 
                : userData?.firstName || 'Usuario Desconocido',
            actorId,
            actorName,
            'change',
            'completed',
            'N/A',
            'N/A',
            [systemName]
        );

        await logUserActivity(
            userId,
            userEmail,
            userName || 'Usuario Desconocido',
            'SYSTEM_PASSWORD_CHANGED',
            `Contraseña actualizada para sistema ${systemName} por ${actorEmail}`,
        );

        await logSecurityEvent(
            'warning',
            'authentication',
            `Contraseña de sistema ${systemName} actualizada para usuario ${userEmail}`,
            userId,
            userEmail,
            undefined,
            { actorId, actorEmail, systemName, systemId }
        );

        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'SYSTEM_PASSWORD_CHANGED');

        revalidatePath('/audit');
        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}

/**
 * Unlock a user's access for specific systems
 * Also generates new temporary passwords to ensure user can login
 */
export async function unlockUserSystems(
    actorId: string,
    actorEmail: string,
    userId: string,
    systemIds: string[]
): Promise<{ success: boolean; error?: string; newPasswords?: { systemId: string; systemName: string; password: string }[] }> {
    try {
        const { firestore } = await getDb();
        const userRef = firestore.collection('users').doc(userId);
        const batch = firestore.batch();
        const newPasswords: { systemId: string; systemName: string; password: string }[] = [];

        // Helper function to generate temporary password
        const generateTempPassword = () => {
            return Math.random().toString(36).slice(-10);
        };

        for (const systemId of systemIds) {
            const systemAccessRef = userRef.collection('systemAccess').doc(systemId);
            const systemAccessSnap = await systemAccessRef.get();
            
            // Generate new temporary password
            const newTempPassword = generateTempPassword();
            
            // Get system name from existing data if available
            const systemName = systemAccessSnap.data()?.systemName || systemId;
            
            batch.update(systemAccessRef, {
                isLocked: false,
                failedLoginAttempts: 0,
                password: newTempPassword,
                requiresPasswordChange: true,
                unlockedAt: new Date().toISOString(),
                lastChangedAt: new Date().toISOString(),
            });

            newPasswords.push({
                systemId,
                systemName,
                password: newTempPassword,
            });
        }

        await batch.commit();

        await createAuditLog(
            actorId,
            actorEmail,
            'UPDATE',
            'SystemAccess',
            userId,
            { 
                message: `Desbloqueados sistemas: ${systemIds.join(', ')}`,
                systemsUnlocked: systemIds,
                newPasswordsGenerated: true,
            }
        );

        // Security Logging
        const userDoc = await userRef.get();
        const userData = userDoc.data();
        const userEmail = userData?.email || '';
        const userName = `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim();

        for (const { systemId, systemName } of newPasswords) {
            await logUserActivity(
                userId,
                userEmail,
                userName || 'Usuario Desconocido',
                'SYSTEM_UNLOCKED',
                `Sistema ${systemName} desbloqueado por ${actorEmail}`,
            );

            await logAccessChange(
                userId,
                userEmail,
                'grant',
                'SystemAccess',
                systemId,
                systemName,
                actorId,
                actorEmail,
                { isLocked: false, failedLoginAttempts: 0, newPasswordGenerated: true }
            );
        }

        await logSecurityEvent(
            'warning',
            'authentication',
            `${systemIds.length} sistema(s) desbloqueado(s) para usuario ${userEmail}`,
            userId,
            userEmail,
            undefined,
            { actorId, actorEmail, systemsUnlocked: newPasswords.map(p => p.systemName) }
        );

        // Run anomaly detection
        await runAnomalyDetection(actorId, actorEmail, 'SYSTEM_UNLOCKED');

        revalidatePath('/users');
        return { success: true, newPasswords };
    } catch (error: any) {
        console.error('Error unlocking user systems:', error);
        return { success: false, error: error.message };
    }
}

/**
 * Generic function to register a failed login attempt for ANY system
 * Can be used by any external system (Cortex XDR, AccessMatrix, etc.)
 * Increments failedLoginAttempts and locks if >= 5 attempts
 */
export async function registerSystemFailedAttempt(
    email: string,
    systemCategoryId: string,
    maxAttempts: number = 5
): Promise<{ locked: boolean; remainingAttempts?: number; failedAttempts?: number; error?: string }> {
    try {
        const { firestore } = await getDb();
        const usersRef = firestore.collection('users');
        const userQuery = usersRef.where('email', '==', email.toLowerCase());
        const userSnapshot = await userQuery.get();

        console.log(`[registerSystemFailedAttempt] Email: ${email}, SystemCategory: ${systemCategoryId}`);

        if (userSnapshot.empty) {
            console.log(`[registerSystemFailedAttempt] User not found: ${email}`);
            return { locked: false, error: 'Usuario no encontrado' };
        }

        const userDocRef = userSnapshot.docs[0].ref;
        const userId = userSnapshot.docs[0].id;
        console.log(`[registerSystemFailedAttempt] Found user: ${userId}`);

        const systemAccessRef = userDocRef.collection('systemAccess').doc(systemCategoryId);
        const systemAccessSnap = await systemAccessRef.get();

        if (!systemAccessSnap.exists) {
            console.log(`[registerSystemFailedAttempt] systemAccess doc not found for category: ${systemCategoryId}`);
            return { locked: false, error: `Usuario sin acceso a este sistema` };
        }

        const systemAccessData = systemAccessSnap.data();
        const currentAttempts = systemAccessData?.failedLoginAttempts || 0;
        const newAttempts = currentAttempts + 1;

        console.log(`[registerSystemFailedAttempt] Current attempts: ${currentAttempts}, New attempts: ${newAttempts}, Max: ${maxAttempts}`);

        if (newAttempts >= maxAttempts) {
            // Lock THIS SYSTEM ONLY
            console.log(`[registerSystemFailedAttempt] Locking system (threshold reached)`);
            await systemAccessRef.update({
                failedLoginAttempts: newAttempts,
                isLocked: true,
                lockedAt: new Date().toISOString(),
            });
            console.log(`[registerSystemFailedAttempt] System locked successfully`);
            return { locked: true, failedAttempts: newAttempts };
        } else {
            // Just increment the attempts for this system
            console.log(`[registerSystemFailedAttempt] Incrementing attempts to ${newAttempts}`);
            await systemAccessRef.update({ failedLoginAttempts: newAttempts });
            console.log(`[registerSystemFailedAttempt] Attempts updated successfully`);
            return { locked: false, remainingAttempts: maxAttempts - newAttempts, failedAttempts: newAttempts };
        }
    } catch (error: any) {
        console.error('Error registering system failed attempt:', error);
        return { locked: false };
    }
}

/**
 * Generic function to check login status for ANY system
 * Can be used by any external system to verify access
 */
export async function checkSystemLoginStatus(
    email: string,
    systemCategoryId: string
): Promise<{ allow: boolean; error?: string }> {
    try {
        const { firestore } = await getDb();
        const usersRef = firestore.collection('users');
        const userQuery = usersRef.where('email', '==', email.toLowerCase());
        const userSnapshot = await userQuery.get();

        if (userSnapshot.empty) {
            console.log(`[checkSystemLoginStatus] User not found: ${email}`);
            return { allow: false, error: 'Usuario no encontrado' };
        }

        const userDocRef = userSnapshot.docs[0].ref;
        const userData = userSnapshot.docs[0].data();

        // Check if user's general account is deactivated
        if (userData?.isActive === false) {
            console.log(`[checkSystemLoginStatus] User inactive: ${email}`);
            return { allow: false, error: 'Esta cuenta ha sido desactivada.' };
        }

        // Check if THIS SYSTEM is locked for this user
        const systemAccessRef = userDocRef.collection('systemAccess').doc(systemCategoryId);
        const systemAccessSnap = await systemAccessRef.get();

        if (!systemAccessSnap.exists) {
            console.log(`[checkSystemLoginStatus] No system access: ${email} / ${systemCategoryId}`);
            return { allow: false, error: 'No tienes acceso a este sistema.' };
        }

        const systemAccessData = systemAccessSnap.data();
        console.log(`[checkSystemLoginStatus] System access data:`, {
            email,
            systemCategoryId,
            isLocked: systemAccessData?.isLocked,
            failedLoginAttempts: systemAccessData?.failedLoginAttempts,
            allData: systemAccessData,
        });

        // Check if locked - explicitly check for true value, not truthy
        const isLocked = systemAccessData?.isLocked === true;
        if (isLocked) {
            console.log(`[checkSystemLoginStatus] System is locked: ${email} / ${systemCategoryId}`);
            return { allow: false, error: 'Tu acceso a este sistema está bloqueado. Por favor, contacta al administrador.' };
        }

        console.log(`[checkSystemLoginStatus] Login allowed: ${email} / ${systemCategoryId}`);
        return { allow: true };
    } catch (error: any) {
        console.error('Error checking system login status:', error);
        return { allow: false, error: 'Ocurrió un error inesperado en el servidor.' };
    }
}

/**
 * Generic function to reset failed attempts for ANY system after successful login
 */
export async function resetSystemFailedAttempts(
    email: string,
    systemCategoryId: string
): Promise<{ success: boolean }> {
    try {
        const { firestore } = await getDb();
        const usersRef = firestore.collection('users');
        const userQuery = usersRef.where('email', '==', email.toLowerCase());
        const userSnapshot = await userQuery.get();

        if (userSnapshot.empty) {
            return { success: false };
        }

        const userDocRef = userSnapshot.docs[0].ref;
        const systemAccessRef = userDocRef.collection('systemAccess').doc(systemCategoryId);
        const systemAccessSnap = await systemAccessRef.get();

        if (systemAccessSnap.exists) {
            const systemAccessData = systemAccessSnap.data();
            if (systemAccessData?.failedLoginAttempts > 0) {
                await systemAccessRef.update({
                    failedLoginAttempts: 0,
                    lastSuccessfulLoginAt: new Date().toISOString(),
                });
            }
        }

        return { success: true };
    } catch (error: any) {
        console.error('Error resetting system failed attempts:', error);
        return { success: false };
    }
}
