/**
 * CLEAN: Limpia las colecciones del IAM en Firestore
 * 
 * Elimina todos los documentos de:
 * - systems
 * - resources
 * - permissions
 * - accessProfiles
 * 
 * USO:
 * npx tsx scripts/clean-firestore-iam.ts
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as dotenv from 'dotenv';

// Cargar variables de entorno
dotenv.config({ path: '.env.local' });

// Inicializar Firebase Admin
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

async function deleteCollection(collectionName: string) {
  const collectionRef = db.collection(collectionName);
  const snapshot = await collectionRef.get();

  if (snapshot.empty) {
    console.log(`  ℹ️  ${collectionName}: Ya está vacía`);
    return;
  }

  const batchSize = 500;
  const batches = [];
  
  for (let i = 0; i < snapshot.docs.length; i += batchSize) {
    const batch = db.batch();
    const chunk = snapshot.docs.slice(i, i + batchSize);
    
    chunk.forEach((doc) => {
      batch.delete(doc.ref);
    });
    
    batches.push(batch.commit());
  }

  await Promise.all(batches);
  console.log(`  ✅ ${collectionName}: ${snapshot.size} documentos eliminados`);
}

async function cleanFirestoreIAM() {
  console.log('🧹 Limpiando colecciones del IAM en Firestore...\n');

  try {
    // Eliminar en orden inverso a las dependencias
    await deleteCollection('accessProfiles');
    await deleteCollection('permissions');
    await deleteCollection('resources');
    await deleteCollection('systems');
    
    // Opcional: limpiar también permisos de usuarios si existen
    await deleteCollection('userPermissions');
    await deleteCollection('temporaryAccess');

    console.log('\n✅ Limpieza completada exitosamente!');
    console.log('\n💡 Ahora puedes ejecutar: npx tsx scripts/seed-firestore-iam.ts');
  } catch (error) {
    console.error('\n❌ Error durante la limpieza:', error);
    throw error;
  }
}

// Ejecutar
cleanFirestoreIAM()
  .then(() => {
    console.log('\n🎉 Proceso finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error fatal:', error);
    process.exit(1);
  });
