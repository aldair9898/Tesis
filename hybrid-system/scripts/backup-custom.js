#!/usr/bin/env node

/**
 * Script para hacer backup de Firestore con nombre personalizado
 * Uso: node scripts/backup-custom.js "nombre-del-backup"
 */

const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

// Configuración de Firebase Admin
const serviceAccount = require('../backups/firestore-config.json');

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

// Nombre del backup desde argumentos
const backupName = process.argv[2] || `backup-${new Date().toISOString().split('T')[0]}`;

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
  console.log(`\n🚀 Iniciando backup: "${backupName}"`);
  console.log(`📁 Ubicación: ${backupDir}\n`);
  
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
    duration: `${(Date.now() - startTime) / 1000}s`,
    totalCollections: COLLECTIONS.length,
    collections: results,
    totalDocuments: results.reduce((sum, r) => sum + (r.count || 0), 0)
  };
  
  const summaryPath = path.join(backupDir, 'backup-summary.json');
  fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2));
  
  console.log(`\n${'='.repeat(60)}`);
  console.log(`✅ BACKUP COMPLETADO`);
  console.log(`${'='.repeat(60)}`);
  console.log(`📁 Nombre: ${backupName}`);
  console.log(`📊 Total documentos: ${summary.totalDocuments}`);
  console.log(`⏱️  Tiempo: ${summary.duration}`);
  console.log(`📝 Resumen: ${summaryPath}`);
  console.log(`${'='.repeat(60)}\n`);
  
  process.exit(0);
}

main().catch(error => {
  console.error('❌ Error durante el backup:', error);
  process.exit(1);
});
