"use server";

import { db, adminAuth } from '@/lib/firebase-admin';
import { createAuditLog } from './audit-actions';
import { checkMFAStatus } from './mfa-actions';
import { isDeviceTrusted } from './trusted-devices-actions';
import { logLoginAttempt, logUserActivity, logSecurityEvent, logDeviceActivity, getClientIP, getClientUserAgent } from './security-logging-actions';
import { runAnomalyDetection, detectMultipleFailedLogins } from './anomaly-detection';

const MAX_LOGIN_ATTEMPTS = 5;
const ACCESS_MATRIX_CATEGORY_ID = 'TARRCAsU6h5fkZoasHTm';

/**
 * Verifies if a user has access to Access Matrix system.
 * Checks if user has at least one access assigned for Access Matrix category.
 */
export async function verifyAccessMatrixAccess(email: string): Promise<{ hasAccess: boolean; message?: string }> {
    try {
        // Find user by email
        const usersRef = db.collection('users');
        const userQuery = usersRef.where('email', '==', email.toLowerCase());
        const userSnapshot = await userQuery.get();

        if (userSnapshot.empty) {
            return { hasAccess: false, message: 'Usuario no encontrado' };
        }

        const userId = userSnapshot.docs[0].id;
        const userData = userSnapshot.docs[0].data();

        // Check if user is active
        if (!userData.isActive) {
            return { hasAccess: false, message: 'Usuario inactivo' };
        }

        // Check if user has systemAccess for Access Matrix
        const systemAccessRef = db.collection('users').doc(userId).collection('systemAccess').doc(ACCESS_MATRIX_CATEGORY_ID);
        const systemAccessSnap = await systemAccessRef.get();

        if (!systemAccessSnap.exists) {
            return { hasAccess: false, message: 'Usuario sin acceso a Access Matrix' };
        }

        const systemAccessData = systemAccessSnap.data();
        
        // Check if user has at least one access ID in this category
        const accessIds = systemAccessData?.accessIds || [];
        if (accessIds.length === 0) {
            return { hasAccess: false, message: 'Usuario sin acceso específico en Access Matrix' };
        }

        return { hasAccess: true };
    } catch (error) {
        console.error('Error verifying Access Matrix access:', error);
        return { hasAccess: false, message: 'Error verificando acceso' };
    }
}

/**
 * Checks if a user is in a valid state to attempt a login.
 * It verifies if the user exists, is active, and not locked in Firestore.
 * This function DOES NOT check the password.
 * @param email The user's email.
 * @returns An object indicating if the login attempt is allowed and an error message if not.
 */
export async function checkLoginStatus(email: string): Promise<{ allow: boolean; error?: string }> {
    try {
        const userRecord = await adminAuth.getUserByEmail(email);
        const userDocRef = db.collection('users').doc(userRecord.uid);
        const userDoc = await userDocRef.get();

        if (!userDoc.exists) {
            return { allow: false, error: "Credenciales incorrectas." };
        }
        
        const userData = userDoc.data();

        if (userData?.isLocked) {
            return { allow: false, error: "La cuenta está bloqueada. Por favor, contacte a un administrador." };
        }

        if (userData?.isActive === false) {
             return { allow: false, error: "Esta cuenta ha sido desactivada. Por favor, contacte al administrador." };
        }

        // If all checks pass, allow the client to attempt a login.
        return { allow: true };

    } catch (error: any) {
        // If getUserByEmail fails, it means the user does not exist.
        if (error.code === 'auth/user-not-found') {
            return { allow: false, error: "Credenciales incorrectas." };
        }
        // For any other unexpected server error.
        console.error("Server checkLoginStatus Error:", error);
        return { allow: false, error: "Ocurrió un error inesperado en el servidor." };
    }
}


/**
 * Registers a failed login attempt for a user.
 * Increments the counter and locks the account if the maximum attempts are reached.
 * @param email The user's email.
 * @param ipAddress Optional IP address for logging.
 * @param userAgent Optional user agent string for logging.
 * @param mfaUsed Whether MFA was used in this attempt.
 * @returns An object indicating if the account was locked and the remaining attempts.
 */
export async function registerFailedAttempt(
    email: string,
    ipAddress?: string,
    userAgent?: string,
    mfaUsed: boolean = false
): Promise<{ locked: boolean; remainingAttempts?: number; error?: string; }> {
    try {
        const userRecord = await adminAuth.getUserByEmail(email);
        const userDocRef = db.collection('users').doc(userRecord.uid);
        const userDoc = await userDocRef.get();

        if (!userDoc.exists) {
            return { locked: false, error: "Usuario no encontrado en Firestore." };
        }

        const userData = userDoc.data();
        const currentAttempts = userData?.failedLoginAttempts || 0;
        const newAttempts = currentAttempts + 1;

        // Get IP and User-Agent if not provided
        const finalIP = ipAddress || await getClientIP();
        const finalUserAgent = userAgent || await getClientUserAgent();

        if (newAttempts >= MAX_LOGIN_ATTEMPTS) {
            // Lock the account in Firestore and disable it in Auth
            await userDocRef.update({ 
                failedLoginAttempts: newAttempts,
                isLocked: true 
            });
            await adminAuth.updateUser(userRecord.uid, { disabled: true });
            
            // Create audit log for the account lock
            await createAuditLog(
                userRecord.uid, 
                email, 
                'ACCOUNT_LOCKED', 
                'User', 
                userRecord.uid, 
                { reason: `Account locked after ${newAttempts} failed login attempts.` }
            );

            // Security Logging
            await logLoginAttempt(
                email,
                'failed',
                finalIP,
                finalUserAgent,
                'account_locked',
                userRecord.uid
            );
            
            await logUserActivity(
                userRecord.uid,
                email,
                `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim() || 'Usuario Desconocido',
                'ACCOUNT_LOCKED',
                `Cuenta bloqueada tras ${newAttempts} intentos fallidos de inicio de sesión`,
                finalIP,
                finalUserAgent,
                { intentosFallidos: newAttempts, email, mfaUsed }
            );

            await logSecurityEvent(
                'critical',
                'authentication',
                `Cuenta ${email} bloqueada por múltiples intentos fallidos`,
                userRecord.uid,
                email,
                undefined,
                { failedAttempts: newAttempts, maxAttempts: MAX_LOGIN_ATTEMPTS, mfaUsed }
            );

            // Detect multiple failed login anomaly
            await detectMultipleFailedLogins(email);

            return { locked: true };
        } else {
            // Just increment the attempts
            await userDocRef.update({ failedLoginAttempts: newAttempts });

            // Log failed attempt with full details
            await logLoginAttempt(
                email,
                'failed',
                finalIP,
                finalUserAgent,
                'invalid_credentials',
                userRecord.uid
            );

            await logUserActivity(
                userRecord.uid,
                email,
                `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim() || 'Usuario Desconocido',
                'LOGIN_FAILED',
                `Intento de inicio de sesión fallido (${newAttempts}/${MAX_LOGIN_ATTEMPTS})`,
                finalIP,
                finalUserAgent,
                { email, intentosFallidos: newAttempts, mfaUsed }
            );

            return { locked: false, remainingAttempts: MAX_LOGIN_ATTEMPTS - newAttempts };
        }

    } catch (error: any) {
        console.error("Server registerFailedAttempt Error:", error);
        // This might happen if the email doesn't exist, which is a valid scenario.
        return { locked: false };
    }
}


/**
 * Checks if MFA is required for this user and device.
 * Returns userId if credentials are valid, and indicates if MFA verification is needed.
 * @param email The user's email.
 * @param deviceFingerprint The device fingerprint.
 * @returns Object with userId and mfaRequired flag
 */
export async function checkMFARequired(
    email: string, 
    deviceFingerprint: string
): Promise<{ 
    valid: boolean; 
    userId?: string; 
    mfaRequired?: boolean;
    deviceTrusted?: boolean;
    error?: string;
}> {
    try {
        const userRecord = await adminAuth.getUserByEmail(email);
        const userId = userRecord.uid;
        
        console.log('[checkMFARequired] Checking MFA for:', { email, userId, fingerprint: deviceFingerprint.substring(0, 10) + '...' });
        
        // Check if user has MFA enabled
        const mfaStatus = await checkMFAStatus(userId);
        console.log('[checkMFARequired] MFA status:', mfaStatus);
        
        if (!mfaStatus.enabled) {
            // MFA not enabled, no need to verify
            console.log('[checkMFARequired] MFA not enabled - returning mfaRequired: false');
            return { 
                valid: true, 
                userId, 
                mfaRequired: false,
                deviceTrusted: false 
            };
        }
        
        // Check if device is trusted
        const deviceTrusted = await isDeviceTrusted(userId, deviceFingerprint);
        console.log('[checkMFARequired] Device check result:', deviceTrusted);
        
        return {
            valid: true,
            userId,
            mfaRequired: !deviceTrusted.trusted,
            deviceTrusted: deviceTrusted.trusted
        };
        
    } catch (error: any) {
        console.error("checkMFARequired Error:", error);
        return { 
            valid: false, 
            error: "Error verificando requisitos MFA" 
        };
    }
}

