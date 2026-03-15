'use server';

import { db } from '@/lib/firebase-admin';
import { withCache, invalidateCache } from '@/app/lib/cache';

/**
 * Acciones de servidor para el módulo de Seguridad
 * Todas las funciones usan caché para optimizar lecturas de Firestore
 */

/**
 * Helper function to convert timestamp to Date
 * Handles both Firestore Timestamps and ISO strings
 */
function toDate(timestamp: any): Date {
  if (!timestamp) return new Date();
  if (timestamp?.toDate) return timestamp.toDate();
  if (typeof timestamp === 'string') return new Date(timestamp);
  return new Date();
}

// ============================================================================
// ACTIVIDAD DE USUARIOS (User Activity)
// ============================================================================

export interface UserActivity {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  action: string;
  description: string;
  ipAddress: string;
  userAgent: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

/**
 * Obtiene la actividad reciente de usuarios
 * @param limit - Número máximo de registros (default: 50, máximo 100)
 */
export async function getUserActivity(limit: number = 50): Promise<UserActivity[]> {
  // Limitar el máximo a 100 para permitir más registros
  const safeLimit = Math.min(limit, 100);
  
  return withCache(`user-activity-${safeLimit}`, async () => {
    const snapshot = await db
      .collection('userActivity')
      .orderBy('timestamp', 'desc')
      .limit(safeLimit)
      .get();

    const result = snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: toDate(doc.data().timestamp),
    })) as UserActivity[];
    
    return result;
  }, 10); // Cache 10 segundos PARA DESARROLLO - cambiar a 300 en producción
}

/**
 * Obtiene actividad de un usuario específico
 */
export async function getUserActivityByUser(userId: string, limit: number = 50): Promise<UserActivity[]> {
  return withCache(`user-activity-user-${userId}-${limit}`, async () => {

    
    const snapshot = await db
      .collection('userActivity')
      .where('userId', '==', userId)
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: toDate(doc.data().timestamp),
    })) as UserActivity[];
  }, 180); // Cache 3 minutos
}

// ============================================================================
// CONTROL DE ACCESOS (Access Log)
// ============================================================================

export interface AccessLog {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  systemId: string;
  systemName: string;
  resourceId?: string;
  resourceName?: string;
  action: 'grant' | 'revoke' | 'modify' | 'access' | 'denied';
  status: 'success' | 'failed' | 'pending';
  reason?: string;
  grantedBy?: string;
  grantedByName?: string;
  timestamp: Date;
  expiresAt?: Date;
  metadata?: Record<string, any>;
}

/**
 * Obtiene el registro de control de accesos
 */
export async function getAccessLogs(limit: number = 50): Promise<AccessLog[]> {
  // Limitar el máximo a 50 para ahorrar cuota
  const safeLimit = Math.min(limit, 50);
  
  return withCache(`access-logs-${safeLimit}`, async () => {

    
    const snapshot = await db
      .collection('accessLogs')
      .orderBy('timestamp', 'desc')
      .limit(safeLimit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: toDate(doc.data().timestamp),
      expiresAt: toDate(doc.data().expiresAt),
    })) as AccessLog[];
  }, 300); // Cache 5 minutos para reducir lecturas
}

/**
 * Obtiene logs de acceso por sistema
 */
export async function getAccessLogsBySystem(systemId: string, limit: number = 50): Promise<AccessLog[]> {
  return withCache(`access-logs-system-${systemId}-${limit}`, async () => {

    
    const snapshot = await db
      .collection('accessLogs')
      .where('systemId', '==', systemId)
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: toDate(doc.data().timestamp),
      expiresAt: toDate(doc.data().expiresAt),
    })) as AccessLog[];
  }, 180);
}

// ============================================================================
// INTENTOS DE ACCESO (Login Attempts)
// ============================================================================

export interface LoginAttempt {
  id: string;
  email: string;
  userId?: string;
  status: 'success' | 'failed' | 'blocked';
  reason?: string;
  ipAddress: string;
  userAgent: string;
  location?: {
    country?: string;
    city?: string;
    coordinates?: { lat: number; lng: number };
  };
  timestamp: Date;
  mfaUsed?: boolean;
  deviceTrusted?: boolean;
}

