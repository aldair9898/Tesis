#!/usr/bin/env node

/**
 * Script para hacer backup de Firestore con nombre personalizado
 * Usa Firebase Admin SDK
 */

const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Credenciales del proyecto access-matrix-v2
const serviceAccount = {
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

// Nombre del backup desde argumentos
const backupName = process.argv[2] || `backup-${new Date().toISOString().split('T')[0]}`;

// Inicializar Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

// Crear directorio de backup si no existe
const backupDir = path.join(__dirname, '..', 'backups', backupName);
if (!fs.existsSync(backupDir)) {
  fs.mkdirSync(backupDir, { recursive: true });
}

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

async function backupCollection(collectionName) {
  console.log(`\n📦 Exportando colección: ${collectionName}`);
  
  try {
    const snapshot = await db.collection(collectionName).get();
    const documents = [];
    
    for (const doc of snapshot.docs) {
      documents.push({
        id: doc.id,
        ...doc.data()
      });
    }
    
    // Guardar en archivo JSON
    const filePath = path.join(backupDir, `${collectionName}.json`);
    fs.writeFileSync(filePath, JSON.stringify(documents, null, 2));
    
    console.log(`✅ ${collectionName}: ${documents.length} documentos exportados`);
    
    return {
      collection: collectionName,
      count: documents.length,
      path: filePath
    };
  } catch (error) {
    console.error(`❌ Error en ${collectionName}:`, error.message);
    return {
      collection: collectionName,
      count: 0,
      error: error.message
    };
  }
}

async function main() {
  console.log(`\n${'='.repeat(70)}`);
  console.log(`🚀 INICIANDO BACKUP DE FIRESTORE`);
  console.log(`${'='.repeat(70)}`);
  console.log(`📁 Nombre: "${backupName}"`);
  console.log(`📂 Ubicación: ${backupDir}`);
  console.log(`⏱️  Hora: ${new Date().toLocaleString('es-ES')}`);
  console.log(`${'='.repeat(70)}\n`);
  
  const startTime = Date.now();
  const results = [];
  
  for (const collection of COLLECTIONS) {
    const result = await backupCollection(collection);
    results.push(result);
  }
  
  // Crear archivo de resumen
  const summary = {
    backupName,
    timestamp: new Date().toISOString(),
    durationSeconds: ((Date.now() - startTime) / 1000).toFixed(2),
    totalCollections: COLLECTIONS.length,
    collections: results,
    totalDocuments: results.reduce((sum, r) => sum + (r.count || 0), 0)
  };
  
  const summaryPath = path.join(backupDir, 'BACKUP-SUMMARY.json');
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  
  console.log(`\n${'='.repeat(70)}`);
  console.log(`✅ BACKUP COMPLETADO CON ÉXITO`);
  console.log(`${'='.repeat(70)}`);
  console.log(`📁 Nombre del Backup: "${backupName}"`);
  console.log(`📊 Total documentos: ${summary.totalDocuments}`);
  console.log(`📦 Colecciones: ${summary.totalCollections}`);
  console.log(`⏱️  Tiempo total: ${summary.durationSeconds}s`);
  console.log(`📂 Ubicación: ${backupDir}`);
  console.log(`📝 Resumen: ${summaryPath}`);
  console.log(`${'='.repeat(70)}\n`);
  
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Error durante el backup:', error);
  process.exit(1);
});
