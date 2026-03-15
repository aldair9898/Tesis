"use server";

import { db } from '@/lib/firebase-admin';
import { headers } from 'next/headers';

/**
 * Extrae la dirección IP del cliente desde los headers
 * Intenta obtenerla de varios headers posibles (proxies, load balancers, desarrollo local)
 */
export async function getClientIP(): Promise<string> {
  try {
    const headersList = headers();
    
    // Intentar obtener de headers en orden de precedencia
    const forwarded = headersList.get('x-forwarded-for');
    if (forwarded) {
      return forwarded.split(',')[0].trim();
    }
    
    const realIp = headersList.get('x-real-ip');
    if (realIp) {
      return realIp;
    }
    
    const clientIp = headersList.get('cf-connecting-ip'); // Cloudflare
    if (clientIp) {
      return clientIp;
    }
    
    const xClientIp = headersList.get('x-client-ip');
    if (xClientIp) {
      return xClientIp;
    }

    const xForwardedIp = headersList.get('x-forwarded');
    if (xForwardedIp) {
      return xForwardedIp.split(',')[0].trim();
    }
    
    // Para desarrollo local
    return '127.0.0.1';
  } catch (error) {
    console.error('[getClientIP] Error:', error);
    return '127.0.0.1';
  }
}

/**
 * Extrae el User-Agent (navegador/dispositivo) del cliente
 */
export async function getClientUserAgent(): Promise<string> {
  try {
    const headersList = headers();
    const userAgent = headersList.get('user-agent');
    
    if (userAgent && userAgent.trim()) {
      return userAgent;
    }
    
    // Fallback para desarrollo
    return 'Development Browser (User-Agent not available)';
  } catch (error) {
    console.error('[getClientUserAgent] Error:', error);
    return 'Development Browser (User-Agent not available)';
  }
}

/**
 * Logs user activity to the userActivity collection
 * @param userId - User ID
 * @param userEmail - User email
 * @param userName - User full name
 * @param action - Action performed (e.g., 'USER_UPDATED', 'CREAR_USUARIO')
 * @param description - Detailed description of the action
 * @param ipAddress - IP address from where the action was performed
 * @param userAgent - Browser/device information
 * @param metadata - Additional metadata about the action (e.g., before/after data)
 */
export async function logUserActivity(
  userId: string,
  userEmail: string,
  userName: string,
  action: string,
  description: string,
  ipAddress?: string,
  userAgent?: string,
  metadata?: Record<string, any>
) {
  try {
    const activityData: any = {
      userId,
      userEmail,
      userName: userName || 'Usuario Desconocido',
      action,
      description,
      ipAddress: ipAddress || 'N/A',
      userAgent: userAgent || 'N/A',
      timestamp: new Date().toISOString(),
    };

    // Add metadata if provided (includes before/after data)
    // For LOGIN_SUCCESS actions, ensure mfaUsed and deviceTrusted are at top level of metadata
    if (metadata) {
      activityData.metadata = metadata;
    }

    console.log(`[logUserActivity] Saving ${action} to userActivity:`, {
      userEmail,
      action,
      metadata: metadata,
    });

    await db.collection('userActivity').add(activityData);
  } catch (error) {
    console.error('Error logging user activity:', error);
  }
}

/**
 * Logs password reset events to the passwordResets collection
 */
export async function logPasswordReset(
  userId: string,
  userEmail: string,
  userName: string | undefined,
  initiatedBy: string,
  initiatedByName: string | undefined,
  type: 'reset' | 'change' | 'force-reset',
  status: 'initiated' | 'completed' | 'failed' | 'expired',
  ipAddress: string = 'N/A',
  userAgent: string = 'N/A',
  systemsAffected?: string[]
) {
  try {
    const resetData: any = {
      userId,
      userEmail,
      userName: userName || 'Sistema',
      initiatedBy,
      initiatedByName: initiatedByName || 'Sistema',
      type,
      status,
      ipAddress,
      userAgent,
      timestamp: new Date().toISOString(),
    };

    if (status === 'completed') {
      resetData.completedAt = new Date().toISOString();
    }

    if (systemsAffected && systemsAffected.length > 0) {
      resetData.systemsAffected = systemsAffected;
    }

    console.log(`[logPasswordReset] Saving password reset:`, {
      userEmail,
      type,
      status,
      initiatedBy: initiatedByName,
    });

    await db.collection('passwordResets').add(resetData);
  } catch (error) {
    console.error('Error logging password reset:', error);
  }
}

/**
 * Logs access control changes to the accessLogs collection
 */
export async function logAccessChange(
  userId: string,
  userEmail: string,
  action: 'grant' | 'revoke' | 'modify',
  resourceType: string,
  resourceId: string,
  resourceName: string,
  actorId: string,
  actorEmail: string,
  changes?: any
) {
  try {
    await db.collection('accessLogs').add({
      userId,
      userEmail,
      action,
      resourceType,
      resourceId,
      resourceName,
      actorId,
      actorEmail,
      timestamp: new Date().toISOString(),
      status: 'success',
      changes: changes || {},
    });
  } catch (error) {
    console.error('Error logging access change:', error);
  }
}

/**
 * Logs security events to the securityLogs collection
 */
