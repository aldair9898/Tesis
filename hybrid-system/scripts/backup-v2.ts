/**
 * Script para hacer backup de access-matrix-v2 (proyecto viejo con quota exceeded)
 * Usa credenciales hardcodeadas para no modificar .env.local
 */

import * as admin from 'firebase-admin';
import * as fs from 'fs';
import * as path from 'path';

// Credenciales del proyecto access-matrix-v2 (actualizadas)
const oldServiceAccount = {
  projectId: 'access-matrix-v2',
  clientEmail: 'firebase-adminsdk-fbsvc@access-matrix-v2.iam.gserviceaccount.com',
  privateKey: `-----BEGIN PRIVATE KEY-----
MIIEvgIBADANBgkqhkiG9w0BAQEFAASCBKgwggSkAgEAAoIBAQDaeqtQmtJr4rut
Dr9sYoV5CvzFAxYcoqrS9LOOM3XqQe7nw9l4CmVFAaMctuHmfGZmXUBna/B6l5EV
lQOb+AcSGw9x0isPkxLctnME3ENnDlfh9QUTZnFmobeempXYYP0M0uDVtZIpmxrA
WebhoAql3YGEj5T1OUXwhFgyXFdSrC6ANb5eLCiZv24anvRVaVNlyP6Sm2viclW/
wpBK0Q521rYacR1PKuE1QdkPnR733NJQIqKAt7ZZG2R5xnzvDlHlfAXKkrmoFfga
MlsrJribeWyTSvTkawK7BNe7yB/cHG0y1SC6wKWIrFdHHXREPi2cJDJxLWRChrb7
SvXP1qY9AgMBAAECggEABIkUYl18bcnsrHiIZ8cZzzv3qF1aiaik1DFJQvP1iDHr
NDuAGbpZhNe2W6O+R8sgUxKvghYfDWR1GhYYV5YMC4etR+cdhrq+Yv+Unq615X9K
OsIb4122j/NefPfnkXDd//SmvzkAOkXihci3/soUPoI9LJPQe1C/j3En5Y++LlSj
5U9Y944NlqYjV4rhYJt70fGMMfi2olSsM9V7HVlw5VmGpMcs+G5hgYle0lVOdyd2
naJh08daRFyp+96RNbc16snnnIlgMPltjoN4RFlVz6KomAnr7fnX4xTsLbIB0lVn
ituQL5Tec2W+pMkY45CIEfrL0cpt7I7iE44Ij/vGDwKBgQD0vVrKU8jRNkgyCSto
MPBCblr8sEkSpA42iSHVuxr5DbtQcn7zdQn6/PLY9KMJSjnNGgxvU75D7ICIwqqw
YV6E3T67NIVE406mvJTXQ9azfINk0aAFnH+Z/10Mpo1mFA9pBrltAendJcT2ypPB
lmo4rydsAiraZEbxlK8HPtU5WwKBgQDkiAHyFUxDl9PQZzaYwH0gIKm5V6kSxGbY
Fdo5IpB/k11x1GMcSLQ+xIP+8CUeV2BDwhUsFtS+96wy1HPwoMzxEO23Q1sgN1ls
SNFldGr94dASWcwO0Wrq3S9RaU4CcYvE/kUXI/1BtA+K6Yjpl9PWWLzWIQ/ztsU/
6Jx5bgmaRwKBgQDncvObiCTQBb+84gMU48Mzb93IPoa8hD2UwZcn42ycv6m3aLA6
WSL5I6IeHyzYKkQDfXDpD49N+SmNLFvztgGHMRyUOhUWksjc0lcIRPWUhFpWTBBD
fj8GSgObZR8vvCTetCdDuZ2LMJ7WrbmSSEdoF+z2Lg6MvmyBJpVoCrnnJQKBgHOt
/P4jlcUpV4jIljRgS3Y10nQFUYo0bLK47Qu62VYarFRwY/LvQn37T61+tetT42Cp
H7p/nBVGnZ3lOQL3AoaMQShhKgF2wwczHPu0IGx/H6oKVmaxzuMwL0GQgnJuM4f2
Bdce2pWlpbB1Yl6MAikgJgZmGgMN427kOkClWKsFAoGBAKDCgjHhzvVI+CFUTAGA
e8gXOEGzMSE8THtLzJ6kzt6uO47rbnCHwXkyS5NgFiulclxPTCnosFMSwq2goexo
M1AVpj/fuPkb93AgEDdD2muEnJNc7z4/gTZtYYKVXhZYrIA5QsjQwB9C5LVa9U5p
Fsh6oISfVPt72Aukx6HvizUL
-----END PRIVATE KEY-----
`,
};

