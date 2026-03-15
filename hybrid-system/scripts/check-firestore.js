/**
 * Script para verificar qué datos ya existen en Firestore
 */

const admin = require('firebase-admin');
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

// Inicializar Firebase Admin
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
  });
}

const db = admin.firestore();

async function checkFirestoreData() {
  try {
    console.log('🔍 Verificando datos en Firestore...\n');

    // 1. Verificar permissions
    console.log('1️⃣  PERMISSIONS (Niveles de Acceso)');
    const permSnapshot = await db.collection('permissions').get();
    console.log(`   Total: ${permSnapshot.size} permisos`);
    if (permSnapshot.size > 0) {
      console.log('   Permisos encontrados:');
      permSnapshot.docs.forEach(doc => {
        const data = doc.data();
        console.log(`     • ${data.code} - ${data.name}`);
      });
    }

    // 2. Verificar accessProfiles
    console.log('\n2️⃣  ACCESS PROFILES');
    const profileSnapshot = await db.collection('accessProfiles').get();
    console.log(`   Total: ${profileSnapshot.size} perfiles`);
    if (profileSnapshot.size > 0) {
      console.log('   Primeros 10 perfiles:');
      profileSnapshot.docs.slice(0, 10).forEach(doc => {
        const data = doc.data();
        console.log(`     • ${data.code || data.name} (${data.permissionIds?.length || 0} permisos)`);
      });
    }

    // 3. Verificar jobRoles
    console.log('\n3️⃣  JOB ROLES (Roles IAM)');
    const jobRolesSnapshot = await db.collection('jobRoles').get();
    console.log(`   Total: ${jobRolesSnapshot.size} roles`);
    if (jobRolesSnapshot.size > 0) {
      console.log('   Roles encontrados:');
      jobRolesSnapshot.docs.slice(0, 10).forEach(doc => {
        const data = doc.data();
        console.log(`     • ${data.code || data.name}`);
      });
    }

    // 4. Verificar categories (sistemas)
    console.log('\n4️⃣  CATEGORIES (Sistemas)');
    const categoriesSnapshot = await db.collection('categories').get();
    console.log(`   Total: ${categoriesSnapshot.size} sistemas`);
    if (categoriesSnapshot.size > 0) {
      console.log('   Sistemas encontrados:');
      categoriesSnapshot.docs.forEach(doc => {
        const data = doc.data();
        console.log(`     • ${data.name || data.code}`);
      });
    }

    // 5. Verificar roleSystemPermissions
    console.log('\n5️⃣  ROLE SYSTEM PERMISSIONS (Matriz)');
    const matrizSnapshot = await db.collection('roleSystemPermissions').get();
    console.log(`   Total: ${matrizSnapshot.size} permisos rol-sistema`);
    if (matrizSnapshot.size > 0) {
      console.log('   Primeros 5 registros:');
      matrizSnapshot.docs.slice(0, 5).forEach(doc => {
        const data = doc.data();
        console.log(`     • Rol: ${data.roleId}, Sistema: ${data.systemId}, Nivel: ${data.accessLevel}`);
      });
    }

    console.log('\n' + '='.repeat(60));
    console.log('✨ Revisión completada');
    console.log('='.repeat(60));

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

checkFirestoreData();
