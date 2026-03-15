/**
 * Server actions for trusted devices management
 * Handles device registration, verification, and removal
 */

'use server';

import { getDb } from '@/src/firebase/init-server-stub';

export interface TrustedDevice {
  id: string;
  deviceFingerprint: string;
  deviceName: string;
  browser: string;
  os: string;
  deviceType: string;
  addedAt: string;
  lastUsed: string;
  ipAddress?: string;
}

/**
 * Checks if a device is trusted for a user
 * 
 * @param userId - The Firebase Auth UID
 * @param deviceFingerprint - The device fingerprint
 * @returns Object with trusted status
 */
export async function isDeviceTrusted(
  userId: string,
  deviceFingerprint: string
): Promise<{ trusted: boolean; error?: string }> {
  try {
    console.log('🔍 Verificando dispositivo confiable:', { userId, fingerprint: deviceFingerprint.substring(0, 10) + '...' });
    
    const { firestore } = await getDb();

    const deviceDoc = await firestore
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .doc(deviceFingerprint)
      .get();

    if (!deviceDoc.exists) {
      console.log('❌ Dispositivo NO es confiable');
      return { trusted: false };
    }

    console.log('✅ Dispositivo ES confiable');
    
    // Update last used timestamp
    await deviceDoc.ref.update({
      lastUsed: new Date().toISOString(),
    });

    return { trusted: true };
  } catch (error) {
    console.error('Error checking trusted device:', error);
    return { trusted: false, error: 'Error verificando dispositivo' };
  }
}

/**
 * Registers a new trusted device for a user
 * Called after successful MFA verification
 * 
 * @param userId - The Firebase Auth UID
 * @param deviceFingerprint - The device fingerprint
 * @returns Success status
 */
export async function registerTrustedDevice(
  userId: string,
  deviceFingerprint: string
): Promise<{ success: boolean; error?: string }> {
  try {
    console.log('📝 Registrando dispositivo confiable:', { userId, fingerprint: deviceFingerprint.substring(0, 10) + '...' });
    
    const { firestore } = await getDb();
    
    // Import device detection on server side
    const { detectDevice } = await import('@/lib/device-detection');
    
    // Get user agent from headers (if available)
    const headers = typeof window === 'undefined' ? {} : { userAgent: navigator.userAgent };
    const userAgent = headers.userAgent || '';
    
    // Detect device information
    const deviceInfo = detectDevice(userAgent);
    
    // Get IP address (will be detected on client and passed, or from server headers)
    let ipAddress = 'unknown';
    try {
      if (typeof window !== 'undefined') {
        // Client-side: fetch IP from external service
        const ipResponse = await fetch('https://api.ipify.org?format=json');
        const ipData = await ipResponse.json();
        ipAddress = ipData.ip || 'unknown';
      }
    } catch (error) {
      console.log('Could not fetch IP address:', error);
    }
    
    const deviceData = {
      deviceFingerprint: deviceFingerprint,
      deviceName: deviceInfo.deviceName,
      browser: deviceInfo.browser + (deviceInfo.browserVersion ? ` ${deviceInfo.browserVersion}` : ''),
      os: deviceInfo.os + (deviceInfo.osVersion ? ` ${deviceInfo.osVersion}` : ''),
      deviceType: deviceInfo.deviceType,
      addedAt: new Date().toISOString(),
      lastUsed: new Date().toISOString(),
      ipAddress: ipAddress,
      userAgent: deviceInfo.userAgent,
    };

    await firestore
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .doc(deviceFingerprint)
      .set(deviceData);

    console.log('✅ Dispositivo registrado exitosamente:', deviceData.deviceName);
    return { success: true };
  } catch (error: any) {
    console.error('Error registering trusted device:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Gets all trusted devices for a user
 * 
 * @param userId - The Firebase Auth UID
 * @returns List of trusted devices
 */
export async function getTrustedDevices(
  userId: string
): Promise<{ success: boolean; devices?: TrustedDevice[]; error?: string }> {
  try {
    console.log('📱 Obteniendo dispositivos confiables para usuario:', userId);
    
    const { firestore } = await getDb();

    // Try to get devices without orderBy first to avoid index issues
    let devicesSnapshot;
    try {
      devicesSnapshot = await firestore
        .collection('users')
        .doc(userId)
        .collection('trustedDevices')
        .get();
      
      console.log(`📊 ${devicesSnapshot.size} documentos encontrados en trustedDevices`);
    } catch (orderError) {
      console.error('Error al obtener dispositivos:', orderError);
      throw orderError;
    }

    const devices: TrustedDevice[] = devicesSnapshot.docs.map(doc => {
      const data = doc.data();
      console.log('📱 Dispositivo:', doc.id, data);
      return {
        id: doc.id,
        deviceFingerprint: data.deviceFingerprint || doc.id,
        deviceName: data.deviceName || 'Dispositivo desconocido',
        browser: data.browser || 'Unknown',
        os: data.os || 'Unknown',
        deviceType: data.deviceType || 'desktop',
        addedAt: data.addedAt || data.createdAt || data.firstSeen || new Date().toISOString(),
        lastUsed: data.lastUsed || data.lastSeen || data.updatedAt || new Date().toISOString(),
        ipAddress: data.ipAddress,
      };
    });

    // Sort by lastUsed in memory
    devices.sort((a, b) => {
      const dateA = new Date(a.lastUsed).getTime();
      const dateB = new Date(b.lastUsed).getTime();
      return dateB - dateA; // Descending order (newest first)
    });

    console.log(`✅ ${devices.length} dispositivos procesados y ordenados`);
    return { success: true, devices };
  } catch (error: any) {
    console.error('❌ Error getting trusted devices:', error);
    return { success: false, devices: [], error: error.message };
  }
}

/**
 * Removes a trusted device
 * User will need to verify MFA next time they login from this device
 * 
 * @param userId - The Firebase Auth UID
 * @param deviceFingerprint - The device fingerprint to remove
 * @returns Success status
 */
export async function removeTrustedDevice(
  userId: string,
  deviceFingerprint: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { firestore } = await getDb();

    await firestore
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .doc(deviceFingerprint)
      .delete();

    return { success: true };
  } catch (error: any) {
    console.error('Error removing trusted device:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Removes all trusted devices for a user
 * Useful when user wants to reset all their trusted devices
 * 
 * @param userId - The Firebase Auth UID
 * @returns Success status
 */
export async function removeAllTrustedDevices(
  userId: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const { firestore } = await getDb();

    const devicesSnapshot = await firestore
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .get();

    const batch = firestore.batch();
    devicesSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });

    await batch.commit();

    return { success: true };
  } catch (error: any) {
    console.error('Error removing all trusted devices:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Gets the current device fingerprint from the database
 * Used to identify if current device is trusted
 * 
 * @param userId - The Firebase Auth UID
 * @param deviceFingerprint - The device fingerprint
 * @returns Device information or null
 */
export async function getCurrentDeviceInfo(
  userId: string,
  deviceFingerprint: string
): Promise<{ device: TrustedDevice | null; error?: string }> {
  try {
    const { firestore } = await getDb();

    const deviceDoc = await firestore
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .doc(deviceFingerprint)
      .get();

    if (!deviceDoc.exists) {
      return { device: null };
    }

    return { device: deviceDoc.data() as TrustedDevice };
  } catch (error: any) {
    console.error('Error getting current device info:', error);
    return { device: null, error: error.message };
  }
}