// Inicializar Firebase Admin con credenciales viejas
const oldApp = admin.initializeApp({
  credential: admin.credential.cert(oldServiceAccount as admin.ServiceAccount)
}, 'backup-v2-app');

const db = admin.firestore(oldApp);

// Lista de colecciones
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
  error?: string;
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
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : String(error)
    };
  }
}

async function main() {
  console.log('🚀 Iniciando backup de access-matrix-v2...');
  console.log(`📅 Fecha: ${new Date().toLocaleString('es-PE')}`);
  console.log(`🔥 Proyecto: ${oldServiceAccount.projectId}`);
  console.log(`⚠️  NOTA: Este proyecto tiene quota exceeded, haremos backup de lo que podamos\n`);
  
  const backupDir = path.join(process.cwd(), 'backups', `firestore-v2-${Date.now()}`);
  
  // Crear directorio de backup
  if (!fs.existsSync(backupDir)) {
    fs.mkdirSync(backupDir, { recursive: true });
    console.log(`📁 Directorio creado: ${backupDir}\n`);
  }
  
  const allBackups: BackupData[] = [];
  let totalDocuments = 0;
  let successCount = 0;
  let errorCount = 0;
  
  // Exportar cada colección
  for (const collectionName of COLLECTIONS) {
    const backup = await backupCollection(collectionName);
    allBackups.push(backup);
    
    if (backup.error) {
      errorCount++;
    } else {
      successCount++;
      totalDocuments += backup.count;
    }
    
    // Guardar archivo individual por colección
    const filePath = path.join(backupDir, `${collectionName}.json`);
    fs.writeFileSync(filePath, JSON.stringify(backup, null, 2), 'utf-8');
    console.log(`💾 Guardado en: ${filePath}`);
    
    // Pausa más larga para evitar rate limiting
    await new Promise(resolve => setTimeout(resolve, 2000));
  }
  
  // Guardar archivo consolidado
  const consolidatedPath = path.join(backupDir, 'backup-completo.json');
  const consolidatedData = {
    metadata: {
      projectId: oldServiceAccount.projectId,
      timestamp: new Date().toISOString(),
      totalCollections: COLLECTIONS.length,
      totalDocuments,
      successCount,
      errorCount,
    },
    collections: allBackups
  };
  
  fs.writeFileSync(consolidatedPath, JSON.stringify(consolidatedData, null, 2), 'utf-8');
  
  // Resumen final
  console.log('\n' + '='.repeat(60));
  console.log('✅ BACKUP COMPLETADO');
  console.log('='.repeat(60));
  console.log(`📊 Total de colecciones: ${COLLECTIONS.length}`);
  console.log(`📊 Exitosas: ${successCount}`);
  console.log(`📊 Con errores: ${errorCount}`);
  console.log(`📊 Total de documentos: ${totalDocuments}`);
  console.log(`📁 Ubicación: ${backupDir}`);
  console.log('\n📋 Detalle por colección:');
  
  allBackups.forEach(backup => {
    const status = backup.error ? '❌ ERROR' : '✅';
    console.log(`   ${status} ${backup.collection}: ${backup.count} docs${backup.error ? ` (${backup.error})` : ''}`);
  });
  
  console.log('\n💾 Archivos generados:');
  console.log(`   - backup-completo.json`);
  COLLECTIONS.forEach(name => {
    console.log(`   - ${name}.json`);
  });
  
  console.log('\n' + '='.repeat(60));
  
  await oldApp.delete();
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Error fatal:', error);
  process.exit(1);
});
