/**
 * Script para limpiar sistemas duplicados en Firestore
 * Consolida G-suit/Gsuit y Acces Matrix/Access Matrix
 */

const admin = require('firebase-admin');
const path = require('path');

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
-----END PRIVATE KEY-----`,
};

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

async function cleanupDuplicates() {
  try {
    console.log('🧹 Limpiando sistemas duplicados...\n');

    // Mapeo de duplicados: [viejo, nuevo]
    const duplicados = [
      { old: 'Gsuit', new: 'G-suit' },
      { old: 'Acces Matrix', new: 'Access Matrix' }
    ];

    for (const { old, new: newName } of duplicados) {
      console.log(`\n📌 Procesando: "${old}" → "${newName}"`);

      // 1. Encontrar el documento viejo
      const oldQuery = await db.collection('categories')
        .where('name', '==', old)
        .limit(1)
        .get();

      // 2. Encontrar el documento nuevo
      const newQuery = await db.collection('categories')
        .where('name', '==', newName)
        .limit(1)
        .get();

      if (oldQuery.empty) {
        console.log(`   ℹ️  No existe "${old}", omitiendo`);
        continue;
      }

      if (newQuery.empty) {
        console.log(`   ⚠️  No existe "${newName}", renombrando en su lugar`);
        const oldId = oldQuery.docs[0].id;
        await db.collection('categories').doc(oldId).update({
          name: newName,
          updatedAt: new Date().toISOString(),
        });
        console.log(`   ✅ Renombrado "${old}" → "${newName}"`);
        continue;
      }

      // Ambos existen: consolidar
      const oldId = oldQuery.docs[0].id;
      const newId = newQuery.docs[0].id;

      console.log(`   🔄 Encontrados ambos, consolidando...`);
      console.log(`      Viejo ID: ${oldId}`);
      console.log(`      Nuevo ID: ${newId}`);

      // Actualizar referencias de roleSystemPermissions
      const rolePermsQuery = await db.collection('roleSystemPermissions')
        .where('categoryId', '==', oldId)
        .get();

      if (!rolePermsQuery.empty) {
        console.log(`   🔗 Actualizando ${rolePermsQuery.size} roleSystemPermissions...`);
        const batch = db.batch();
        rolePermsQuery.docs.forEach(doc => {
          batch.update(doc.ref, { categoryId: newId });
        });
        await batch.commit();
      }

      // Eliminar documento viejo
      await db.collection('categories').doc(oldId).delete();
      console.log(`   ✅ Eliminado "${old}" (${oldId})`);
    }

    console.log('\n✨ ¡Limpieza completada!\n');

  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

cleanupDuplicates();
