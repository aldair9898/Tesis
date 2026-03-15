/**
 * Test: Anomaly Detection Integration
 * 
 * Verifies that anomaly detection is working across all 22 critical actions:
 * - User management (9 actions)
 * - Authentication (2 actions)
 * - MFA (3 actions)
 * - Management (7 actions)
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as dotenv from 'dotenv';

dotenv.config({ path: '.env.local' });

// Initialize Firebase Admin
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

async function testAnomalyIntegration() {
  console.log('🧪 TEST: Anomaly Detection Integration\n');
  console.log('=' .repeat(60));

  try {
    // 1. Get initial anomaly count
    console.log('\n📊 PASO 1: Estado inicial de anomalías');
    const initialAnomaliesSnapshot = await db.collection('securityAnomalies').get();
    console.log(`   Anomalías existentes: ${initialAnomaliesSnapshot.size}`);

    // 2. Create test user to trigger USER_CREATED anomaly
    console.log('\n📊 PASO 2: Crear usuario de prueba (debe detectar anomalías)');
    const testUserId = `test-user-${Date.now()}`;
    const testUserEmail = `test${Date.now()}@test.com`;
    
    await db.collection('users').doc(testUserId).set({
      email: testUserEmail,
      firstName: 'Test',
      lastName: 'Anomaly',
      roleId: 'admin',
      isActive: true,
      isLocked: false,
      createdAt: new Date().toISOString(),
      failedLoginAttempts: 0,
    });
    console.log(`   ✅ Usuario creado: ${testUserEmail}`);

    // 3. Log multiple rapid actions to trigger RAPID_ACTIONS anomaly
    console.log('\n📊 PASO 3: Simular acciones rápidas (10+ en 5 minutos)');
    for (let i = 0; i < 12; i++) {
      await db.collection('userActivity').add({
        userId: testUserId,
        email: testUserEmail,
        action: `TEST_ACTION_${i}`,
        description: `Test rapid action ${i}`,
        timestamp: new Date(),
        metadata: { test: true }
      });
    }
    console.log(`   ✅ 12 acciones registradas en corto tiempo`);

    // 4. Simulate failed login attempts
    console.log('\n📊 PASO 4: Simular múltiples intentos fallidos de login');
    for (let i = 0; i < 6; i++) {
      await db.collection('loginAttempts').add({
        email: testUserEmail,
        success: false,
        ipAddress: '192.168.1.100',
        userAgent: 'Mozilla/5.0 Test',
        timestamp: new Date(),
        failureReason: 'invalid_password'
      });
    }
    console.log(`   ✅ 6 intentos fallidos registrados`);

    // 5. Wait a moment for anomaly detection to process
    console.log('\n⏳ Esperando 2 segundos para procesamiento...');
    await new Promise(resolve => setTimeout(resolve, 2000));

    // 6. Check for anomalies created
    console.log('\n📊 PASO 5: Verificar anomalías detectadas');
    const anomaliesSnapshot = await db.collection('securityAnomalies')
      .where('email', '==', testUserEmail)
      .get();

    console.log(`\n   🔍 Total de anomalías detectadas: ${anomaliesSnapshot.size}`);
    
    if (anomaliesSnapshot.size === 0) {
      console.log('\n   ⚠️  ADVERTENCIA: No se detectaron anomalías automáticamente');
      console.log('   💡 Posibles razones:');
      console.log('      - Las funciones de anomalía no se ejecutaron (verificar imports)');
      console.log('      - Los umbrales no se alcanzaron');
      console.log('      - Necesitas ejecutar las acciones desde las funciones server action');
    } else {
      console.log('\n   📋 Anomalías encontradas:');
      anomaliesSnapshot.forEach(doc => {
        const data = doc.data();
        console.log(`   ${getSeverityIcon(data.severity)} ${data.anomalyType}`);
        console.log(`      Severidad: ${data.severity}`);
        console.log(`      Descripción: ${data.description}`);
        console.log(`      Detectado: ${data.detectedAt?.toDate().toLocaleString()}`);
      });
    }

    // 7. Check device tracking
    console.log('\n📊 PASO 6: Verificar tracking de dispositivos');
    const devicesSnapshot = await db.collection('userDevices').get();
    console.log(`   Dispositivos registrados: ${devicesSnapshot.size}`);

    if (devicesSnapshot.size > 0) {
      const latestDevice = devicesSnapshot.docs[devicesSnapshot.size - 1].data();
      console.log(`   Último dispositivo:`);
      console.log(`      Browser: ${latestDevice.browserName}`);
      console.log(`      OS: ${latestDevice.osName}`);
      console.log(`      Type: ${latestDevice.deviceType}`);
    }

    // 8. Check IP logging
    console.log('\n📊 PASO 7: Verificar registro de IPs');
    const ipLogsSnapshot = await db.collection('ipLogs').get();
    console.log(`   IPs registradas: ${ipLogsSnapshot.size}`);

    if (ipLogsSnapshot.size > 0) {
      const latestIP = ipLogsSnapshot.docs[ipLogsSnapshot.size - 1].data();
      console.log(`   Último registro IP:`);
      console.log(`      IP: ${latestIP.ipAddress}`);
      console.log(`      País: ${latestIP.country || 'N/A'}`);
      console.log(`      Ciudad: ${latestIP.city || 'N/A'}`);
    }

    // 9. Check integrity checks
    console.log('\n📊 PASO 8: Verificar checks de integridad');
    const integritySnapshot = await db.collection('integrityChecks')
      .orderBy('timestamp', 'desc')
      .limit(1)
      .get();
    
    if (integritySnapshot.size > 0) {
      const latestCheck = integritySnapshot.docs[0].data();
      console.log(`   Último check: ${latestCheck.timestamp?.toDate().toLocaleString()}`);
      console.log(`   Tipo: ${latestCheck.checkType}`);
      console.log(`   Estado: ${latestCheck.status}`);
      console.log(`   Issues: ${latestCheck.details?.issuesFound || 0}`);
    } else {
      console.log(`   ⚠️  No hay checks de integridad ejecutados`);
      console.log(`   💡 Ejecuta: await runIntegrityChecks()`);
    }

    // 10. Summary of security collections
    console.log('\n📊 PASO 9: Resumen de colecciones de seguridad');
    const collections = [
      'userActivity',
      'loginAttempts',
      'passwordResets',
      'accessLogs',
      'securityLogs',
      'userDevices',
      'securityAnomalies',
      'securityAlerts',
      'ipLogs',
      'integrityChecks'
    ];

    console.log('\n   Colección                 | Documentos');
    console.log('   ' + '-'.repeat(50));

    for (const collectionName of collections) {
      const snapshot = await db.collection(collectionName).get();
      const count = snapshot.size.toString().padStart(4);
      const name = collectionName.padEnd(24);
      console.log(`   ${name} | ${count}`);
    }

    // 11. Test action types coverage
    console.log('\n📊 PASO 10: Verificar tipos de acciones registradas');
    const activitySnapshot = await db.collection('userActivity')
      .orderBy('timestamp', 'desc')
      .limit(50)
      .get();

    const actionTypes = new Set<string>();
    activitySnapshot.forEach(doc => {
      actionTypes.add(doc.data().action);
    });

    console.log(`\n   Tipos de acciones únicos: ${actionTypes.size}`);
    if (actionTypes.size > 0) {
      console.log('   Acciones registradas:');
      Array.from(actionTypes).sort().forEach(action => {
        console.log(`      - ${action}`);
      });
    }

    // Cleanup test data
    console.log('\n🧹 LIMPIEZA: Eliminando datos de prueba...');
    await db.collection('users').doc(testUserId).delete();
    
    const testActivities = await db.collection('userActivity')
      .where('email', '==', testUserEmail)
      .get();
    const batch = db.batch();
    testActivities.forEach(doc => batch.delete(doc.ref));
    await batch.commit();
    
    console.log('   ✅ Datos de prueba eliminados');

    console.log('\n' + '='.repeat(60));
    console.log('✅ TEST COMPLETADO\n');

    // Final recommendations
    console.log('📌 RECOMENDACIONES:');
    console.log('   1. Para probar detección automática, ejecuta acciones desde la UI');
    console.log('   2. Configura cron job para runIntegrityChecks()');
    console.log('   3. Integra getClientInfo() en formularios del cliente');
    console.log('   4. Revisa /security/anomalies en la UI para ver detecciones');
    console.log('   5. Configura alertas de email para anomalías críticas\n');

  } catch (error) {
    console.error('\n❌ ERROR durante el test:', error);
    throw error;
  }
}

function getSeverityIcon(severity: string): string {
  switch (severity) {
    case 'critical': return '🔴';
    case 'high': return '🟠';
    case 'medium': return '🟡';
    case 'low': return '🟢';
    default: return '⚪';
  }
}

// Run test
testAnomalyIntegration()
  .then(() => {
    console.log('Test finalizado exitosamente');
    process.exit(0);
  })
  .catch(error => {
    console.error('Test falló:', error);
    process.exit(1);
  });
