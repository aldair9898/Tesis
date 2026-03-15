/**
 * Script para probar overrides de permisos
 * 
 * Casos de prueba:
 * 1. GRANT temporal - Dar permiso DELETE por 1 hora
 * 2. REVOKE - Quitar permiso READ que tiene por rol
 * 3. Verificar que funcione el middleware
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
const TEST_USER_ID = 'LtwdV0VnNJS9y2wWwfN6aQqd7U63';

async function createGrantOverride() {
  console.log('🎁 TEST 1: Crear override GRANT temporal');
  console.log('─'.repeat(60));

  try {
    // Buscar permiso de DELETE (que el Analista NO tiene)
    const permSnapshot = await db
      .collection('permissions')
      .where('code', '==', 'accessmatrix.usuarios.delete')
      .limit(1)
      .get();

    if (permSnapshot.empty) {
      console.log('❌ Permiso no encontrado');
      return;
    }

    const permDoc = permSnapshot.docs[0];
    const permId = permDoc.id;

    console.log(`📌 Permiso encontrado: ${permDoc.data().code}`);

    // Crear override temporal (1 hora)
    const now = new Date();
    const endAt = new Date(now.getTime() + 60 * 60 * 1000); // +1 hora

    const overrideRef = await db
      .collection('users')
      .doc(TEST_USER_ID)
      .collection('permissionOverrides')
      .add({
        permissionId: permId,
        type: 'GRANT',
        isTemporary: true,
        startAt: now.toISOString(),
        endAt: endAt.toISOString(),
        reason: 'Prueba de acceso temporal',
        grantedBy: 'admin-test',
        createdAt: now.toISOString(),
      });

    console.log(`✅ Override GRANT creado: ${overrideRef.id}`);
    console.log(`⏰ Expira en: ${endAt.toISOString()}`);
    console.log('\n🧪 Ahora prueba:');
    console.log(`   GET /api/iam/check-permission?userId=${TEST_USER_ID}&permissionCode=accessmatrix.usuarios.delete`);
    console.log('   Debería retornar: allowed=true, source=temporary\n');

    return overrideRef.id;
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  }
}

async function createRevokeOverride() {
  console.log('🚫 TEST 2: Crear override REVOKE');
  console.log('─'.repeat(60));

  try {
    // Buscar permiso de READ_LIST (que el Analista SÍ tiene)
    const permSnapshot = await db
      .collection('permissions')
      .where('code', '==', 'accessmatrix.usuarios.read_list')
      .limit(1)
      .get();

    if (permSnapshot.empty) {
      console.log('❌ Permiso no encontrado');
      return;
    }

    const permDoc = permSnapshot.docs[0];
    const permId = permDoc.id;

    console.log(`📌 Permiso encontrado: ${permDoc.data().code}`);

    // Crear override REVOKE (permanente)
    const now = new Date();

    const overrideRef = await db
      .collection('users')
      .doc(TEST_USER_ID)
      .collection('permissionOverrides')
      .add({
        permissionId: permId,
        type: 'REVOKE',
        isTemporary: false,
        reason: 'Prueba de revocación de permiso',
        grantedBy: 'admin-test',
        createdAt: now.toISOString(),
      });

    console.log(`✅ Override REVOKE creado: ${overrideRef.id}`);
    console.log('\n🧪 Ahora prueba:');
    console.log(`   GET /api/iam/check-permission?userId=${TEST_USER_ID}&permissionCode=accessmatrix.usuarios.read_list`);
    console.log('   Debería retornar: allowed=false, source=revoke\n');

    return overrideRef.id;
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  }
}

async function cleanupOverrides() {
  console.log('🧹 Limpiando overrides de prueba...');
  console.log('─'.repeat(60));

  try {
    const overridesSnapshot = await db
      .collection('users')
      .doc(TEST_USER_ID)
      .collection('permissionOverrides')
      .get();

    let deleted = 0;
    for (const doc of overridesSnapshot.docs) {
      await doc.ref.delete();
      deleted++;
    }

    console.log(`✅ ${deleted} overrides eliminados\n`);
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  }
}

async function runTests() {
  console.log('🚀 Iniciando pruebas de Permission Overrides\n');
  console.log(`👤 Usuario de prueba: ${TEST_USER_ID}`);
  console.log(`🎭 Rol base: Analista SOC L1\n`);

  try {
    // Limpiar overrides anteriores
    await cleanupOverrides();

    // Test 1: GRANT temporal
    await createGrantOverride();
    console.log('\n');

    // Test 2: REVOKE
    await createRevokeOverride();
    console.log('\n');

    console.log('✅ Overrides creados exitosamente!');
    console.log('\n📋 Siguiente paso:');
    console.log('   Ejecuta: npx tsx scripts/test-iam-middleware.ts');
    console.log('   Para validar que el middleware funcione correctamente');
  } catch (error) {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  }
}

runTests()
  .then(() => {
    console.log('\n🎉 Proceso finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error:', error);
    process.exit(1);
  });