/**
 * Resets the failed login attempts counter for a user upon successful login.
 * Also registers device activity for security tracking.
 * @param email The user's email.
 * @param ipAddress Optional IP address.
 * @param userAgent Optional user agent string.
 * @param mfaUsed Whether MFA was used/required in this login.
 * @param deviceTrusted Whether the device is already trusted.
 */
export async function registerSuccessfulLogin(
    email: string, 
    ipAddress?: string,
    userAgent?: string,
    mfaUsed: boolean = false,
    deviceTrusted: boolean = false
): Promise<{ success: boolean }> {
    try {
        const userRecord = await adminAuth.getUserByEmail(email);
        const userDocRef = db.collection('users').doc(userRecord.uid);
        const userDoc = await userDocRef.get();
        const userData = userDoc.data();

        if (userDoc.exists && userData?.failedLoginAttempts > 0) {
            await userDocRef.update({ failedLoginAttempts: 0 });
        }

        // Parse user agent to extract device info
        const deviceInfo = parseUserAgent(userAgent || '');
        const deviceId = generateDeviceId(ipAddress, userAgent);

        // Security Logging
        console.log('[registerSuccessfulLogin] About to log login attempt with:', {
            email,
            status: 'success',
            mfaUsed,
            deviceTrusted,
            userId: userRecord.uid
        });

        await logLoginAttempt(
            email,
            'success',
            ipAddress,
            userAgent,
            undefined,
            userRecord.uid,
            mfaUsed,
            deviceTrusted
        );

        console.log('[registerSuccessfulLogin] About to log user activity with metadata:', {
            email,
            action: 'LOGIN_SUCCESS',
            metadata: { email, loginTime: new Date().toISOString(), mfaUsed, deviceTrusted }
        });

        await logUserActivity(
            userRecord.uid,
            email,
            `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim() || 'Usuario Desconocido',
            'LOGIN_SUCCESS',
            'Inicio de sesión exitoso',
            ipAddress || await getClientIP(),
            userAgent || await getClientUserAgent(),
            { email, loginTime: new Date().toISOString(), mfaUsed, deviceTrusted }
        );

        // Log device activity
        if (ipAddress && userAgent) {
            await logDeviceActivity(
                userRecord.uid,
                email,
                deviceId,
                deviceInfo.deviceName,
                deviceInfo.deviceType,
                ipAddress,
                userAgent,
                deviceTrusted
            );
        }

        // Run anomaly detection
        await runAnomalyDetection(userRecord.uid, email, 'LOGIN_SUCCESS', ipAddress);

        return { success: true };

    } catch (error: any) {
        // It's not critical if this fails, so we just log it.
        console.error("Server registerSuccessfulLogin Error:", error);
        return { success: false };
    }
}

/**
 * Parse user agent string to extract device information
 */
function parseUserAgent(userAgent: string) {
    const ua = userAgent.toLowerCase();
    
    let deviceType = 'desktop';
    if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
        deviceType = 'mobile';
    } else if (ua.includes('tablet') || ua.includes('ipad')) {
        deviceType = 'tablet';
    }

    let browser = 'Unknown';
    if (ua.includes('chrome')) browser = 'Chrome';
    else if (ua.includes('firefox')) browser = 'Firefox';
    else if (ua.includes('safari')) browser = 'Safari';
    else if (ua.includes('edge')) browser = 'Edge';

    let os = 'Unknown';
    if (ua.includes('windows')) os = 'Windows';
    else if (ua.includes('mac')) os = 'macOS';
    else if (ua.includes('linux')) os = 'Linux';
    else if (ua.includes('android')) os = 'Android';
    else if (ua.includes('ios') || ua.includes('iphone') || ua.includes('ipad')) os = 'iOS';

    const deviceName = `${browser} on ${os}`;

    return { deviceType, deviceName, browser, os };
}

/**
 * Generate a consistent device ID based on IP and user agent
 */
function generateDeviceId(ipAddress?: string, userAgent?: string): string {
    const combined = `${ipAddress || 'unknown'}-${userAgent || 'unknown'}`;
    // Simple hash function
    let hash = 0;
    for (let i = 0; i < combined.length; i++) {
        const char = combined.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash = hash & hash;
    }
    return `device-${Math.abs(hash).toString(36)}`;
}
