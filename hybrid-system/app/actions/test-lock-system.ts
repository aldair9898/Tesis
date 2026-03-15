'use server';

import { getDb } from '@/src/firebase/init-server-stub';

/**
 * Admin function to manually lock a user in a specific system for testing
 */
export async function lockUserInSystem(
    userEmail: string,
    systemCategoryId: string
): Promise<{ success: boolean; error?: string }> {
    try {
        const { firestore } = await getDb();
        const usersRef = firestore.collection('users');
        const userQuery = usersRef.where('email', '==', userEmail.toLowerCase());
        const userSnapshot = await userQuery.get();

        if (userSnapshot.empty) {
            return { success: false, error: 'Usuario no encontrado' };
        }

        const userDocRef = userSnapshot.docs[0].ref;
        const systemAccessRef = userDocRef.collection('systemAccess').doc(systemCategoryId);
        const systemAccessSnap = await systemAccessRef.get();

        if (!systemAccessSnap.exists) {
            return { success: false, error: 'Usuario sin acceso a este sistema' };
        }

        // Lock the system
        await systemAccessRef.update({
            isLocked: true,
            failedLoginAttempts: 5,
            lockedAt: new Date().toISOString(),
        });

        return { success: true };
    } catch (error: any) {
        return { success: false, error: error.message };
    }
}
