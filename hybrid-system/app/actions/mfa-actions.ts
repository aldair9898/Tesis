/**
 * Server actions for MFA (Multi-Factor Authentication)
 * Handles TOTP setup, verification, and management
 */

'use server';

import { db } from '@/lib/firebase-admin';
import { generateTOTPSecret, verifyTOTPToken } from '@/lib/mfa/totp';
import { generateQRCode } from '@/lib/mfa/qr-generator';
import { logUserActivity, logSecurityEvent, getClientIP, getClientUserAgent } from './security-logging-actions';
import { runAnomalyDetection } from './anomaly-detection';

/**
 * Enables MFA for a user by generating a new TOTP secret
 * Returns the secret and QR code for the user to scan with their authenticator app
 * 
 * @param userId - The Firebase Auth UID of the user
 * @returns Object with secret (to backup) and qrCodeDataURL (to display)
 */
export async function enableMFA(userId: string): Promise<{
  success: boolean;
  secret?: string;
  qrCodeDataURL?: string;
  error?: string;
}> {
  try {
    // Get user data to get their email
    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return { success: false, error: 'Usuario no encontrado' };
    }

    const userData = userDoc.data();
    const userEmail = userData?.email;

    if (!userEmail) {
      return { success: false, error: 'Email del usuario no encontrado' };
    }

    // Generate TOTP secret and otpauth URL
    const { secret, otpauthURL } = generateTOTPSecret(userEmail, 'Access Matrix');

    // Generate QR code
    const qrCodeDataURL = await generateQRCode(otpauthURL);

    // Store the secret in Firestore (encrypted in production!)
    // For now, store in plaintext - TODO: implement encryption
    await db.collection('users').doc(userId).update({
      mfaSecret: secret,
      mfaEnabled: false, // Not enabled until user verifies first code
      mfaSetupAt: new Date().toISOString(),
    });

    return {
      success: true,
      secret: secret, // User should backup this secret
      qrCodeDataURL: qrCodeDataURL,
    };
  } catch (error: any) {
    console.error('Error enabling MFA:', error);
    return { success: false, error: error.message || 'Error al habilitar MFA' };
  }
}

/**
 * Verifies the initial TOTP code during MFA setup
 * If valid, enables MFA for the user
 * 
 * @param userId - The Firebase Auth UID of the user
 * @param code - The 6-digit TOTP code from the user's authenticator app
 * @returns Success status
 */
export async function verifyAndEnableMFA(userId: string, code: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    // Get user's MFA secret
    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return { success: false, error: 'Usuario no encontrado' };
    }

    const userData = userDoc.data();
    const mfaSecret = userData?.mfaSecret;

    if (!mfaSecret) {
      return { success: false, error: 'MFA no configurado para este usuario' };
    }

    // Verify the code
    const isValid = verifyTOTPToken(mfaSecret, code);

    if (!isValid) {
      return { success: false, error: 'Código incorrecto' };
    }

    // Enable MFA
    await db.collection('users').doc(userId).update({
      mfaEnabled: true,
      mfaEnabledAt: new Date().toISOString(),
    });

    // Security Logging
    const clientIP = await getClientIP();
    const clientUserAgent = await getClientUserAgent();
    
    await logUserActivity(
      userId,
      userData?.email || '',
      `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim() || 'Usuario Desconocido',
      'MFA_ENABLED',
      'Autenticación de dos factores habilitada',
      clientIP,
      clientUserAgent,
      { email: userData?.email, metodo: 'TOTP' }
    );

    await logSecurityEvent(
      'info',
      'authentication',
      `MFA habilitado para usuario ${userData?.email}`,
      userId,
      userData?.email,
      undefined,
      { method: 'totp' }
    );

    // Run anomaly detection
    await runAnomalyDetection(userId, userData?.email || '', 'MFA_ENABLED');

    return { success: true };
  } catch (error: any) {
    console.error('Error verifying and enabling MFA:', error);
    return { success: false, error: error.message || 'Error al verificar código' };
  }
}

/**
 * Verifies a TOTP code during login
 * 
 * @param userId - The Firebase Auth UID of the user
 * @param code - The 6-digit TOTP code from the user's authenticator app
 * @returns Success status
 */
export async function verifyMFACode(userId: string, code: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    // Get user's MFA secret
    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return { success: false, error: 'Usuario no encontrado' };
    }

    const userData = userDoc.data();
    const mfaSecret = userData?.mfaSecret;
    const mfaEnabled = userData?.mfaEnabled;

    if (!mfaEnabled) {
      return { success: false, error: 'MFA no está habilitado para este usuario' };
    }

    if (!mfaSecret) {
      return { success: false, error: 'Secreto MFA no encontrado' };
    }

    // Verify the code
    const isValid = verifyTOTPToken(mfaSecret, code);

    if (!isValid) {
      return { success: false, error: 'Código incorrecto' };
    }

    // Update last MFA verification time
    await db.collection('users').doc(userId).update({
      lastMFAVerification: new Date().toISOString(),
    });

    return { success: true };
  } catch (error: any) {
    console.error('Error verifying MFA code:', error);
    return { success: false, error: error.message || 'Error al verificar código' };
  }
}

/**
 * Disables MFA for a user
 * Requires verification of current TOTP code or admin action
 * 
 * @param userId - The Firebase Auth UID of the user
 * @param code - The 6-digit TOTP code for verification
 * @returns Success status
 */
export async function disableMFA(userId: string, code: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    // Get user's MFA secret
    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return { success: false, error: 'Usuario no encontrado' };
    }

    const userData = userDoc.data();
    const mfaSecret = userData?.mfaSecret;
    const mfaEnabled = userData?.mfaEnabled;

    if (!mfaEnabled) {
      return { success: false, error: 'MFA no está habilitado' };
    }

    if (!mfaSecret) {
      return { success: false, error: 'Secreto MFA no encontrado' };
    }

    // Verify the code before disabling
    const isValid = verifyTOTPToken(mfaSecret, code);

    if (!isValid) {
      return { success: false, error: 'Código incorrecto' };
    }

    // Disable MFA and remove secret
    await db.collection('users').doc(userId).update({
      mfaEnabled: false,
      mfaSecret: null,
      mfaDisabledAt: new Date().toISOString(),
    });

    // Security Logging
    const clientIP = await getClientIP();
    const clientUserAgent = await getClientUserAgent();
    
    await logUserActivity(
      userId,
      userData?.email || '',
      `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim() || 'Usuario Desconocido',
      'MFA_DISABLED',
      'Autenticación de dos factores deshabilitada',
      clientIP,
      clientUserAgent,
      { email: userData?.email, metodo: 'TOTP', razon: 'Usuario' }
    );

    await logSecurityEvent(
      'warning',
      'authentication',
      `MFA deshabilitado para usuario ${userData?.email}`,
      userId,
      userData?.email,
      undefined,
      { method: 'totp', disabledBy: 'user' }
    );

    // Run anomaly detection
    await runAnomalyDetection(userId, userData?.email || '', 'MFA_DISABLED');

    return { success: true };
  } catch (error: any) {
    console.error('Error disabling MFA:', error);
    return { success: false, error: error.message || 'Error al deshabilitar MFA' };
  }
}

/**
 * Disables MFA for a user (Admin action - no code required)
 * Used by administrators to disable MFA for users
 * 
 * @param userId - The Firebase Auth UID of the user
 * @param adminUserId - The Firebase Auth UID of the admin performing the action
 * @returns Success status
 */
