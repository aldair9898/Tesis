/**
 * Script para limpiar overrides de prueba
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

async function cleanupOverrides() {
  console.log('🧹 Limpiando permission overrides...\n');

  try {
    const overridesSnapshot = await db
      .collection('users')
      .doc(TEST_USER_ID)
      .collection('permissionOverrides')
      .get();

    if (overridesSnapshot.empty) {
      console.log('✅ No hay overrides para limpiar');
      return;
    }

    console.log(`📊 Encontrados ${overridesSnapshot.size} overrides\n`);

    for (const doc of overridesSnapshot.docs) {
      const data = doc.data();
      console.log(`🗑️  Eliminando: ${data.type} - ${data.permissionId}`);
      await doc.ref.delete();
    }

    console.log(`\n✅ ${overridesSnapshot.size} overrides eliminados exitosamente`);
  } catch (error) {
    console.error('❌ Error:', error);
    throw error;
  }
}

cleanupOverrides()
  .then(() => {
    console.log('\n🎉 Limpieza completada');
    process.exit(0);
  })
  .catch((error) => {
    console.error('❌ Error fatal:', error);
    process.exit(1);
  });
