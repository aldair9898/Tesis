'use server';

import { getDb } from '@/src/firebase/init-server-stub';

export async function migrateSystemAccessDocs() {
    try {
        const { firestore } = await getDb();
        const usersRef = firestore.collection('users');
        const usersSnapshot = await usersRef.get();

        let updatedCount = 0;
        let errorCount = 0;

        for (const userDoc of usersSnapshot.docs) {
            try {
                const systemAccessSnapshot = await userDoc.ref
                    .collection('systemAccess')
                    .get();

                for (const systemAccessDoc of systemAccessSnapshot.docs) {
                    const data = systemAccessDoc.data();
                    const needsUpdate = 
                        data.isLocked === undefined || 
                        data.failedLoginAttempts === undefined ||
                        data.categoryId === undefined;

                    if (needsUpdate) {
                        await systemAccessDoc.ref.update({
                            isLocked: data.isLocked ?? false,
                            failedLoginAttempts: data.failedLoginAttempts ?? 0,
                            categoryId: data.categoryId ?? data.id,
                            accessIds: data.accessIds ?? [],
                        });
                        updatedCount++;
                        console.log(`Updated: ${userDoc.data().email} -> ${data.systemName}`);
                    }
                }
            } catch (error) {
                errorCount++;
                console.error(`Error updating user ${userDoc.id}:`, error);
            }
        }

        return {
            success: true,
            message: `Migration completed. Updated: ${updatedCount}, Errors: ${errorCount}`,
            updatedCount,
            errorCount,
        };
    } catch (error: any) {
        return {
            success: false,
            error: error.message,
        };
    }
}
