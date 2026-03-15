/**
 * Script para hacer backup completo de Firestore
 * Exporta todas las colecciones a archivos JSON
 */

import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

// Configuración de Firebase Admin
const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID || 'access-matrix-v2',
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL || 'firebase-adminsdk-fbsvc@access-matrix-v2.iam.gserviceaccount.com',
  privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
};

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount as admin.ServiceAccount)
  });
}

const db = admin.firestore();

// Lista de colecciones a exportar (basado en tu screenshot de Firestore)
const COLLECTIONS = [
  'accessProfiles',
  'accesses',
  'auditLogs',
  'categories',
  'jobRoles',
  'permissions',
  'resources',
  'roles',
  'systems',
  'temporaryAccesses',
  'users'
];

interface BackupData {
  collection: string;
  count: number;
  documents: any[];
  timestamp: string;
}

async function backupCollection(collectionName: string): Promise<BackupData> {
  console.log(`\n📦 Exportando colección: ${collectionName}`);
  
  try {
    const snapshot = await db.collection(collectionName).get();
    const documents = snapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    console.log(`✅ ${collectionName}: ${documents.length} documentos`);
    
    return {
      collection: collectionName,
      count: documents.length,
      documents,
      timestamp: new Date().toISOString()
    };
  } catch (error) {
    console.error(`❌ Error en ${collectionName}:`, error instanceof Error ? error.message : String(error));
    return {
      collection: collectionName,
      count: 0,
      documents: [],
      timestamp: new Date().toISOString()
    };
  }
}

async function main() {
  console.log('🚀 Iniciando backup de Firestore...');
  console.log(`📅 Fecha: ${new Date().toLocaleString('es-PE')}`);
  console.log(`🔥 Proyecto: ${serviceAccount.projectId}\n`);
  
  const backupDir = path.join(process.cwd(), 'backups', `firestore-${Date.now()}`);
  
  // Crear directorio de backup
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
    console.log(`📁 Directorio creado: ${backupDir}\n`);
  }
  
  const allBackups: BackupData[] = [];
  let totalDocuments = 0;
  
  // Exportar cada colección
  for (const collectionName of COLLECTIONS) {
    const backup = await backupCollection(collectionName);
    allBackups.push(backup);
    totalDocuments += backup.count;
    
    // Guardar archivo individual por colección
    const filePath = path.join(backupDir, `${collectionName}.json`);
    fs.writeFileSync(filePath, JSON.stringify(backup, null, 2), 'utf-8');
    console.log(`💾 Guardado en: ${filePath}`);
    
    // Pequeña pausa para evitar rate limiting
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  
  // Guardar archivo consolidado
  const consolidatedPath = path.join(backupDir, 'backup-completo.json');
  const consolidatedData = {
    metadata: {
      projectId: serviceAccount.projectId,
      timestamp: new Date().toISOString(),
      totalCollections: COLLECTIONS.length,
      totalDocuments,
    },
    collections: allBackups
  };
  
  fs.writeFileSync(consolidatedPath, JSON.stringify(consolidatedData, null, 2), 'utf-8');
  
  // Resumen final
  console.log('\n' + '='.repeat(60));
  console.log('✅ BACKUP COMPLETADO');
  console.log('='.repeat(60));
  console.log(`📊 Total de colecciones: ${COLLECTIONS.length}`);
  console.log(`📊 Total de documentos: ${totalDocuments}`);
  console.log(`📁 Ubicación: ${backupDir}`);
  console.log('\n📋 Detalle por colección:');
  
  allBackups.forEach(backup => {
    console.log(`   - ${backup.collection}: ${backup.count} docs`);
  });
  
  console.log('\n💾 Archivos generados:');
  console.log(`   - backup-completo.json (archivo consolidado)`);
  COLLECTIONS.forEach(name => {
    console.log(`   - ${name}.json`);
  });
  
  console.log('\n' + '='.repeat(60));
  
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Error fatal:', error);
  process.exit(1);
});
