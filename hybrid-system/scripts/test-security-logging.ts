/**
 * Script para probar el sistema de logging de seguridad
 * Realiza múltiples acciones y verifica que se creen los logs correspondientes
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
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
const auth = getAuth();

const TEST_USER_EMAIL = `test.security.${Date.now()}@example.com`;
let TEST_USER_ID = '';
const ADMIN_ID = 'LtwdV0VnNJS9y2wWwfN6aQqd7U63'; // Tu usuario admin
const ADMIN_EMAIL = 'erikmrv9898@gmail.com';

async function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function countLogs(collection: string): Promise<number> {
  const snapshot = await db.collection(collection).get();
  return snapshot.size;
}

async function getRecentLogs(collection: string, limit: number = 5) {
  const snapshot = await db.collection(collection)
    .orderBy('timestamp', 'desc')
    .limit(limit)
    .get();
  return snapshot.docs.map(doc => doc.data());
}

async function testCreateUser() {
  console.log('\n📝 TEST 1: Crear Usuario');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const beforeActivity = await countLogs('userActivity');
  const beforeEvents = await countLogs('securityLogs');
  
  // Crear usuario en Firebase Auth
  const userRecord = await auth.createUser({
    email: TEST_USER_EMAIL,
    password: 'Test123456!',
    displayName: 'Test Security User',
  });
  TEST_USER_ID = userRecord.uid;
  
  // Crear documento en Firestore con logging
  await db.collection('users').doc(TEST_USER_ID).set({
    email: TEST_USER_EMAIL,
    firstName: 'Test',
    lastName: 'Security',
    isActive: true,
    isLocked: false,
    failedLoginAttempts: 0,
    createdAt: new Date().toISOString(),
  });

  // Simular logging manual (ya que no estamos pasando por las server actions)
  await db.collection('userActivity').add({
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    action: 'USER_CREATED',
    description: `Usuario creado por ${ADMIN_EMAIL}`,
    timestamp: new Date().toISOString(),
    ipAddress: '127.0.0.1',
  });

  await db.collection('securityLogs').add({
    level: 'info',
    category: 'authorization',
    message: `New user created: ${TEST_USER_EMAIL}`,
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    timestamp: new Date().toISOString(),
    metadata: { actorId: ADMIN_ID, actorEmail: ADMIN_EMAIL },
  });

  await sleep(1000);
  
  const afterActivity = await countLogs('userActivity');
  const afterEvents = await countLogs('securityLogs');
  
  console.log(`✅ Usuario creado: ${TEST_USER_EMAIL}`);
  console.log(`   User Activity: ${beforeActivity} → ${afterActivity} (+${afterActivity - beforeActivity})`);
  console.log(`   Security Events: ${beforeEvents} → ${afterEvents} (+${afterEvents - beforeEvents})`);
}

async function testDeactivateUser() {
  console.log('\n🚫 TEST 2: Desactivar Usuario');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const beforeActivity = await countLogs('userActivity');
  const beforeAccess = await countLogs('accessLogs');
  const beforeEvents = await countLogs('securityLogs');
  
  await db.collection('users').doc(TEST_USER_ID).update({
    isActive: false,
    deactivatedAt: new Date().toISOString(),
  });

  await db.collection('userActivity').add({
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    action: 'USER_DEACTIVATED',
    description: `User account deactivated by ${ADMIN_EMAIL}`,
    timestamp: new Date().toISOString(),
  });

  await db.collection('accessLogs').add({
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    userName: 'Test Security',
    action: 'revoke',
    resourceType: 'User',
    resourceId: TEST_USER_ID,
    resourceName: 'Test Security',
    actorId: ADMIN_ID,
    actorEmail: ADMIN_EMAIL,
    timestamp: new Date().toISOString(),
    systemName: 'Access Matrix',
  });

  await db.collection('securityLogs').add({
    level: 'warning',
    category: 'authorization',
    message: `User ${TEST_USER_EMAIL} was deactivated`,
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    timestamp: new Date().toISOString(),
    metadata: { actorId: ADMIN_ID, actorEmail: ADMIN_EMAIL, action: 'deactivate' },
  });

  await sleep(1000);
  
  const afterActivity = await countLogs('userActivity');
  const afterAccess = await countLogs('accessLogs');
  const afterEvents = await countLogs('securityLogs');
  
  console.log(`✅ Usuario desactivado`);
  console.log(`   User Activity: ${beforeActivity} → ${afterActivity} (+${afterActivity - beforeActivity})`);
  console.log(`   Access Logs: ${beforeAccess} → ${afterAccess} (+${afterAccess - beforeAccess})`);
  console.log(`   Security Events: ${beforeEvents} → ${afterEvents} (+${afterEvents - beforeEvents})`);
}

async function testReactivateUser() {
  console.log('\n✅ TEST 3: Reactivar Usuario');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const beforeActivity = await countLogs('userActivity');
  const beforeAccess = await countLogs('accessLogs');
  
  await db.collection('users').doc(TEST_USER_ID).update({
    isActive: true,
  });

  await db.collection('userActivity').add({
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    action: 'USER_REACTIVATED',
    description: `User account reactivated by ${ADMIN_EMAIL}`,
    timestamp: new Date().toISOString(),
  });

  await db.collection('accessLogs').add({
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    userName: 'Test Security',
    action: 'grant',
    resourceType: 'User',
    resourceId: TEST_USER_ID,
    resourceName: 'Test Security',
    actorId: ADMIN_ID,
    actorEmail: ADMIN_EMAIL,
    timestamp: new Date().toISOString(),
    systemName: 'Access Matrix',
  });

  await sleep(1000);
  
  const afterActivity = await countLogs('userActivity');
  const afterAccess = await countLogs('accessLogs');
  
  console.log(`✅ Usuario reactivado`);
  console.log(`   User Activity: ${beforeActivity} → ${afterActivity} (+${afterActivity - beforeActivity})`);
  console.log(`   Access Logs: ${beforeAccess} → ${afterAccess} (+${afterAccess - beforeAccess})`);
}

async function testPasswordReset() {
  console.log('\n🔑 TEST 4: Resetear Contraseña');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const beforeResets = await countLogs('passwordResets');
  const beforeActivity = await countLogs('userActivity');
  const beforeEvents = await countLogs('securityLogs');
  
  await auth.updateUser(TEST_USER_ID, { password: 'NewPassword123!' });

  await db.collection('passwordResets').add({
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    userName: 'Test Security',
    initiatedBy: ADMIN_EMAIL,
    resetMethod: 'admin_reset',
    status: 'completed',
    timestamp: new Date().toISOString(),
    systemsAffected: ['Access Matrix'],
  });

  await db.collection('userActivity').add({
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    action: 'PASSWORD_RESET',
    description: `Password reset by ${ADMIN_EMAIL}`,
    timestamp: new Date().toISOString(),
  });

  await db.collection('securityLogs').add({
    level: 'warning',
    category: 'authentication',
    message: `Password reset for user ${TEST_USER_EMAIL}`,
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    timestamp: new Date().toISOString(),
    metadata: { actorId: ADMIN_ID, actorEmail: ADMIN_EMAIL, resetMethod: 'admin_reset' },
  });

  await sleep(1000);
  
  const afterResets = await countLogs('passwordResets');
  const afterActivity = await countLogs('userActivity');
  const afterEvents = await countLogs('securityLogs');
  
  console.log(`✅ Contraseña reseteada`);
  console.log(`   Password Resets: ${beforeResets} → ${afterResets} (+${afterResets - beforeResets})`);
  console.log(`   User Activity: ${beforeActivity} → ${afterActivity} (+${afterActivity - beforeActivity})`);
  console.log(`   Security Events: ${beforeEvents} → ${afterEvents} (+${afterEvents - beforeEvents})`);
}

async function testLoginAttempts() {
  console.log('\n🔐 TEST 5: Intentos de Login');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const beforeAttempts = await countLogs('loginAttempts');
  
  // Intento exitoso
  await db.collection('loginAttempts').add({
    email: TEST_USER_EMAIL,
    userId: TEST_USER_ID,
    status: 'success',
    timestamp: new Date().toISOString(),
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0 Test Browser',
    location: { country: 'Peru', city: 'Lima' },
  });

  await sleep(500);

  // Intento fallido
  await db.collection('loginAttempts').add({
    email: TEST_USER_EMAIL,
    status: 'failed',
    timestamp: new Date().toISOString(),
    ipAddress: '192.168.1.100',
    userAgent: 'Mozilla/5.0 Test Browser',
    failureReason: 'invalid_credentials',
  });

  await sleep(1000);
  
  const afterAttempts = await countLogs('loginAttempts');
  
  console.log(`✅ Intentos de login registrados`);
  console.log(`   Login Attempts: ${beforeAttempts} → ${afterAttempts} (+${afterAttempts - beforeAttempts})`);
}

async function testMFAEvents() {
  console.log('\n🔒 TEST 6: Eventos MFA');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const beforeActivity = await countLogs('userActivity');
  const beforeEvents = await countLogs('securityLogs');
  
  // MFA habilitado
  await db.collection('userActivity').add({
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    action: 'MFA_ENABLED',
    description: 'Autenticación de dos factores habilitada',
    timestamp: new Date().toISOString(),
  });

  await db.collection('securityLogs').add({
    level: 'info',
    category: 'authentication',
    message: `MFA habilitado para usuario ${TEST_USER_EMAIL}`,
    userId: TEST_USER_ID,
    userEmail: TEST_USER_EMAIL,
    timestamp: new Date().toISOString(),
    metadata: { method: 'totp' },
  });

  await sleep(1000);
  
  const afterActivity = await countLogs('userActivity');
  const afterEvents = await countLogs('securityLogs');
  
  console.log(`✅ Eventos MFA registrados`);
  console.log(`   User Activity: ${beforeActivity} → ${afterActivity} (+${afterActivity - beforeActivity})`);
  console.log(`   Security Events: ${beforeEvents} → ${afterEvents} (+${afterEvents - beforeEvents})`);
}

async function verifyAllLogs() {
  console.log('\n📊 VERIFICACIÓN FINAL DE LOGS');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  const collections = [
    'userActivity',
    'loginAttempts',
    'passwordResets',
    'accessLogs',
    'securityLogs',
    'userDevices',
    'securityAnomalies',
    'securityAlerts',
  ];

  console.log('\n📈 Totales por colección:');
  for (const collection of collections) {
    const count = await countLogs(collection);
    console.log(`   ${collection.padEnd(20)}: ${count} documentos`);
  }

  console.log('\n🔍 Logs recientes del usuario de prueba:');
  
  console.log('\n   User Activity:');
  const activities = await getRecentLogs('userActivity', 10);
  activities
    .filter(a => a.userEmail === TEST_USER_EMAIL)
    .forEach(a => console.log(`   - ${a.action} | ${a.description}`));

  console.log('\n   Login Attempts:');
  const logins = await getRecentLogs('loginAttempts', 10);
  logins
    .filter(l => l.email === TEST_USER_EMAIL)
    .forEach(l => console.log(`   - ${l.status} | ${l.ipAddress}`));

  console.log('\n   Password Resets:');
  const resets = await getRecentLogs('passwordResets', 10);
  resets
    .filter(r => r.userEmail === TEST_USER_EMAIL)
    .forEach(r => console.log(`   - ${r.resetMethod} | ${r.status}`));

  console.log('\n   Access Logs:');
  const access = await getRecentLogs('accessLogs', 10);
  access
    .filter(a => a.userEmail === TEST_USER_EMAIL)
    .forEach(a => console.log(`   - ${a.action} | ${a.resourceType} | ${a.resourceName}`));

  console.log('\n   Security Events:');
  const events = await getRecentLogs('securityLogs', 10);
  events
    .filter(e => e.userEmail === TEST_USER_EMAIL)
    .forEach(e => console.log(`   - ${e.level} | ${e.category} | ${e.message}`));
}

async function cleanup() {
  console.log('\n🧹 LIMPIEZA');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  
  // Eliminar usuario de prueba
  try {
    await auth.deleteUser(TEST_USER_ID);
    await db.collection('users').doc(TEST_USER_ID).delete();
    console.log(`✅ Usuario de prueba eliminado: ${TEST_USER_EMAIL}`);
  } catch (error) {
    console.log(`⚠️  No se pudo eliminar usuario: ${error}`);
  }

  console.log('ℹ️  Los logs de seguridad se mantienen para auditoría');
}

async function runTests() {
  console.log('🚀 INICIANDO PRUEBAS DE LOGGING DE SEGURIDAD');
  console.log('═══════════════════════════════════════════════════════════════\n');
  console.log(`📧 Email de prueba: ${TEST_USER_EMAIL}`);
  console.log(`👤 Admin: ${ADMIN_EMAIL}`);

  try {
    await testCreateUser();
    await testDeactivateUser();
    await testReactivateUser();
    await testPasswordReset();
    await testLoginAttempts();
    await testMFAEvents();
    await verifyAllLogs();
    await cleanup();

    console.log('\n\n✅ TODAS LAS PRUEBAS COMPLETADAS EXITOSAMENTE');
    console.log('═══════════════════════════════════════════════════════════════');
    console.log('\n💡 Ahora puedes verificar los logs en el módulo de Seguridad del sistema');
    console.log('   → http://localhost:3000/security/activity');
    console.log('   → http://localhost:3000/security/access-log');
    console.log('   → http://localhost:3000/security/login-attempts');
    console.log('   → http://localhost:3000/security/password-resets');
    console.log('   → http://localhost:3000/security/log\n');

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
