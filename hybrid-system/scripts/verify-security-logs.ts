/**
 * Script para verificar que los logs de seguridad se están creando correctamente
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

async function verifySecurityLogs() {
  console.log('🔍 Verificando logs de seguridad...\n');

  try {
    // 1. User Activity
    console.log('📊 1. USER ACTIVITY:');
    const activitySnapshot = await db.collection('userActivity')
      .orderBy('timestamp', 'desc')
      .limit(5)
      .get();
    console.log(`   Total documentos: ${activitySnapshot.size}`);
    activitySnapshot.docs.forEach(doc => {
      const data = doc.data();
      console.log(`   - ${data.action} | ${data.userEmail} | ${data.timestamp}`);
    });

    // 2. Login Attempts
    console.log('\n🔐 2. LOGIN ATTEMPTS:');
    const loginSnapshot = await db.collection('loginAttempts')
      .orderBy('timestamp', 'desc')
      .limit(5)
      .get();
    console.log(`   Total documentos: ${loginSnapshot.size}`);
    loginSnapshot.docs.forEach(doc => {
      const data = doc.data();
      console.log(`   - ${data.status} | ${data.email} | ${data.timestamp}`);
    });

    // 3. Password Resets
    console.log('\n🔑 3. PASSWORD RESETS:');
    const resetSnapshot = await db.collection('passwordResets')
      .orderBy('timestamp', 'desc')
      .limit(5)
      .get();
    console.log(`   Total documentos: ${resetSnapshot.size}`);
    resetSnapshot.docs.forEach(doc => {
      const data = doc.data();
      console.log(`   - ${data.userEmail} | ${data.status} | ${data.timestamp}`);
    });

    // 4. Access Logs
    console.log('\n🚪 4. ACCESS LOGS:');
    const accessSnapshot = await db.collection('accessLogs')
      .orderBy('timestamp', 'desc')
      .limit(5)
      .get();
    console.log(`   Total documentos: ${accessSnapshot.size}`);
    accessSnapshot.docs.forEach(doc => {
      const data = doc.data();
      console.log(`   - ${data.action} | ${data.resourceType} | ${data.timestamp}`);
    });

    // 5. Security Events
    console.log('\n⚠️  5. SECURITY EVENTS:');
    const eventsSnapshot = await db.collection('securityLogs')
      .orderBy('timestamp', 'desc')
      .limit(5)
      .get();
    console.log(`   Total documentos: ${eventsSnapshot.size}`);
    eventsSnapshot.docs.forEach(doc => {
      const data = doc.data();
      console.log(`   - ${data.level} | ${data.category} | ${data.message}`);
    });

    // 6. User Devices
    console.log('\n📱 6. USER DEVICES:');
    const devicesSnapshot = await db.collection('userDevices')
      .orderBy('lastSeen', 'desc')
      .limit(5)
      .get();
    console.log(`   Total documentos: ${devicesSnapshot.size}`);
    devicesSnapshot.docs.forEach(doc => {
      const data = doc.data();
      console.log(`   - ${data.deviceName} | ${data.userEmail} | ${data.lastSeen}`);
    });

    // Resumen
    console.log('\n📈 RESUMEN:');
    console.log(`   User Activity: ${activitySnapshot.size} logs`);
    console.log(`   Login Attempts: ${loginSnapshot.size} logs`);
    console.log(`   Password Resets: ${resetSnapshot.size} logs`);
    console.log(`   Access Logs: ${accessSnapshot.size} logs`);
    console.log(`   Security Events: ${eventsSnapshot.size} logs`);
    console.log(`   User Devices: ${devicesSnapshot.size} logs`);

    console.log('\n✅ Verificación completada');

  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  }
}

verifySecurityLogs()
  .then(() => {
    console.log('\n🎉 Script finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });
