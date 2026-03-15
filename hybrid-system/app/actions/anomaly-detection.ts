/**
 * Anomaly Detection Service
 * Detects suspicious patterns in user behavior
 */

'use server';

import { db } from '@/lib/firebase-admin';
import { logSecurityAnomaly } from './security-logging-actions';

/**
 * Check for login from unusual location
 */
export async function detectUnusualLocation(
  userId: string,
  userEmail: string,
  currentIP: string,
  currentCountry: string
) {
  try {
    // Get user's recent login history
    const recentLogins = await db
      .collection('loginAttempts')
      .where('userId', '==', userId)
      .where('status', '==', 'success')
      .orderBy('timestamp', 'desc')
      .limit(10)
      .get();

    const countries = new Set<string>();
    recentLogins.docs.forEach(doc => {
      const country = doc.data().location?.country;
      if (country) countries.add(country);
    });

    // If this country is new and user has login history
    if (countries.size > 0 && !countries.has(currentCountry)) {
      await logSecurityAnomaly(
        'unusual_location',
        'medium',
        `Login from new country: ${currentCountry}`,
        userId,
        userEmail,
        currentIP,
        'auto_detection',
        { previousCountries: Array.from(countries), newCountry: currentCountry }
      );
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error detecting unusual location:', error);
    return false;
  }
}

/**
 * Check for multiple failed login attempts
 */
export async function detectMultipleFailedLogins(email: string, ipAddress?: string) {
  try {
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000).toISOString();

    const failedAttempts = await db
      .collection('loginAttempts')
      .where('email', '==', email)
      .where('status', '==', 'failed')
      .where('timestamp', '>=', fiveMinutesAgo)
      .get();

    if (failedAttempts.size >= 3) {
      await logSecurityAnomaly(
        'multiple_failed_logins',
        'high',
        `${failedAttempts.size} intentos fallidos en 5 minutos`,
        undefined,
        email,
        ipAddress,
        'auto_detection',
        { failedAttempts: failedAttempts.size, timeWindow: '5 minutes' }
      );
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error detecting multiple failed logins:', error);
    return false;
  }
}

/**
 * Check for unusual time access
 */
export async function detectUnusualTimeAccess(
  userId: string,
  userEmail: string,
  ipAddress?: string
) {
  try {
    const now = new Date();
    const hour = now.getHours();

    // Define unusual hours (between 1 AM and 5 AM)
    if (hour >= 1 && hour <= 5) {
      await logSecurityAnomaly(
        'unusual_time',
        'low',
        `Acceso durante horario inusual: ${hour}:00`,
        userId,
        userEmail,
        ipAddress,
        'auto_detection',
        { hour, time: now.toISOString() }
      );
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error detecting unusual time access:', error);
    return false;
  }
}

/**
 * Check for rapid actions (potential automation)
 */
export async function detectRapidActions(userId: string, userEmail: string) {
  try {
    const oneMinuteAgo = new Date(Date.now() - 60 * 1000).toISOString();

    const recentActions = await db
      .collection('userActivity')
      .where('userId', '==', userId)
      .where('timestamp', '>=', oneMinuteAgo)
      .get();

    if (recentActions.size >= 10) {
      await logSecurityAnomaly(
        'rapid_actions',
        'medium',
        `${recentActions.size} acciones en 1 minuto (posible automatización)`,
        userId,
        userEmail,
        undefined,
        'auto_detection',
        { actionsCount: recentActions.size, timeWindow: '1 minute' }
      );
      return true;
    }

    return false;
  } catch (error) {
    console.error('Error detecting rapid actions:', error);
    return false;
  }
}

/**
 * Check for privilege escalation attempts
 */
export async function detectPrivilegeEscalation(
  userId: string,
  userEmail: string,
  action: string,
  ipAddress?: string
) {
  try {
    const privilegedActions = [
      'USER_DELETED',
      'ROLE_DELETED',
      'MFA_DISABLED_BY_ADMIN',
      'SYSTEM_CONFIG_CHANGED',
    ];

    if (privilegedActions.includes(action)) {
      // Get user's role
      const userDoc = await db.collection('users').doc(userId).get();
      const userRole = userDoc.data()?.systemRole;

      // If user is not admin but performing admin actions
      if (userRole !== 'admin') {
        await logSecurityAnomaly(
          'privilege_escalation',
          'critical',
          `Usuario sin privilegios intentó: ${action}`,
          userId,
          userEmail,
          ipAddress,
          'auto_detection',
          { action, userRole, requiredRole: 'admin' }
        );
        return true;
      }
    }

    return false;
  } catch (error) {
    console.error('Error detecting privilege escalation:', error);
    return false;
  }
}

/**
 * Run all anomaly detections
 */
export async function runAnomalyDetection(
  userId: string,
  userEmail: string,
  action?: string,
  ipAddress?: string,
  country?: string
) {
  try {
    const detections = await Promise.all([
      country ? detectUnusualLocation(userId, userEmail, ipAddress || '', country) : false,
      detectUnusualTimeAccess(userId, userEmail, ipAddress),
      detectRapidActions(userId, userEmail),
      action ? detectPrivilegeEscalation(userId, userEmail, action, ipAddress) : false,
    ]);

    return detections.some(d => d);
  } catch (error) {
    console.error('Error running anomaly detection:', error);
    return false;
  }
}