/**
 * Obtiene intentos de inicio de sesión desde userActivity
 * Filtra registros con acciones LOGIN_SUCCESS, LOGIN_FAILED, ACCOUNT_LOCKED
 */
export async function getLoginAttempts(limit: number = 50, skipCache: boolean = false): Promise<LoginAttempt[]> {
  // Limitar el máximo a 500 para obtener suficientes registros antes de filtrar
  const safeLimit = Math.min(limit * 2, 500);
  
  const fetchData = async () => {
    // Obtener documentos ordenados por timestamp (sin filtro 'in' para evitar índice compuesto)
    const snapshot = await db
      .collection('userActivity')
      .orderBy('timestamp', 'desc')
      .limit(safeLimit)
      .get();

    // Filtrar en memoria por acciones de login y limitar al número solicitado
    const loginAttempts = snapshot.docs
      .filter((doc: any) => {
        const action = doc.data().action;
        return ['LOGIN_SUCCESS', 'LOGIN_FAILED', 'ACCOUNT_LOCKED'].includes(action);
      })
      .slice(0, limit)
      .map((doc: any) => {
        const data = doc.data();
        // Leer mfaUsed y deviceTrusted desde metadata
        const mfaUsed = data.metadata?.mfaUsed ?? false;
        const deviceTrusted = data.metadata?.deviceTrusted ?? false;
        
        return {
          id: doc.id,
          email: data.userEmail,
          userId: data.userId,
          status: data.action === 'LOGIN_SUCCESS' ? 'success' : (data.action === 'ACCOUNT_LOCKED' ? 'blocked' : 'failed'),
          reason: data.description,
          ipAddress: data.ipAddress || 'N/A',
          userAgent: data.userAgent || 'N/A',
          location: undefined,
          timestamp: toDate(data.timestamp),
          mfaUsed,
          deviceTrusted,
        };
      });

    return loginAttempts as LoginAttempt[];
  };
  
  // Si skipCache es true, omitir cache y ejecutar directamente
  if (skipCache) {
    console.log('[getLoginAttempts] Skipping cache');
    return fetchData();
  }
  
  return withCache(`login-attempts-${limit}`, fetchData, 10); // Cache 10 segundos para datos frescos
}

/**
 * Obtiene intentos fallidos recientes desde userActivity
 */
export async function getFailedLoginAttempts(limit: number = 50): Promise<LoginAttempt[]> {
  return withCache(`login-attempts-failed-${limit}`, async () => {
    // Obtener documentos ordenados sin filtro 'in' para evitar índice compuesto
    const snapshot = await db
      .collection('userActivity')
      .orderBy('timestamp', 'desc')
      .limit(limit * 2)
      .get();

    // Filtrar en memoria por acciones fallidas
    const failedAttempts = snapshot.docs
      .filter((doc: any) => {
        const action = doc.data().action;
        return ['LOGIN_FAILED', 'ACCOUNT_LOCKED'].includes(action);
      })
      .slice(0, limit)
      .map((doc: any) => {
        const data = doc.data();
        return {
          id: doc.id,
          email: data.userEmail,
          userId: data.userId,
          status: data.action === 'ACCOUNT_LOCKED' ? 'blocked' : 'failed',
          reason: data.description,
          ipAddress: data.ipAddress || 'N/A',
          userAgent: data.userAgent || 'N/A',
          location: undefined,
          timestamp: toDate(data.timestamp),
          mfaUsed: false,
          deviceTrusted: false,
        };
      });

    return failedAttempts as LoginAttempt[];
  }, 10);
}

// ============================================================================
// CAMBIOS DE CONTRASEÑA (Password Resets)
// ============================================================================

export interface PasswordReset {
  id: string;
  userId: string;
  userEmail: string;
  userName?: string;
  type: 'reset' | 'change' | 'force-reset';
  initiatedBy?: string; // 'user' | 'admin' | 'system'
  initiatedByName?: string;
  ipAddress: string;
  userAgent: string;
  status: 'initiated' | 'completed' | 'failed' | 'expired';
  timestamp: Date;
  completedAt?: Date;
  systemsAffected?: string[];
}

/**
 * Obtiene el historial de cambios de contraseña
 */
export async function getPasswordResets(limit: number = 100, skipCache: boolean = false): Promise<PasswordReset[]> {
  const cacheKey = `password-resets-${limit}`;
  
  // If skipCache is true, bypass the cache and fetch fresh data
  if (skipCache) {
    const snapshot = await db
      .collection('passwordResets')
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: toDate(doc.data().timestamp || doc.data().requestedAt),
      completedAt: toDate(doc.data().completedAt),
    })) as PasswordReset[];
  }
  
  return withCache(cacheKey, async () => {
    const snapshot = await db
      .collection('passwordResets')
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: toDate(doc.data().timestamp || doc.data().requestedAt),
      completedAt: toDate(doc.data().completedAt),
    })) as PasswordReset[];
  }, 300); // Cache 5 minutos
}

// ============================================================================
// DISPOSITIVOS Y NAVEGADORES (Devices & Browsers)
// ============================================================================

export interface UserDevice {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  deviceId: string;
  deviceName: string;
  deviceType: 'desktop' | 'mobile' | 'tablet' | 'unknown';
  browser: string;
  browserVersion?: string;
  os: string;
  osVersion?: string;
  isTrusted: boolean;
  firstSeen: Date;
  lastSeen: Date;
  lastIpAddress: string;
  loginCount: number;
  location?: {
    country?: string;
    city?: string;
  };
}

/**
 * Obtiene dispositivos registrados
 */
export async function getUserDevices(limit: number = 100): Promise<UserDevice[]> {
  return withCache(`user-devices-${limit}`, async () => {

    
    const snapshot = await db
      .collection('userDevices')
      .orderBy('lastSeen', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      firstSeen: toDate(doc.data().firstSeen),
      lastSeen: toDate(doc.data().lastSeen),
    })) as UserDevice[];
  }, 300); // Cache 5 minutos
}

/**
 * Obtiene dispositivos de un usuario específico
 */
export async function getDevicesByUser(userId: string): Promise<UserDevice[]> {
  return withCache(`user-devices-user-${userId}`, async () => {

    
    const snapshot = await db
      .collection('userDevices')
      .where('userId', '==', userId)
      .orderBy('lastSeen', 'desc')
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      firstSeen: toDate(doc.data().firstSeen),
      lastSeen: toDate(doc.data().lastSeen),
    })) as UserDevice[];
  }, 300);
}

// ============================================================================
// DETECCIÓN DE ANOMALÍAS (Anomaly Detection)
// ============================================================================

export interface SecurityAnomaly {
  id: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  type: 'unusual-location' | 'unusual-time' | 'multiple-failed-logins' | 'suspicious-activity' | 'privilege-escalation' | 'brute-force' | 'data-exfiltration';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  detectedAt: Date;
  status: 'open' | 'investigating' | 'resolved' | 'false-positive';
  ipAddress?: string;
  location?: {
    country?: string;
    city?: string;
  };
  metadata?: Record<string, any>;
  resolvedAt?: Date;
  resolvedBy?: string;
  notes?: string;
}

/**
 * Obtiene anomalías de seguridad detectadas
 */
export async function getSecurityAnomalies(limit: number = 100): Promise<SecurityAnomaly[]> {
  return withCache(`security-anomalies-${limit}`, async () => {

    
    const snapshot = await db
      .collection('securityAnomalies')
      .orderBy('detectedAt', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      detectedAt: toDate(doc.data().detectedAt),
      resolvedAt: toDate(doc.data().resolvedAt),
    })) as SecurityAnomaly[];
  }, 180); // Cache 3 minutos
}

/**
 * Obtiene anomalías abiertas (sin resolver)
 */
export async function getOpenAnomalies(): Promise<SecurityAnomaly[]> {
  return withCache('security-anomalies-open', async () => {

    
    const snapshot = await db
      .collection('securityAnomalies')
      .where('status', '==', 'open')
      .orderBy('detectedAt', 'desc')
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      detectedAt: toDate(doc.data().detectedAt),
      resolvedAt: toDate(doc.data().resolvedAt),
    })) as SecurityAnomaly[];
  }, 120); // Cache 2 minutos (importante tener datos frescos)
}