export async function adminDisableMFA(userId: string, adminUserId: string): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    // TODO: Verify adminUserId has admin permissions
    // For now, we'll allow any user to disable (you can add permission check later)

    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return { success: false, error: 'Usuario no encontrado' };
    }

    const userData = userDoc.data();
    const adminDoc = await db.collection('users').doc(adminUserId).get();
    const adminData = adminDoc.data();

    // Disable MFA and remove secret
    await db.collection('users').doc(userId).update({
      mfaEnabled: false,
      mfaSecret: null,
      mfaDisabledAt: new Date().toISOString(),
      mfaDisabledBy: adminUserId,
    });

    // Also remove all trusted devices
    const devicesSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .get();

    const batch = db.batch();
    devicesSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    await batch.commit();

    // Security Logging
    const clientIP = await getClientIP();
    const clientUserAgent = await getClientUserAgent();
    
    await logUserActivity(
      userId,
      userData?.email || '',
      `${userData?.firstName || ''} ${userData?.lastName || ''}`.trim() || 'Usuario Desconocido',
      'MFA_DISABLED_BY_ADMIN',
      `MFA deshabilitado por administrador ${adminData?.email || adminUserId}`,
      clientIP,
      clientUserAgent,
      { email: userData?.email, metodo: 'TOTP', razon: 'Administrador', admin: adminData?.email || adminUserId }
    );

    await logSecurityEvent(
      'critical',
      'authentication',
      `MFA deshabilitado por administrador para usuario ${userData?.email}`,
      userId,
      userData?.email,
      undefined,
      { 
        method: 'totp', 
        disabledBy: 'admin',
        adminId: adminUserId,
        adminEmail: adminData?.email,
        trustedDevicesRemoved: devicesSnapshot.size
      }
    );

    // Run anomaly detection for critical action
    await runAnomalyDetection(adminUserId, adminData?.email || '', 'MFA_DISABLED_BY_ADMIN');

    console.log(`🔓 Admin ${adminUserId} deshabilitó MFA para usuario ${userId}`);
    return { success: true };
  } catch (error: any) {
    console.error('Error admin disabling MFA:', error);
    return { success: false, error: error.message || 'Error al deshabilitar MFA' };
  }
}

/**
 * Checks if a user has MFA enabled
 * 
 * @param userId - The Firebase Auth UID of the user
 * @returns MFA status
 */
export async function checkMFAStatus(userId: string): Promise<{
  enabled: boolean;
  setupComplete: boolean;
  error?: string;
}> {
  try {
    const userDoc = await db.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return { enabled: false, setupComplete: false, error: 'Usuario no encontrado' };
    }

    const userData = userDoc.data();
    const mfaEnabled = userData?.mfaEnabled === true;
    const mfaSecret = userData?.mfaSecret;

    return {
      enabled: mfaEnabled,
      setupComplete: !!mfaSecret, // Has secret but may not be enabled yet
    };
  } catch (error: any) {
    console.error('Error checking MFA status:', error);
    return { enabled: false, setupComplete: false, error: error.message };
  }
}

/**
 * Remove a trusted device
 */
export async function removeTrustedDevice(
  userId: string,
  deviceId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const devicesSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .where('deviceId', '==', deviceId)
      .get();

    if (devicesSnapshot.empty) {
      return { success: false, error: 'Dispositivo no encontrado' };
    }

    // Delete the device
    await devicesSnapshot.docs[0].ref.delete();

    return { success: true };
  } catch (error: any) {
    console.error('Error removing trusted device:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Clean up old trusted devices (older than 30 days)
 */
export async function cleanupOldTrustedDevices(
  userId: string
): Promise<{ success: boolean; removed: number; error?: string }> {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const cutoffDate = thirtyDaysAgo.toISOString();

    const oldDevicesSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .where('lastSeen', '<', cutoffDate)
      .get();

    // Delete old devices
    const batch = db.batch();
    oldDevicesSnapshot.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });

    await batch.commit();

    return {
      success: true,
      removed: oldDevicesSnapshot.size,
    };
  } catch (error: any) {
    console.error('Error cleaning up old trusted devices:', error);
    return { success: false, removed: 0, error: error.message };
  }
}

/**
 * Get all trusted devices for a user
 */
export async function getTrustedDevices(userId: string): Promise<{
  success: boolean;
  devices?: Array<{
    id: string;
    deviceId: string;
    deviceName: string;
    browser: string;
    os: string;
    deviceType: string;
    ipAddress: string;
    lastSeen: string;
    firstSeen: string;
  }>;
  error?: string;
}> {
  try {
    const devicesSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .where('isTrusted', '==', true)
      .orderBy('lastSeen', 'desc')
      .get();

    const devices = devicesSnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as any[];

    return { success: true, devices };
  } catch (error: any) {
    console.error('Error getting trusted devices:', error);
    return { success: false, error: error.message };
  }
}