export async function logSecurityEvent(
  level: 'info' | 'warning' | 'error' | 'critical',
  category: 'authentication' | 'authorization' | 'data_access' | 'configuration' | 'system',
  message: string,
  userId?: string,
  userEmail?: string,
  ipAddress?: string,
  metadata?: any
) {
  try {
    const logData: any = {
      level,
      category,
      message,
      timestamp: new Date().toISOString(),
      source: 'hybrid-system',
    };

    if (userId) logData.userId = userId;
    if (userEmail) logData.userEmail = userEmail;
    if (ipAddress) logData.ipAddress = ipAddress;
    if (metadata) logData.metadata = metadata;

    await db.collection('securityLogs').add(logData);
  } catch (error) {
    console.error('Error logging security event:', error);
  }
}

/**
 * Logs login attempts to the loginAttempts collection
 */
export async function logLoginAttempt(
  userEmail: string,
  status: 'success' | 'failed' | 'blocked',
  ipAddress: string,
  userAgent: string,
  failureReason?: string,
  userId?: string,
  mfaUsed?: boolean,
  deviceTrusted?: boolean
) {
  try {
    const metadata: any = {};
    if (mfaUsed !== undefined) metadata.mfaUsed = mfaUsed;
    if (deviceTrusted !== undefined) metadata.deviceTrusted = deviceTrusted;

    const attemptData: any = {
      userEmail,
      status,
      ipAddress,
      userAgent,
      timestamp: new Date().toISOString(),
    };

    if (userId) attemptData.userId = userId;
    if (failureReason) attemptData.failureReason = failureReason;
    if (Object.keys(metadata).length > 0) attemptData.metadata = metadata;

    console.log('[logLoginAttempt] Saving to loginAttempts collection:', {
      userEmail,
      status,
      metadata,
      attemptData
    });

    await db.collection('loginAttempts').add(attemptData);
  } catch (error) {
    console.error('Error logging login attempt:', error);
  }
}

/**
 * Logs security anomalies to the securityAnomalies collection
 */
export async function logSecurityAnomaly(
  type: string,
  severity: 'low' | 'medium' | 'high' | 'critical',
  description: string,
  userId?: string,
  userEmail?: string,
  ipAddress?: string,
  detectedBy?: string,
  metadata?: any
) {
  try {
    await db.collection('securityAnomalies').add({
      type,
      severity,
      description,
      userId: userId || 'N/A',
      userEmail: userEmail || 'N/A',
      ipAddress: ipAddress || 'N/A',
      detectedBy: detectedBy || 'system',
      detectedAt: new Date().toISOString(),
      status: 'open',
      metadata: metadata || {},
    });
  } catch (error) {
    console.error('Error logging security anomaly:', error);
  }
}

/**
 * Logs device registration/usage to the userDevices collection
 */
export async function logDeviceActivity(
  userId: string,
  userEmail: string,
  deviceId: string,
  deviceName: string,
  deviceType: string,
  ipAddress: string,
  userAgent: string,
  isTrusted: boolean = false
) {
  try {
    await db.collection('userDevices').add({
      userId,
      userEmail,
      deviceId,
      deviceName,
      deviceType,
      ipAddress,
      userAgent,
      isTrusted,
      firstSeen: new Date().toISOString(),
      lastSeen: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error logging device activity:', error);
  }
}

/**
 * Logs security alerts to the securityAlerts collection
 */
export async function logSecurityAlert(
  type: string,
  severity: 'low' | 'medium' | 'high' | 'critical',
  title: string,
  description: string,
  userId?: string,
  userEmail?: string,
  ipAddress?: string,
  metadata?: any
) {
  try {
    await db.collection('securityAlerts').add({
      type,
      severity,
      title,
      description,
      userId: userId || 'N/A',
      userEmail: userEmail || 'N/A',
      ipAddress: ipAddress || 'N/A',
      timestamp: new Date().toISOString(),
      status: 'open',
      metadata: metadata || {},
    });
  } catch (error) {
    console.error('Error logging security alert:', error);
  }
}

/**
 * Logs file export activity to the userActivity collection
 * Called whenever a user exports data (Excel, CSV, PDF, etc.)
 * @param userId - User ID
 * @param userEmail - User email
 * @param userName - User full name
 * @param exportType - Type of export (e.g., 'Excel', 'CSV', 'PDF')
 * @param moduleName - Module being exported from (e.g., 'Usuarios', 'Inventario de Accesos', 'Perfiles de Acceso')
 * @param recordCount - Number of records exported
 * @param ipAddress - IP address
 * @param userAgent - User agent
 */
export async function logExport(
  userId: string,
  userEmail: string,
  userName: string,
  exportType: string,
  moduleName: string,
  recordCount: number,
  ipAddress?: string,
  userAgent?: string
) {
  try {
    await logUserActivity(
      userId,
      userEmail,
      userName,
      'EXPORT_DATA',
      `Exportó ${recordCount} registro(s) en formato ${exportType} desde el módulo: ${moduleName}`,
      ipAddress,
      userAgent,
      {
        exportType,
        moduleName,
        recordCount,
        exportedAt: new Date().toISOString(),
      }
    );
  } catch (error) {
    console.error('Error logging export:', error);
  }
}