// ============================================================================
// ALERTAS DE SEGURIDAD (Security Alerts)
// ============================================================================

export interface SecurityAlert {
  id: string;
  title: string;
  description: string;
  type: 'warning' | 'error' | 'info' | 'critical';
  severity: 'low' | 'medium' | 'high' | 'critical';
  source: string; // 'system' | 'firewall' | 'ids' | 'manual'
  category: 'authentication' | 'authorization' | 'data-access' | 'configuration' | 'network' | 'other';
  createdAt: Date;
  status: 'active' | 'acknowledged' | 'resolved' | 'dismissed';
  affectedUsers?: string[];
  affectedSystems?: string[];
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  resolvedBy?: string;
  resolvedAt?: Date;
  metadata?: Record<string, any>;
}

/**
 * Obtiene alertas de seguridad
 */
export async function getSecurityAlerts(limit: number = 100): Promise<SecurityAlert[]> {
  return withCache(`security-alerts-${limit}`, async () => {

    
    const snapshot = await db
      .collection('securityAlerts')
      .orderBy('createdAt', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: toDate(doc.data().createdAt || doc.data().timestamp),
      acknowledgedAt: toDate(doc.data().acknowledgedAt),
      resolvedAt: toDate(doc.data().resolvedAt),
    })) as SecurityAlert[];
  }, 120); // Cache 2 minutos
}

/**
 * Obtiene alertas activas
 */
export async function getActiveAlerts(): Promise<SecurityAlert[]> {
  return withCache('security-alerts-active', async () => {

    
    const snapshot = await db
      .collection('securityAlerts')
      .where('status', '==', 'active')
      .orderBy('createdAt', 'desc')
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: toDate(doc.data().createdAt),
      acknowledgedAt: toDate(doc.data().acknowledgedAt),
      resolvedAt: toDate(doc.data().resolvedAt),
    })) as SecurityAlert[];
  }, 60); // Cache 1 minuto (crítico tener datos frescos)
}

// ============================================================================
// REGISTRO DE IP (IP Log)
// ============================================================================

export interface IPLog {
  id: string;
  ipAddress: string;
  userId?: string;
  userName?: string;
  userEmail?: string;
  action: string;
  endpoint?: string;
  method?: string;
  statusCode?: number;
  userAgent: string;
  location?: {
    country?: string;
    city?: string;
    coordinates?: { lat: number; lng: number };
  };
  isBlacklisted: boolean;
  isSuspicious: boolean;
  timestamp: Date;
  requestCount?: number;
}

/**
 * Obtiene el registro de IPs
 */
export async function getIPLogs(limit: number = 100): Promise<IPLog[]> {
  return withCache(`ip-logs-${limit}`, async () => {

    
    const snapshot = await db
      .collection('ipLogs')
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: toDate(doc.data().timestamp),
    })) as IPLog[];
  }, 180); // Cache 3 minutos
}

/**
 * Obtiene IPs sospechosas
 */
export async function getSuspiciousIPs(): Promise<IPLog[]> {
  return withCache('ip-logs-suspicious', async () => {

    
    const snapshot = await db
      .collection('ipLogs')
      .where('isSuspicious', '==', true)
      .orderBy('timestamp', 'desc')
      .limit(50)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: toDate(doc.data().timestamp),
    })) as IPLog[];
  }, 120);
}

// ============================================================================
// VERIFICACIÓN DE INTEGRIDAD (Integrity Verification)
// ============================================================================

export interface IntegrityCheck {
  id: string;
  targetType: 'user' | 'role' | 'system' | 'access' | 'configuration';
  targetId: string;
  targetName: string;
  checkType: 'hash' | 'signature' | 'consistency' | 'permissions';
  status: 'valid' | 'invalid' | 'warning' | 'error';
  expectedValue?: string;
  actualValue?: string;
  differences?: string[];
  checkedAt: Date;
  checkedBy: string; // 'system' | userId
  lastModifiedAt?: Date;
  lastModifiedBy?: string;
  metadata?: Record<string, any>;
}

/**
 * Obtiene verificaciones de integridad
 */
