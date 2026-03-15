/**
 * Script para inicializar Firestore con datos de ejemplo
 * para el módulo de seguridad
 * 
 * Ejecutar con: node scripts/init-firestore-security.js
 */

const admin = require('firebase-admin');
const path = require('path');

// Inicializar Firebase Admin
const serviceAccount = require(path.join(__dirname, '../service-account-key.json'));

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
  projectId: 'access-matrix-v2'
});

const db = admin.firestore();

// Datos de ejemplo
const sampleUsers = [
  { id: 'user1', name: 'Juan Pérez', email: 'juan.perez@empresa.com' },
  { id: 'user2', name: 'María González', email: 'maria.gonzalez@empresa.com' },
  { id: 'user3', name: 'Carlos Rodríguez', email: 'carlos.rodriguez@empresa.com' },
  { id: 'admin1', name: 'Admin Sistema', email: 'admin@empresa.com' },
];

const sampleIPs = ['192.168.1.100', '10.0.0.50', '172.16.0.25', '203.0.113.42'];
const sampleLocations = [
  { country: 'Perú', city: 'Lima' },
  { country: 'Perú', city: 'Arequipa' },
  { country: 'Chile', city: 'Santiago' },
  { country: 'Colombia', city: 'Bogotá' },
];

async function initializeSecurityData() {
  console.log('🚀 Inicializando datos de seguridad en Firestore...\n');

  try {
    // 1. User Activity
    console.log('📝 Creando registros de actividad de usuarios...');
    const activityBatch = db.batch();
    const actions = ['Inicio de sesión', 'Cerrar sesión', 'Crear usuario', 'Modificar rol', 'Ver reporte', 'Exportar datos'];
    
    for (let i = 0; i < 50; i++) {
      const user = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
      const action = actions[Math.floor(Math.random() * actions.length)];
      const ref = db.collection('userActivity').doc();
      activityBatch.set(ref, {
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        action: action,
        description: `${user.name} realizó: ${action}`,
        ipAddress: sampleIPs[Math.floor(Math.random() * sampleIPs.length)],
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        timestamp: admin.firestore.Timestamp.fromDate(new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)),
        metadata: {}
      });
    }
    await activityBatch.commit();
    console.log('✅ 50 registros de actividad creados\n');

    // 2. Access Logs
    console.log('🔐 Creando registros de control de accesos...');
    const accessBatch = db.batch();
    const systems = [
      { id: 'sys1', name: 'Sistema de Gestión' },
      { id: 'sys2', name: 'Sistema de Reportes' },
      { id: 'sys3', name: 'Sistema de Auditoría' },
    ];
    const accessActions = ['grant', 'revoke', 'modify', 'access', 'denied'];
    const statuses = ['success', 'failed', 'pending'];
    
    for (let i = 0; i < 30; i++) {
      const user = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
      const system = systems[Math.floor(Math.random() * systems.length)];
      const ref = db.collection('accessLogs').doc();
      accessBatch.set(ref, {
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        systemId: system.id,
        systemName: system.name,
        action: accessActions[Math.floor(Math.random() * accessActions.length)],
        status: statuses[Math.floor(Math.random() * statuses.length)],
        grantedBy: 'admin1',
        grantedByName: 'Admin Sistema',
        timestamp: admin.firestore.Timestamp.fromDate(new Date(Date.now() - Math.random() * 14 * 24 * 60 * 60 * 1000)),
      });
    }
    await accessBatch.commit();
    console.log('✅ 30 registros de control de accesos creados\n');

    // 3. Login Attempts
    console.log('🔑 Creando intentos de inicio de sesión...');
    const loginBatch = db.batch();
    const loginStatuses = ['success', 'failed', 'blocked'];
    
    for (let i = 0; i < 100; i++) {
      const user = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
      const status = loginStatuses[Math.floor(Math.random() * loginStatuses.length)];
      const location = sampleLocations[Math.floor(Math.random() * sampleLocations.length)];
      const ref = db.collection('loginAttempts').doc();
      loginBatch.set(ref, {
        email: user.email,
        userId: status === 'success' ? user.id : null,
        status: status,
        reason: status !== 'success' ? 'Credenciales incorrectas' : null,
        ipAddress: sampleIPs[Math.floor(Math.random() * sampleIPs.length)],
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        location: location,
        timestamp: admin.firestore.Timestamp.fromDate(new Date(Date.now() - Math.random() * 3 * 24 * 60 * 60 * 1000)),
        mfaUsed: Math.random() > 0.5,
        deviceTrusted: Math.random() > 0.3,
      });
    }
    await loginBatch.commit();
    console.log('✅ 100 intentos de login creados\n');

    // 4. Password Resets
    console.log('🔒 Creando cambios de contraseña...');
    const resetBatch = db.batch();
    const resetTypes = ['reset', 'change', 'force-reset'];
    const resetStatuses = ['initiated', 'completed', 'failed', 'expired'];
    
    for (let i = 0; i < 20; i++) {
      const user = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
      const ref = db.collection('passwordResets').doc();
      resetBatch.set(ref, {
        userId: user.id,
        userEmail: user.email,
        userName: user.name,
        type: resetTypes[Math.floor(Math.random() * resetTypes.length)],
        initiatedBy: 'user',
        ipAddress: sampleIPs[Math.floor(Math.random() * sampleIPs.length)],
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        status: resetStatuses[Math.floor(Math.random() * resetStatuses.length)],
        timestamp: admin.firestore.Timestamp.fromDate(new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000)),
      });
    }
    await resetBatch.commit();
    console.log('✅ 20 cambios de contraseña creados\n');

    // 5. User Devices
    console.log('📱 Creando dispositivos de usuarios...');
    const deviceBatch = db.batch();
    const deviceTypes = ['desktop', 'mobile', 'tablet'];
    const browsers = ['Chrome', 'Firefox', 'Safari', 'Edge'];
    const os = ['Windows 10', 'macOS', 'iOS', 'Android'];
    
    for (let i = 0; i < 25; i++) {
      const user = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
      const location = sampleLocations[Math.floor(Math.random() * sampleLocations.length)];
      const ref = db.collection('userDevices').doc();
      deviceBatch.set(ref, {
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        deviceId: `device-${i}`,
        deviceName: `${user.name} - Device ${i}`,
        deviceType: deviceTypes[Math.floor(Math.random() * deviceTypes.length)],
        browser: browsers[Math.floor(Math.random() * browsers.length)],
        browserVersion: '120.0',
        os: os[Math.floor(Math.random() * os.length)],
        osVersion: '10.0',
        isTrusted: Math.random() > 0.3,
        firstSeen: admin.firestore.Timestamp.fromDate(new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000)),
        lastSeen: admin.firestore.Timestamp.fromDate(new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)),
        lastIpAddress: sampleIPs[Math.floor(Math.random() * sampleIPs.length)],
        loginCount: Math.floor(Math.random() * 50) + 1,
        location: location,
      });
    }
    await deviceBatch.commit();
    console.log('✅ 25 dispositivos creados\n');

    // 6. Security Anomalies
    console.log('⚠️  Creando anomalías de seguridad...');
    const anomalyBatch = db.batch();
    const anomalyTypes = ['unusual-location', 'unusual-time', 'multiple-failed-logins', 'suspicious-activity', 'privilege-escalation'];
    const severities = ['low', 'medium', 'high', 'critical'];
    const anomalyStatuses = ['open', 'investigating', 'resolved', 'false-positive'];
    
    for (let i = 0; i < 15; i++) {
      const user = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
      const type = anomalyTypes[Math.floor(Math.random() * anomalyTypes.length)];
      const ref = db.collection('securityAnomalies').doc();
      anomalyBatch.set(ref, {
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        type: type,
        severity: severities[Math.floor(Math.random() * severities.length)],
        description: `Anomalía detectada: ${type} para usuario ${user.name}`,
        detectedAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)),
        status: anomalyStatuses[Math.floor(Math.random() * anomalyStatuses.length)],
        ipAddress: sampleIPs[Math.floor(Math.random() * sampleIPs.length)],
      });
    }
    await anomalyBatch.commit();
    console.log('✅ 15 anomalías de seguridad creadas\n');

    // 7. Security Alerts
    console.log('🚨 Creando alertas de seguridad...');
    const alertBatch = db.batch();
    const alertTypes = ['warning', 'error', 'info', 'critical'];
    const categories = ['authentication', 'authorization', 'data-access', 'configuration', 'network'];
    const alertStatuses = ['active', 'acknowledged', 'resolved', 'dismissed'];
    
    for (let i = 0; i < 10; i++) {
      const ref = db.collection('securityAlerts').doc();
      alertBatch.set(ref, {
        title: `Alerta de Seguridad ${i + 1}`,
        description: `Descripción detallada de la alerta de seguridad número ${i + 1}`,
        type: alertTypes[Math.floor(Math.random() * alertTypes.length)],
        severity: severities[Math.floor(Math.random() * severities.length)],
        source: 'system',
        category: categories[Math.floor(Math.random() * categories.length)],
        createdAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)),
        status: alertStatuses[Math.floor(Math.random() * alertStatuses.length)],
      });
    }
    await alertBatch.commit();
    console.log('✅ 10 alertas de seguridad creadas\n');

    // 8. IP Logs
    console.log('🌐 Creando registros de IP...');
    const ipBatch = db.batch();
    const ipActions = ['page_view', 'api_call', 'login', 'logout', 'data_access'];
    
    for (let i = 0; i < 80; i++) {
      const user = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
      const location = sampleLocations[Math.floor(Math.random() * sampleLocations.length)];
      const ref = db.collection('ipLogs').doc();
      ipBatch.set(ref, {
        ipAddress: sampleIPs[Math.floor(Math.random() * sampleIPs.length)],
        userId: user.id,
        userName: user.name,
        userEmail: user.email,
        action: ipActions[Math.floor(Math.random() * ipActions.length)],
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        location: location,
        isBlacklisted: false,
        isSuspicious: Math.random() > 0.9,
        timestamp: admin.firestore.Timestamp.fromDate(new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)),
        requestCount: Math.floor(Math.random() * 20) + 1,
      });
    }
    await ipBatch.commit();
    console.log('✅ 80 registros de IP creados\n');

    // 9. Integrity Checks
    console.log('✔️  Creando verificaciones de integridad...');
    const integrityBatch = db.batch();
    const targetTypes = ['user', 'role', 'system', 'access', 'configuration'];
    const checkTypes = ['hash', 'signature', 'consistency', 'permissions'];
    const checkStatuses = ['valid', 'invalid', 'warning', 'error'];
    
    for (let i = 0; i < 30; i++) {
      const ref = db.collection('integrityChecks').doc();
      integrityBatch.set(ref, {
        targetType: targetTypes[Math.floor(Math.random() * targetTypes.length)],
        targetId: `target-${i}`,
        targetName: `Objetivo ${i}`,
        checkType: checkTypes[Math.floor(Math.random() * checkTypes.length)],
        status: checkStatuses[Math.floor(Math.random() * checkStatuses.length)],
        checkedAt: admin.firestore.Timestamp.fromDate(new Date(Date.now() - Math.random() * 14 * 24 * 60 * 60 * 1000)),
        checkedBy: 'system',
      });
    }
    await integrityBatch.commit();
    console.log('✅ 30 verificaciones de integridad creadas\n');

    // 10. Security Logs
    console.log('📋 Creando logs de seguridad consolidados...');
    const logBatch = db.batch();
    const levels = ['debug', 'info', 'warning', 'error', 'critical'];
    const logCategories = ['authentication', 'authorization', 'audit', 'system', 'network', 'data'];
    
    for (let i = 0; i < 100; i++) {
      const user = sampleUsers[Math.floor(Math.random() * sampleUsers.length)];
      const level = levels[Math.floor(Math.random() * levels.length)];
      const ref = db.collection('securityLogs').doc();
      logBatch.set(ref, {
        level: level,
        category: logCategories[Math.floor(Math.random() * logCategories.length)],
        message: `Log de seguridad de nivel ${level} - Evento ${i + 1}`,
        details: `Detalles adicionales del evento de seguridad`,
        userId: user.id,
        userName: user.name,
        ipAddress: sampleIPs[Math.floor(Math.random() * sampleIPs.length)],
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        source: 'security-system',
        timestamp: admin.firestore.Timestamp.fromDate(new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000)),
      });
    }
    await logBatch.commit();
    console.log('✅ 100 logs de seguridad creados\n');

    console.log('🎉 ¡Inicialización completada exitosamente!\n');
    console.log('📊 Resumen:');
    console.log('  - 50 registros de actividad de usuarios');
    console.log('  - 30 registros de control de accesos');
    console.log('  - 100 intentos de inicio de sesión');
    console.log('  - 20 cambios de contraseña');
    console.log('  - 25 dispositivos de usuarios');
    console.log('  - 15 anomalías de seguridad');
    console.log('  - 10 alertas de seguridad');
    console.log('  - 80 registros de IP');
    console.log('  - 30 verificaciones de integridad');
    console.log('  - 100 logs de seguridad');
    console.log('\n⚠️  IMPORTANTE: No olvides crear los índices compuestos en Firebase Console');
    console.log('   Ver documentación en: docs/FIRESTORE-SECURITY-STRUCTURE.md');

  } catch (error) {
    console.error('❌ Error durante la inicialización:', error);
  } finally {
    process.exit(0);
  }
}

// Ejecutar
initializeSecurityData();
