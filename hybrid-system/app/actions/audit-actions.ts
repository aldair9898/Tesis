"use server";

import { getDb } from '@/src/firebase/init-server-stub';
import type { AuditLog } from '@/app/lib/definitions';

// Fetch all audit logs
export async function getAllAuditLogs(): Promise<AuditLog[]> {
    try {
        const { firestore } = await getDb();
        const auditLogsSnapshot = await firestore.collection('auditLogs')
            .orderBy('timestamp', 'desc')
            .get();
        return auditLogsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
        } as AuditLog));
    } catch (error) {
        console.error('Error fetching audit logs:', error);
        return [];
    }
}

// This function should be called by other server actions after they get the current user.
export async function createAuditLog(
    actorId: string, 
    actorEmail: string, 
    action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'DEACTIVATE' | 'REACTIVATE' | 'PASSWORD_RESET' | 'ACCOUNT_LOCKED' | 'UNLOCK', 
    targetType: 'User' | 'Role' | 'Access' | 'Category',
    targetId: string,
    details: Record<string, any>
) {
    // Get the Admin SDK instance of firestore
    const { firestore } = await getDb();
    
    // Create a document with a new ID in the auditLogs collection using Admin SDK syntax
    const logRef = firestore.collection('auditLogs').doc();
    
    const logEntry = {
        id: logRef.id,
        actorId,
        actorEmail,
        action,
        targetType,
        targetId,
        details,
        timestamp: new Date().toISOString(),
    };
    
    // Use the .set() method from the Admin SDK DocumentReference
    await logRef.set(logEntry);
}

export async function createLoginEvent(userId: string, userEmail: string, eventType: 'LOGIN' | 'LOGOUT') {
    await createAuditLog(userId, userEmail, eventType, 'User', userId, {
        source: 'WebApp',
        ipAddress: 'N/A' // In a real app, you would get this from the request headers.
    });
}
