/**
 * Script para restaurar backup de Firestore
 * Importa datos desde archivos JSON a una nueva base de datos
 */

import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';

// Configuración para la NUEVA base de datos
const serviceAccount = {
  projectId: process.env.FIREBASE_PROJECT_ID || 'access-matrix-v3', // CAMBIAR AQUÍ
  clientEmail: process.env.FIREBASE_CLIENT_EMAIL || 'firebase-adminsdk-xxxxx@access-matrix-v3.iam.gserviceaccount.com',
  privateKey: (process.env.FIREBASE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
};

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount as admin.ServiceAccount)
  });
}

const db = admin.firestore();

interface BackupData {
  collection: string;
  count: number;
  documents: any[];
  timestamp: string;
}

async function restoreCollection(backup: BackupData): Promise<void> {
  console.log(`\n📥 Restaurando: ${backup.collection} (${backup.count} documentos)`);
  
  if (backup.count === 0) {
    console.log(`⏭️  Colección vacía, saltando...`);
    return;
  }
  
  const batch = db.batch();
  let batchCount = 0;
  let totalRestored = 0;
  
  for (const doc of backup.documents) {
    const { id, ...data } = doc;
    const docRef = db.collection(backup.collection).doc(id);
    batch.set(docRef, data);
    batchCount++;
    
    // Firestore batch tiene límite de 500 operaciones
    if (batchCount === 500) {
      await batch.commit();
      totalRestored += batchCount;
      console.log(`   ✅ ${totalRestored}/${backup.count} documentos restaurados`);
      batchCount = 0;
    }
  }
  
  // Commit final si quedan documentos
  if (batchCount > 0) {
    await batch.commit();
    totalRestored += batchCount;
  }
  
  console.log(`✅ ${backup.collection}: ${totalRestored} documentos restaurados`);
}

async function askQuestion(query: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise(resolve => rl.question(query, ans => {
    rl.close();
    resolve(ans);
  }));
}

async function main() {
  console.log('🔄 RESTAURAR BACKUP DE FIRESTORE');
  console.log('='.repeat(60));
  console.log(`🔥 Proyecto destino: ${serviceAccount.projectId}`);
  console.log(`📅 Fecha: ${new Date().toLocaleString('es-PE')}\n`);
  
  // Buscar carpeta de backup más reciente
  const backupsDir = path.join(process.cwd(), 'backups');
  
  if (!fs.existsSync(backupsDir)) {
    console.error('❌ No existe la carpeta de backups');
    process.exit(1);
  }
  
  const backupFolders = fs.readdirSync(backupsDir)
    .filter(f => f.startsWith('firestore-'))
    .sort()
    .reverse();
  
  if (backupFolders.length === 0) {
    console.error('❌ No se encontraron backups');
    process.exit(1);
  }
  
  console.log('📁 Backups disponibles:');
  backupFolders.forEach((folder, index) => {
    console.log(`   ${index + 1}. ${folder}`);
  });
  
  const backupFolder = backupFolders[0];
  const backupPath = path.join(backupsDir, backupFolder, 'backup-completo.json');
  
  console.log(`\n📂 Usando backup más reciente: ${backupFolder}`);
  
  if (!fs.existsSync(backupPath)) {
    console.error(`❌ No se encontró: ${backupPath}`);
    process.exit(1);
  }
  
  // Leer backup
  const backupContent = fs.readFileSync(backupPath, 'utf-8');
  const backupData = JSON.parse(backupContent);
  
  console.log('\n📊 Información del backup:');
  console.log(`   - Proyecto origen: ${backupData.metadata.projectId}`);
  console.log(`   - Fecha backup: ${new Date(backupData.metadata.timestamp).toLocaleString('es-PE')}`);
  console.log(`   - Colecciones: ${backupData.metadata.totalCollections}`);
  console.log(`   - Documentos totales: ${backupData.metadata.totalDocuments}`);
  
  // Confirmación
  console.log('\n⚠️  ADVERTENCIA: Esto sobrescribirá datos existentes en la base de datos destino.');
  const confirm = await askQuestion('\n¿Continuar con la restauración? (escriba "SI" para confirmar): ');
  
  if (confirm.toUpperCase() !== 'SI') {
    console.log('❌ Restauración cancelada');
    process.exit(0);
  }
  
  console.log('\n🚀 Iniciando restauración...\n');
  
  // Restaurar cada colección
  for (const backup of backupData.collections) {
    await restoreCollection(backup);
    // Pequeña pausa para evitar rate limiting
    await new Promise(resolve => setTimeout(resolve, 1000));
  }
  
  console.log('\n' + '='.repeat(60));
  console.log('✅ RESTAURACIÓN COMPLETADA');
  console.log('='.repeat(60));
  console.log(`📊 Total de colecciones restauradas: ${backupData.metadata.totalCollections}`);
  console.log(`📊 Total de documentos restaurados: ${backupData.metadata.totalDocuments}`);
  console.log('='.repeat(60) + '\n');
  
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Error fatal:', error);
  process.exit(1);
});
