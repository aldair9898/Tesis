/**
 * Script para probar los nuevos módulos de seguridad:
 * - Dispositivos
 * - Anomalías
 * - Verificación de Integridad
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

const db = getFirestore();

async function testDeviceTracking() {
  console.log('\n📱 TEST: Device Tracking');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const testDevices = [
    {
      userId: 'test-user-1',
      userEmail: 'test1@example.com',
      deviceId: 'device-chrome-windows',
      deviceName: 'Chrome on Windows',
      deviceType: 'desktop',
      browser: 'Chrome',
      os: 'Windows',
      ipAddress: '192.168.1.100',
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/120.0',
      isTrusted: false,
      firstSeen: new Date().toISOString(),
      lastSeen: new Date().toISOString(),
    },
    {
      userId: 'test-user-1',
      userEmail: 'test1@example.com',
      deviceId: 'device-safari-iphone',
      deviceName: 'Safari on iPhone',
      deviceType: 'mobile',
      browser: 'Safari',
      os: 'iOS',
      ipAddress: '192.168.1.105',
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0) Safari/604.1',
      isTrusted: false,
      firstSeen: new Date().toISOString(),
      lastSeen: new Date().toISOString(),
    },
  ];

  for (const device of testDevices) {
    await db.collection('userDevices').add(device);
  }

  console.log(`✅ ${testDevices.length} dispositivos de prueba creados`);
}

async function testAnomalyDetection() {
  console.log('\n🚨 TEST: Anomaly Detection');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const testAnomalies = [
    {
      type: 'unusual_location',
      severity: 'medium',
      description: 'Login from new country: Russia',
      userId: 'test-user-1',
      userEmail: 'test1@example.com',
      ipAddress: '185.220.101.1',
      detectedAt: new Date().toISOString(),
      status: 'open',
      detectedBy: 'auto_detection',
      metadata: {
        previousCountries: ['Peru', 'USA'],
        newCountry: 'Russia',
      },
    },
    {
      type: 'multiple_failed_logins',
      severity: 'high',
      description: '5 intentos fallidos en 5 minutos',
      userEmail: 'test1@example.com',
      ipAddress: '192.168.1.100',
      detectedAt: new Date().toISOString(),
      status: 'open',
      detectedBy: 'auto_detection',
      metadata: {
        failedAttempts: 5,
        timeWindow: '5 minutes',
      },
    },
    {
      type: 'unusual_time',
      severity: 'low',
      description: 'Acceso durante horario inusual: 3:00 AM',
      userId: 'test-user-1',
      userEmail: 'test1@example.com',
      ipAddress: '192.168.1.100',
      detectedAt: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
      status: 'investigating',
      detectedBy: 'auto_detection',
      metadata: {
        hour: 3,
      },
    },
    {
      type: 'rapid_actions',
      severity: 'medium',
      description: '15 acciones en 1 minuto (posible automatización)',
      userId: 'test-user-1',
      userEmail: 'test1@example.com',
      detectedAt: new Date().toISOString(),
      status: 'resolved',
      detectedBy: 'auto_detection',
      resolvedAt: new Date().toISOString(),
      metadata: {
        actionsCount: 15,
        timeWindow: '1 minute',
      },
    },
    {
      type: 'privilege_escalation',
      severity: 'critical',
      description: 'Usuario sin privilegios intentó: USER_DELETED',
      userId: 'test-user-2',
      userEmail: 'lowpriv@example.com',
      ipAddress: '192.168.1.50',
      detectedAt: new Date().toISOString(),
      status: 'open',
      detectedBy: 'auto_detection',
      metadata: {
        action: 'USER_DELETED',
        userRole: 'user',
        requiredRole: 'admin',
      },
    },
  ];

  for (const anomaly of testAnomalies) {
    await db.collection('securityAnomalies').add(anomaly);
  }

  console.log(`✅ ${testAnomalies.length} anomalías de prueba creadas`);
}

async function testIPTracking() {
  console.log('\n🌐 TEST: IP Tracking');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const testIPLogs = [
    {
      ipAddress: '192.168.1.100',
      userName: 'Test User 1',
      userEmail: 'test1@example.com',
      action: 'login',
      timestamp: new Date().toISOString(),
      location: { country: 'Peru', city: 'Lima' },
      isSuspicious: false,
      requestCount: 1,
    },
    {
      ipAddress: '185.220.101.1',
      userName: 'Test User 1',
      userEmail: 'test1@example.com',
      action: 'login_attempt',
      timestamp: new Date().toISOString(),
      location: { country: 'Russia', city: 'Unknown' },
      isSuspicious: true,
      requestCount: 3,
    },
    {
      ipAddress: '203.0.113.45',
      action: 'brute_force_attempt',
      timestamp: new Date().toISOString(),
      location: { country: 'Unknown', city: 'Unknown' },
      isSuspicious: true,
      requestCount: 50,
    },
  ];

  for (const ipLog of testIPLogs) {
    await db.collection('ipLogs').add(ipLog);
  }

  console.log(`✅ ${testIPLogs.length} registros de IP creados`);
}

async function testIntegrityChecks() {
  console.log('\n✅ TEST: Integrity Checks');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const testChecks = [
    {
      checkType: 'user_role_validation',
      targetType: 'User',
      targetId: 'test-user-orphan',
      targetName: 'Orphan User',
      status: 'failed',
      details: 'Rol inválido: role-123 no existe',
      checkedAt: new Date().toISOString(),
      checkedBy: 'system',
      expectedValue: 'valid role ID',
      actualValue: 'role-123',
    },
    {
      checkType: 'role_access_validation',
      targetType: 'Role',
      targetId: 'role-test-1',
      targetName: 'Test Role',
      status: 'failed',
      details: '3 acceso(s) inválido(s)',
      checkedAt: new Date().toISOString(),
      checkedBy: 'system',
      expectedValue: 'all valid access IDs',
      actualValue: ['access-1', 'access-2', 'access-3'],
    },
    {
      checkType: 'locked_account_validation',
      targetType: 'User',
      targetId: 'test-user-locked',
      targetName: 'Locked User',
      status: 'warning',
      details: 'Cuenta bloqueada con solo 2 intentos fallidos',
      checkedAt: new Date().toISOString(),
      checkedBy: 'system',
      expectedValue: '5 or more failed attempts',
      actualValue: 2,
    },
    {
      checkType: 'system_access_validation',
      targetType: 'SystemAccess',
      targetId: 'user1/category-invalid',
      targetName: 'User 1 - Invalid Category',
      status: 'failed',
      details: 'Acceso a categoría que no existe',
      checkedAt: new Date().toISOString(),
      checkedBy: 'system',
      expectedValue: 'valid category ID',
      actualValue: 'category-invalid',
    },
  ];

  for (const check of testChecks) {
    await db.collection('integrityChecks').add(check);
  }

  console.log(`✅ ${testChecks.length} verificaciones de integridad creadas`);
}

async function verifyResults() {
  console.log('\n📊 VERIFICACIÓN DE RESULTADOS');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const collections = [
    { name: 'userDevices', label: 'Dispositivos' },
    { name: 'securityAnomalies', label: 'Anomalías' },
    { name: 'ipLogs', label: 'IPs' },
    { name: 'integrityChecks', label: 'Verificaciones de Integridad' },
  ];

  for (const col of collections) {
    const snapshot = await db.collection(col.name).get();
    console.log(`   ${col.label.padEnd(30)}: ${snapshot.size} documentos`);
  }

  console.log('\n🔍 Datos de muestra:');

  // Anomalies
  console.log('\n   Anomalías por severidad:');
  const anomalies = await db.collection('securityAnomalies').get();
  const bySeverity: Record<string, number> = {};
  anomalies.docs.forEach(doc => {
    const severity = doc.data().severity;
    bySeverity[severity] = (bySeverity[severity] || 0) + 1;
  });
  Object.entries(bySeverity).forEach(([severity, count]) => {
    console.log(`     - ${severity}: ${count}`);
  });

  // Devices
  console.log('\n   Dispositivos por tipo:');
  const devices = await db.collection('userDevices').get();
  const byType: Record<string, number> = {};
  devices.docs.forEach(doc => {
    const type = doc.data().deviceType;
    byType[type] = (byType[type] || 0) + 1;
  });
  Object.entries(byType).forEach(([type, count]) => {
    console.log(`     - ${type}: ${count}`);
  });

  // Integrity checks
  console.log('\n   Verificaciones por estado:');
  const checks = await db.collection('integrityChecks').get();
  const byStatus: Record<string, number> = {};
  checks.docs.forEach(doc => {
    const status = doc.data().status;
    byStatus[status] = (byStatus[status] || 0) + 1;
  });
  Object.entries(byStatus).forEach(([status, count]) => {
    console.log(`     - ${status}: ${count}`);
  });
}

async function runTests() {
  console.log('🚀 INICIANDO PRUEBAS DE MÓDULOS DE SEGURIDAD AVANZADOS');
  console.log('═══════════════════════════════════════════════════════════════\n');

  try {
    await testDeviceTracking();
    await testAnomalyDetection();
    await testIPTracking();
    await testIntegrityChecks();
    await verifyResults();

    console.log('\n\n✅ TODAS LAS PRUEBAS COMPLETADAS EXITOSAMENTE');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('\n💡 Ahora verifica estos módulos en la UI:');
    console.log('   → http://localhost:3000/security/devices');
    console.log('   → http://localhost:3000/security/anomalies');
    console.log('   → http://localhost:3000/security/ip-log');
    console.log('   → http://localhost:3000/security/integrity\n');

  } catch (error) {
    console.error('\n❌ ERROR EN LAS PRUEBAS:', error);
    throw error;
  }
}

runTests()
  .then(() => {
    console.log('🎉 Script finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });
