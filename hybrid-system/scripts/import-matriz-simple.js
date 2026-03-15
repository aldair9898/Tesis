/**
 * Script para importar matriz de acceso del Excel a Firestore
 * Importa los niveles de acceso (SA, A, RW, R, AU, X) y crea accessProfiles
 */

const admin = require('firebase-admin');
const XLSX = require('xlsx');
const path = require('path');

// Credenciales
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

// Datos de tu matriz
const ACCESS_LEVELS = {
  'SA': 'Super Administrador',
  'A': 'Administrador',
  'RW': 'Lectura / Escritura',
  'R': 'Lectura',
  'AU': 'Auditor',
  'X': 'Sin acceso'
};

const ROLES_IAM = [
  'SEGURIDAD_GOBIERNO',
  'DESARROLLO_TI',
  'INFRAESTRUCTURA_TI',
  'DATA_ANALYTICS',
  'FINANZAS_RIESGO',
  'OPERACIONES_ATC',
  'COMERCIAL_MARKETING',
  'ADMINISTRATIVO',
  'ALTA_DIRECCION'
];

const SISTEMAS = [
  'AWS', 'Azure', 'Servidores', 'GitLab', 'Jenkins',
  'Power BI', 'Data Lake', 'CRM Wally', 'SAP', 'Slack', 'G-suit', 'Access Matrix'
];

const MATRIZ_DATA = {
  'SEGURIDAD_GOBIERNO': ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'SA'],
  'DESARROLLO_TI': ['RW', 'RW', 'R', 'RW', 'RW', 'R', 'R', 'X', 'RW', 'RW', 'R', 'A'],
  'INFRAESTRUCTURA_TI': ['A', 'A', 'A', 'R', 'R', 'RW', 'RW', 'RW', 'RW', 'RW', 'R', 'RW'],
  'DATA_ANALYTICS': ['R', 'R', 'RW', 'RW', 'RW', 'RW', 'RW', 'R', 'RW', 'RW', 'R', 'RW'],
  'FINANZAS_RIESGO': ['RW', 'RW', 'RW', 'RW', 'RW', 'R', 'R', 'R', 'RW', 'RW', 'R', 'R'],
  'OPERACIONES_ATC': ['RW', 'RW', 'RW', 'RW', 'RW', 'R', 'RW', 'RW', 'RW', 'RW', 'R', 'R'],
  'COMERCIAL_MARKETING': ['RW', 'RW', 'RW', 'RW', 'RW', 'R', 'RW', 'RW', 'RW', 'RW', 'R', 'R'],
  'ADMINISTRATIVO': ['RW', 'RW', 'RW', 'RW', 'RW', 'RW', 'RW', 'R', 'R', 'RW', 'R', 'R'],
  'ALTA_DIRECCION': ['R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'R', 'RW'],
};

async function importMatrix() {
  try {
    console.log('🚀 Iniciando importación de matriz...\n');

    // 1. Crear niveles de acceso como permissions
    console.log('🔧 1. Creando Niveles de Acceso...');
    const permisosMap = new Map();
    
    for (const [code, name] of Object.entries(ACCESS_LEVELS)) {
      const query = await db.collection('permissions')
        .where('code', '==', code)
        .limit(1)
        .get();

      let permisoId;
      if (query.empty) {
        const ref = await db.collection('permissions').add({
          code,
          name,
          description: `Nivel de acceso: ${name}`,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        permisoId = ref.id;
        console.log(`   ✅ ${code} - ${name}`);
      } else {
        permisoId = query.docs[0].id;
        console.log(`   ℹ️  ${code} ya existe`);
      }
      permisosMap.set(code, permisoId);
    }

    // 2. Obtener mapeos de roles y sistemas
    console.log('\n🔧 2. Obteniendo Roles IAM...');
    const rolesMap = new Map();
    
    for (const roleName of ROLES_IAM) {
      const query = await db.collection('jobRoles')
        .where('code', '==', roleName)
        .limit(1)
        .get();

      if (!query.empty) {
        rolesMap.set(roleName, query.docs[0].id);
        console.log(`   ✅ ${roleName}`);
      } else {
        console.log(`   ❌ ${roleName} NO encontrado`);
      }
    }

    console.log('\n🔧 3. Obteniendo Sistemas...');
    const sistemasMap = new Map();
    
    for (const sysName of SISTEMAS) {
      const query = await db.collection('categories')
        .where('name', '==', sysName)
        .limit(1)
        .get();

      if (!query.empty) {
        sistemasMap.set(sysName, query.docs[0].id);
        console.log(`   ✅ ${sysName}`);
      } else {
        console.log(`   ❌ ${sysName} NO encontrado`);
      }
    }

    // 3. Crear accessProfiles y roleSystemPermissions
    console.log('\n🔧 4. Importando Matriz de Acceso...');
    let profilesCreated = 0;
    let permissionsCreated = 0;

    for (const roleName of ROLES_IAM) {
      if (!rolesMap.has(roleName)) continue;
      
      const roleId = rolesMap.get(roleName);
      const accessLevels = MATRIZ_DATA[roleName];

      for (let i = 0; i < SISTEMAS.length; i++) {
        const systemName = SISTEMAS[i];
        const accessLevel = accessLevels[i];

        if (!sistemasMap.has(systemName) || !accessLevel || accessLevel === 'X') continue;

        const systemId = sistemasMap.get(systemName);

        // Crear accessProfile
        const profileCode = `${roleName}_${systemName}`.toLowerCase().replace(/\s+/g, '_');
        
        const profileQuery = await db.collection('accessProfiles')
          .where('code', '==', profileCode)
          .limit(1)
          .get();

        let profileId;
        if (profileQuery.empty) {
          const ref = await db.collection('accessProfiles').add({
            code: profileCode,
            name: `${roleName} - ${systemName}`,
            description: `Acceso ${ACCESS_LEVELS[accessLevel]} para ${roleName} en ${systemName}`,
            systemId,
            permissionIds: [permisosMap.get(accessLevel)],
            isActive: true,
            isPrivileged: ['SA', 'A'].includes(accessLevel),
            isDefault: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          profileId = ref.id;
          profilesCreated++;
        } else {
          profileId = profileQuery.docs[0].id;
        }

        // Crear roleSystemPermissions
        const permQuery = await db.collection('roleSystemPermissions')
          .where('roleId', '==', roleId)
          .where('systemId', '==', systemId)
          .limit(1)
          .get();

        if (permQuery.empty) {
          await db.collection('roleSystemPermissions').add({
            roleId,
            systemId,
            accessLevel,
            profileId,
            createdAt: new Date().toISOString(),
            createdBy: 'import-script',
          });
          permissionsCreated++;
        }
      }

      console.log(`   ✅ ${roleName}`);
    }

    console.log('\n✨ ¡Importación completada!\n');
    console.log(`📊 Resumen:`);
    console.log(`  • 6 Niveles de Acceso`);
    console.log(`  • ${profilesCreated} Access Profiles creados`);
    console.log(`  • ${permissionsCreated} roleSystemPermissions creados`);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }
}

importMatrix();
