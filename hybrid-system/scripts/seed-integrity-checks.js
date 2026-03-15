const admin = require('firebase-admin');
const path = require('path');

// Inicializar Firebase Admin
const serviceAccountPath = path.join(__dirname, '../firestore-key.json');

try {
  const serviceAccount = require(serviceAccountPath);
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
    databaseURL: 'https://your-project.firebaseio.com'
  });
} catch (error) {
  console.log('⚠️ Firebase Admin no configurado - usando emulador');
  process.env.FIREBASE_AUTH_EMULATOR_HOST = 'localhost:9099';
  process.env.FIRESTORE_EMULATOR_HOST = 'localhost:8080';
  admin.initializeApp({
    projectId: 'demo-project'
  });
}

const db = admin.firestore();

async function seedIntegrityChecks() {
  console.log('🌱 Sembrando datos de verificación de integridad...\n');

  const now = new Date();
  const checks = [
    {
      name: 'Database Integrity',
      status: 'valid',
      itemsChecked: 1250,
      itemsValid: 1248,
      itemsInvalid: 2,
      description: 'Verificación de integridad en base de datos principal',
      checkedAt: now,
      lastModifiedAt: now,
      result: 'PASS',
      severity: 'low',
      category: 'database'
    },
    {
      name: 'File System Check',
      status: 'valid',
      itemsChecked: 856,
      itemsValid: 856,
      itemsInvalid: 0,
      description: 'Verificación de archivos del sistema',
      checkedAt: new Date(now.getTime() - 300000),
      lastModifiedAt: new Date(now.getTime() - 300000),
      result: 'PASS',
      severity: 'low',
      category: 'filesystem'
    },
    {
      name: 'API Endpoints',
      status: 'valid',
      itemsChecked: 45,
      itemsValid: 45,
      itemsInvalid: 0,
      description: 'Verificación de endpoints API',
      checkedAt: new Date(now.getTime() - 600000),
      lastModifiedAt: new Date(now.getTime() - 600000),
      result: 'PASS',
      severity: 'low',
      category: 'api'
    },
    {
      name: 'Cache Consistency',
      status: 'invalid',
      itemsChecked: 230,
      itemsValid: 228,
      itemsInvalid: 2,
      description: 'Inconsistencias detectadas en cache',
      checkedAt: new Date(now.getTime() - 900000),
      lastModifiedAt: new Date(now.getTime() - 900000),
      result: 'FAIL',
      severity: 'medium',
      category: 'cache'
    },
    {
      name: 'Configuration Files',
      status: 'valid',
      itemsChecked: 12,
      itemsValid: 12,
      itemsInvalid: 0,
      description: 'Verificación de archivos de configuración',
      checkedAt: new Date(now.getTime() - 1200000),
      lastModifiedAt: new Date(now.getTime() - 1200000),
      result: 'PASS',
      severity: 'low',
      category: 'config'
    },
    {
      name: 'Security Certificates',
      status: 'valid',
      itemsChecked: 8,
      itemsValid: 8,
      itemsInvalid: 0,
      description: 'Verificación de certificados de seguridad',
      checkedAt: new Date(now.getTime() - 1500000),
      lastModifiedAt: new Date(now.getTime() - 1500000),
      result: 'PASS',
      severity: 'low',
      category: 'security'
    },
    {
      name: 'Database Transactions Log',
      status: 'valid',
      itemsChecked: 5430,
      itemsValid: 5428,
      itemsInvalid: 2,
      description: 'Verificación del log de transacciones',
      checkedAt: new Date(now.getTime() - 1800000),
      lastModifiedAt: new Date(now.getTime() - 1800000),
      result: 'PASS',
      severity: 'low',
      category: 'database'
    },
    {
      name: 'Backup Integrity',
      status: 'valid',
      itemsChecked: 3,
      itemsValid: 3,
      itemsInvalid: 0,
      description: 'Verificación de backups',
      checkedAt: new Date(now.getTime() - 2100000),
      lastModifiedAt: new Date(now.getTime() - 2100000),
      result: 'PASS',
      severity: 'low',
      category: 'backup'
    }
  ];

  for (const check of checks) {
    try {
      const docRef = db.collection('integrityChecks').doc();
      await docRef.set(check);
      console.log(`✅ Agregado: ${check.name} (${check.status})`);
    } catch (error) {
      console.error(`❌ Error agregando ${check.name}:`, error.message);
    }
  }

  console.log('\n✨ Datos de integridad sembrados exitosamente');
  process.exit(0);
}

seedIntegrityChecks().catch(error => {
  console.error('Error fatal:', error);
  process.exit(1);
});
