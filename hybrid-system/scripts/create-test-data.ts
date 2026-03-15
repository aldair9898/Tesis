/**
 * Script de prueba: Crear datos de ejemplo para probar el IAM
 * 
 * Crea:
 * - 1 JobRole (Analista SOC L1)
 * - Template para AccessMatrix con perfil "Analista"
 * - Usuario de prueba con ese rol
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

async function createTestData() {
  console.log('🧪 Creando datos de prueba...\n');

  try {
    // 1. Crear JobRole
    console.log('👔 Creando JobRole: Analista SOC L1...');
    const jobRoleRef = db.collection('jobRoles').doc();
    await jobRoleRef.set({
      code: 'seguridad-soc-l1',
      name: 'Analista SOC Nivel 1',
      area: 'Seguridad',
      level: 'Junior',
      description: 'Analista de seguridad operativa nivel 1',
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    console.log(`  ✅ JobRole creado: ${jobRoleRef.id}`);

    // 2. Obtener perfil "Analista" de AccessMatrix
    const profilesSnapshot = await db
      .collection('accessProfiles')
      .where('systemId', '==', 'accessmatrix')
      .where('code', '==', 'analyst')
      .limit(1)
      .get();

    if (profilesSnapshot.empty) {
      console.log('  ❌ Perfil "Analista" no encontrado');
      return;
    }

    const profileDoc = profilesSnapshot.docs[0];
    const profileData = profileDoc.data();
    console.log(`  ✅ Perfil encontrado: ${profileData.name} (${profileData.permissionIds.length} permisos)`);

    // 3. Crear template del rol para AccessMatrix
    console.log('\n📋 Creando template del rol...');
    await jobRoleRef.collection('templates').doc('accessmatrix').set({
      profileId: profileDoc.id,
      isAutoAssign: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
    console.log('  ✅ Template creado para AccessMatrix');

    // 4. Buscar un usuario existente para asignarle el rol
    console.log('\n👤 Buscando usuario de prueba...');
    const usersSnapshot = await db.collection('users').limit(1).get();

    if (usersSnapshot.empty) {
      console.log('  ⚠️  No hay usuarios en Firestore. Creando uno...');
      
      // Crear usuario en Firebase Auth
      const userRecord = await auth.createUser({
        email: 'test.analyst@example.com',
        password: 'TestPassword123!',
        displayName: 'Test Analyst',
      });

      // Crear documento en Firestore
      await db.collection('users').doc(userRecord.uid).set({
        email: userRecord.email,
        firstName: 'Test',
        lastName: 'Analyst',
        dni: '12345678',
        jobRoleId: jobRoleRef.id,
        isActive: true,
        createdAt: new Date().toISOString(),
      });

      console.log(`  ✅ Usuario creado: ${userRecord.email} (${userRecord.uid})`);
      console.log(`  🔑 Password: TestPassword123!`);

    } else {
      const userDoc = usersSnapshot.docs[0];
      await userDoc.ref.update({
        jobRoleId: jobRoleRef.id,
        updatedAt: new Date().toISOString(),
      });
      console.log(`  ✅ Usuario actualizado: ${userDoc.id}`);
    }

    // 5. Mostrar resumen
    console.log('\n📊 Resumen de datos de prueba:');
    console.log(`   JobRole ID: ${jobRoleRef.id}`);
    console.log(`   Perfil ID: ${profileDoc.id}`);
    console.log(`   Permisos base: ${profileData.permissionIds.length}`);

    console.log('\n✅ Datos de prueba creados exitosamente!');
    console.log('\n🧪 Ahora puedes probar:');
    console.log('   1. GET /api/iam/effective-permissions?userId=<userId>&systemId=accessmatrix');
    console.log('   2. GET /api/iam/check-permission?userId=<userId>&permissionCode=accessmatrix.usuarios.read_list');

  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  }
}

createTestData()
  .then(() => {
    console.log('\n🎉 Proceso finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error fatal:', error);
    process.exit(1);
  });
