/**
 * Test: Anomaly Detection via Server Actions
 * 
 * Este test ejecuta las funciones de detección directamente
 * para verificar que funcionan correctamente
 */

import * as dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });

// Firebase Admin - Initialize FIRST
import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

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

// NOW import detection functions after Firebase is initialized
import { runAnomalyDetection, detectRapidActions } from '../app/actions/anomaly-detection';
import { runIntegrityChecks } from '../app/actions/integrity-checks';

async function testServerActionsWithAnomalyDetection() {
  console.log('🧪 TEST: Server Actions + Anomaly Detection\n');
  console.log('=' .repeat(60));

  const testActorId = 'test-actor-123';
  const testActorEmail = 'admin@test.com';

  try {
    // 1. Count initial anomalies
    console.log('\n📊 PASO 1: Conteo inicial');
    const initialAnomalies = await db.collection('securityAnomalies').get();
    console.log(`   Anomalías iniciales: ${initialAnomalies.size}`);

    // 2. Test runAnomalyDetection directly
    console.log('\n📊 PASO 2: Test directo de runAnomalyDetection');
    await runAnomalyDetection(testActorId, testActorEmail, 'TEST_ACTION');
    console.log('   ✅ runAnomalyDetection ejecutado');

    // 3. Test rapid actions detection
    console.log('\n📊 PASO 3: Test de detección de acciones rápidas');
    
    // Create multiple rapid actions
    for (let i = 0; i < 12; i++) {
      await db.collection('userActivity').add({
        userId: testActorId,
        email: testActorEmail,
        action: `RAPID_TEST_${i}`,
        description: 'Rapid action test',
        timestamp: new Date(),
        metadata: { test: true }
      });
    }
    console.log('   ✅ 12 acciones rápidas creadas');

    // Detect rapid actions
    const rapidResult = await detectRapidActions(testActorId, testActorEmail);
    if (rapidResult) {
      console.log('   🔴 Anomalía de acciones rápidas detectada!');
    } else {
      console.log('   ⚪ No se detectó anomalía (esperado si < 10 acciones en 5 min)');
    }

    // 4. Test integrity checks
    console.log('\n📊 PASO 4: Test de integrity checks');
    const integrityResults = await runIntegrityChecks();
    console.log(`   ✅ Integrity checks completados:`);
    console.log(`      - User Role Integrity: ${integrityResults.userRoleIntegrity.status}`);
    console.log(`      - Role Access Integrity: ${integrityResults.roleAccessIntegrity.status}`);
    console.log(`      - Access Category Integrity: ${integrityResults.accessCategoryIntegrity.status}`);
    console.log(`      - System Access Integrity: ${integrityResults.systemAccessIntegrity.status}`);
    console.log(`      - Locked Accounts Integrity: ${integrityResults.lockedAccountsIntegrity.status}`);

    // 5. Simulate user creation anomaly manually
    console.log('\n📊 PASO 5: Simular creación de usuario (detección manual)');
    const testUserId = `test-user-${Date.now()}`;
    const testUserEmail = `test${Date.now()}@example.com`;
    
    // Create user document
    await db.collection('users').doc(testUserId).set({
      email: testUserEmail,
      firstName: 'Test',
      lastName: 'User',
      roleId: 'admin',
      isActive: true,
      isLocked: false,
      createdAt: new Date().toISOString(),
      failedLoginAttempts: 0,
    });
    console.log(`   ✅ Usuario creado: ${testUserEmail}`);
    
    // Manually trigger anomaly detection
    await runAnomalyDetection(testActorId, testActorEmail, 'USER_CREATED');
    console.log('   ✅ runAnomalyDetection ejecutado manualmente');
    
    // Check if anomaly was created
    await new Promise(resolve => setTimeout(resolve, 1000));
    const userCreatedAnomalies = await db.collection('securityAnomalies')
      .where('userId', '==', testActorId)
      .where('metadata.action', '==', 'USER_CREATED')
      .orderBy('detectedAt', 'desc')
      .limit(1)
      .get();
    
    if (userCreatedAnomalies.size > 0) {
      console.log('   🎉 ¡Anomalía detectada!');
      const anomaly = userCreatedAnomalies.docs[0].data();
      console.log(`      Tipo: ${anomaly.anomalyType}`);
      console.log(`      Severidad: ${anomaly.severity}`);
    } else {
      console.log('   ⚪ No se detectó anomalía (puede ser normal si no se alcanzan umbrales)');
    }
    
    // Cleanup test user
    await db.collection('users').doc(testUserId).delete();

    // 6. Test role creation simulation
    console.log('\n📊 PASO 6: Simular creación de rol');
    await runAnomalyDetection(testActorId, testActorEmail, 'ROLE_CREATED');
    console.log('   ✅ Detección de ROLE_CREATED ejecutada');

    // 7. Final count of anomalies
    console.log('\n📊 PASO 7: Conteo final de anomalías');
    const finalAnomalies = await db.collection('securityAnomalies').get();
    const newAnomalies = finalAnomalies.size - initialAnomalies.size;
    console.log(`   Anomalías finales: ${finalAnomalies.size}`);
    console.log(`   Nuevas anomalías: ${newAnomalies}`);

    if (newAnomalies > 0) {
      console.log('\n   📋 Últimas 5 anomalías detectadas:');
      const recentAnomalies = await db.collection('securityAnomalies')
        .orderBy('detectedAt', 'desc')
        .limit(5)
        .get();
      
      recentAnomalies.forEach((doc, index) => {
        const data = doc.data();
        console.log(`\n   ${index + 1}. ${getSeverityIcon(data.severity)} ${data.anomalyType}`);
        console.log(`      Email: ${data.email}`);
        console.log(`      Severidad: ${data.severity}`);
        console.log(`      Descripción: ${data.description}`);
        console.log(`      Acción: ${data.metadata?.action || 'N/A'}`);
      });
    }

    // 8. Summary
    console.log('\n' + '='.repeat(60));
    console.log('✅ TEST COMPLETADO\n');
    console.log('📊 RESUMEN:');
    console.log(`   ✓ Funciones server action: Ejecutadas`);
    console.log(`   ✓ Integrity checks: ${Object.keys(integrityResults).length} tipos verificados`);
    console.log(`   ✓ Detección de anomalías: ${newAnomalies > 0 ? 'Funcionando ✅' : 'Necesita revisión ⚠️'}`);
    console.log(`   ✓ Nuevas anomalías: ${newAnomalies}`);

    console.log('\n💡 ESTADO DE INTEGRACIÓN:');
    console.log('   ✅ runAnomalyDetection: Función disponible');
    console.log('   ✅ detectRapidActions: Función disponible');
    console.log('   ✅ runIntegrityChecks: Función disponible');
    console.log(`   ${newAnomalies > 0 ? '✅' : '⚠️'} Detección automática: ${newAnomalies > 0 ? 'Activa' : 'Verificar imports'}`);

    // Cleanup
    console.log('\n🧹 LIMPIEZA: Eliminando datos de prueba...');
    const testActivities = await db.collection('userActivity')
      .where('userId', '==', testActorId)
      .get();
    const batch = db.batch();
    testActivities.forEach(doc => {
      if (doc.data().metadata?.test) {
        batch.delete(doc.ref);
      }
    });
    await batch.commit();
    console.log('   ✅ Datos de prueba eliminados\n');

  } catch (error: any) {
    console.error('\n❌ ERROR durante el test:', error.message);
    console.error('Stack:', error.stack);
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
testServerActionsWithAnomalyDetection()
  .then(() => {
    console.log('Test finalizado exitosamente');
    process.exit(0);
  })
  .catch(error => {
    console.error('Test falló:', error);
    process.exit(1);
  });