export async function getIntegrityChecks(limit: number = 100): Promise<IntegrityCheck[]> {
  return withCache(`integrity-checks-${limit}`, async () => {

    
    const snapshot = await db
      .collection('integrityChecks')
      .orderBy('checkedAt', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      checkedAt: toDate(doc.data().checkedAt),
      lastModifiedAt: toDate(doc.data().lastModifiedAt),
    })) as IntegrityCheck[];
  }, 300); // Cache 5 minutos
}

/**
 * Obtiene verificaciones con problemas
 */
export async function getFailedIntegrityChecks(): Promise<IntegrityCheck[]> {
  return withCache('integrity-checks-failed', async () => {

    
    const snapshot = await db
      .collection('integrityChecks')
      .where('status', 'in', ['invalid', 'error'])
      .orderBy('checkedAt', 'desc')
      .limit(50)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      checkedAt: toDate(doc.data().checkedAt),
      lastModifiedAt: toDate(doc.data().lastModifiedAt),
    })) as IntegrityCheck[];
  }, 120);
}

// ============================================================================
// REGISTRO DE SEGURIDAD GENERAL (Security Log)
// ============================================================================

export interface SecurityLogEntry {
  id: string;
  level: 'debug' | 'info' | 'warning' | 'error' | 'critical';
  category: 'authentication' | 'authorization' | 'audit' | 'system' | 'network' | 'data' | 'other';
  message: string;
  details?: string;
  userId?: string;
  userName?: string;
  ipAddress?: string;
  userAgent?: string;
  source: string;
  timestamp: Date;
  metadata?: Record<string, any>;
}

/**
 * Obtiene el registro general de seguridad
 */
export async function getSecurityLogs(limit: number = 100): Promise<SecurityLogEntry[]> {
  return withCache(`security-logs-${limit}`, async () => {

    
    const snapshot = await db
      .collection('securityLogs')
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: toDate(doc.data().timestamp),
    })) as SecurityLogEntry[];
  }, 180); // Cache 3 minutos
}

/**
 * Obtiene logs por nivel de severidad
 */
export async function getSecurityLogsByLevel(level: string, limit: number = 50): Promise<SecurityLogEntry[]> {
  return withCache(`security-logs-level-${level}-${limit}`, async () => {

    
    const snapshot = await db
      .collection('securityLogs')
      .where('level', '==', level)
      .orderBy('timestamp', 'desc')
      .limit(limit)
      .get();

    return snapshot.docs.map((doc: any) => ({
      id: doc.id,
      ...doc.data(),
      timestamp: toDate(doc.data().timestamp),
    })) as SecurityLogEntry[];
  }, 180);
}

// ============================================================================
// MÉTRICAS Y RESUMEN (Overview Metrics)
// ============================================================================

export interface SecurityOverview {
  totalUsers: number;
  activeUsers24h: number;
  totalLoginAttempts24h: number;
  failedLoginAttempts24h: number;
  blockedAttempts24h: number;
  openAnomalies: number;
  criticalAnomalies: number;
  activeAlerts: number;
  criticalAlerts: number;
  suspiciousIPs: number;
  trustedDevices: number;
  untrustedDevices: number;
  passwordResetsToday: number;
  integrityIssues: number;
  recentActivity: UserActivity[];
  recentAnomalies: SecurityAnomaly[];
  recentAlerts: SecurityAlert[];
}

/**
 * Obtiene resumen completo de seguridad
 */
export async function getSecurityOverview(): Promise<SecurityOverview> {
  return withCache('security-overview', async () => {

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);

    // Obtener todas las métricas en paralelo
    const [
      usersSnapshot,
      activeUsersSnapshot,
      loginAttemptsSnapshot,
      failedAttemptsSnapshot,
      blockedAttemptsSnapshot,
      openAnomaliesSnapshot,
      criticalAnomaliesSnapshot,
      activeAlertsSnapshot,
      criticalAlertsSnapshot,
      suspiciousIPsSnapshot,
      trustedDevicesSnapshot,
      untrustedDevicesSnapshot,
      passwordResetsSnapshot,
      integrityIssuesSnapshot,
      recentActivitySnapshot,
      recentAnomaliesSnapshot,
      recentAlertsSnapshot,
    ] = await Promise.all([
      db.collection('users').count().get(),
      db.collection('userActivity').where('timestamp', '>=', yesterday).count().get(),
      db.collection('loginAttempts').where('timestamp', '>=', yesterday).count().get(),
      // TODO: Crear índices en Firebase Console para estas consultas compuestas:
      // 1. loginAttempts: [status ASC, timestamp ASC]
      // 2. securityAnomalies: [status ASC, severity ASC]
      // 3. securityAlerts: [status ASC, severity ASC]
      Promise.resolve({ data: () => ({ count: 0 }) }), // failedLogins (temporal)
      Promise.resolve({ data: () => ({ count: 0 }) }), // blockedLogins (temporal)
      db.collection('securityAnomalies').where('status', '==', 'open').count().get(),
      Promise.resolve({ data: () => ({ count: 0 }) }), // criticalAnomalies (temporal)
      db.collection('securityAlerts').where('status', '==', 'active').count().get(),
      Promise.resolve({ data: () => ({ count: 0 }) }), // criticalAlerts (temporal)
      db.collection('ipLogs').where('isSuspicious', '==', true).count().get(),
      db.collection('userDevices').where('isTrusted', '==', true).count().get(),
      db.collection('userDevices').where('isTrusted', '==', false).count().get(),
      db.collection('passwordResets').where('timestamp', '>=', today).count().get(),
      db.collection('integrityChecks').where('status', 'in', ['invalid', 'error']).count().get(),
      db.collection('userActivity').orderBy('timestamp', 'desc').limit(10).get(),
      db.collection('securityAnomalies').orderBy('detectedAt', 'desc').limit(5).get(),
      db.collection('securityAlerts').orderBy('createdAt', 'desc').limit(5).get(),
    ]);

    return {
      totalUsers: usersSnapshot.data().count,
      activeUsers24h: activeUsersSnapshot.data().count,
      totalLoginAttempts24h: loginAttemptsSnapshot.data().count,
      failedLoginAttempts24h: failedAttemptsSnapshot.data().count,
      blockedAttempts24h: blockedAttemptsSnapshot.data().count,
      openAnomalies: openAnomaliesSnapshot.data().count,
      criticalAnomalies: criticalAnomaliesSnapshot.data().count,
      activeAlerts: activeAlertsSnapshot.data().count,
      criticalAlerts: criticalAlertsSnapshot.data().count,
      suspiciousIPs: suspiciousIPsSnapshot.data().count,
      trustedDevices: trustedDevicesSnapshot.data().count,
      untrustedDevices: untrustedDevicesSnapshot.data().count,
      passwordResetsToday: passwordResetsSnapshot.data().count,
      integrityIssues: integrityIssuesSnapshot.data().count,
      recentActivity: recentActivitySnapshot.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
        timestamp: toDate(doc.data().timestamp),
      })) as UserActivity[],
      recentAnomalies: recentAnomaliesSnapshot.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
        detectedAt: toDate(doc.data().detectedAt),
        resolvedAt: toDate(doc.data().resolvedAt),
      })) as SecurityAnomaly[],
      recentAlerts: recentAlertsSnapshot.docs.map((doc: any) => ({
        id: doc.id,
        ...doc.data(),
        createdAt: toDate(doc.data().createdAt),
        acknowledgedAt: toDate(doc.data().acknowledgedAt),
        resolvedAt: toDate(doc.data().resolvedAt),
      })) as SecurityAlert[],
    };
  }, 120); // Cache 2 minutos (dashboard importante)
}

// ============================================================================
// INVALIDACIÓN DE CACHE
// ============================================================================

/**
 * Invalida el cache de seguridad cuando hay cambios
 */
export async function invalidateSecurityCache(category?: string) {
  if (category) {
    invalidateCache(category);
  } else {
    // Invalidar todo el cache de seguridad
    invalidateCache('user-activity');
    invalidateCache('access-logs');
    invalidateCache('login-attempts');
    invalidateCache('password-resets');
    invalidateCache('user-devices');
    invalidateCache('security-anomalies');
    invalidateCache('security-alerts');
    invalidateCache('ip-logs');
    invalidateCache('integrity-checks');
    invalidateCache('security-logs');
    invalidateCache('security-overview');
  }
}




