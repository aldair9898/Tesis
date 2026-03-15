/**
 * Script para crear los jobRoles (Roles IAM) de tu matriz de tesis
 */

const admin = require('firebase-admin');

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

if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

const ROLES = [
  { code: 'SEGURIDAD_GOBIERNO', name: 'Seguridad Gobierno', area: 'Seguridad', level: 'Senior' },
  { code: 'DESARROLLO_TI', name: 'Desarrollo TI', area: 'Tecnología', level: 'Mid' },
  { code: 'INFRAESTRUCTURA_TI', name: 'Infraestructura TI', area: 'Tecnología', level: 'Senior' },
  { code: 'DATA_ANALYTICS', name: 'Data Analytics', area: 'Analítica', level: 'Mid' },
  { code: 'FINANZAS_RIESGO', name: 'Finanzas Riesgo', area: 'Finanzas', level: 'Senior' },
  { code: 'OPERACIONES_ATC', name: 'Operaciones ATC', area: 'Operaciones', level: 'Senior' },
  { code: 'COMERCIAL_MARKETING', name: 'Comercial Marketing', area: 'Comercial', level: 'Mid' },
  { code: 'ADMINISTRATIVO', name: 'Administrativo', area: 'Administración', level: 'Junior' },
  { code: 'ALTA_DIRECCION', name: 'Alta Dirección', area: 'Dirección', level: 'Executive' },
];

const SISTEMAS = ['Gsuit', 'Access Matrix'];

async function createRoles() {
  try {
    console.log('🚀 Creando Roles IAM de tu matriz...\n');

    for (const role of ROLES) {
      const query = await db.collection('jobRoles')
        .where('code', '==', role.code)
        .limit(1)
        .get();

      if (query.empty) {
        const ref = await db.collection('jobRoles').add({
          code: role.code,
          name: role.name,
          description: `Rol IAM: ${role.name}`,
          area: role.area,
          level: role.level,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        console.log(`✅ Creado: ${role.name}`);
      } else {
        console.log(`ℹ️  Existe: ${role.name}`);
      }
    }

    // Crear sistemas faltantes
    console.log('\n🔧 Creando Sistemas faltantes...\n');
    for (const sistema of SISTEMAS) {
      const query = await db.collection('categories')
        .where('name', '==', sistema)
        .limit(1)
        .get();

      if (query.empty) {
        await db.collection('categories').add({
          name: sistema,
          code: sistema.toLowerCase().replace(/\s+/g, '_'),
          description: `Sistema ${sistema}`,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        console.log(`✅ Creado: ${sistema}`);
      } else {
        console.log(`ℹ️  Existe: ${sistema}`);
      }
    }

    console.log('\n✨ ¡Roles creados exitosamente!');
    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

createRoles();
