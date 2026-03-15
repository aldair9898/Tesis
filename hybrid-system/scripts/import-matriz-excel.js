/**
 * Script para importar matriz de acceso del Excel a Firestore
 * Estructura del Excel:
 * - Fila 1: Headers (Rol IAM, AWS, Azure, Servidores, ...)
 * - Filas 2+: Datos de roles y sus permisos por sistema
 * 
 * Crea:
 * 1. permissions - Los niveles de acceso predeterminados (A, RW, R, SA, AU)
 * 2. accessProfiles - Grupos de permisos por rol-sistema
 * 3. roleSystemPermissions - Matriz de acceso (rol-sistema-nivel)
 * 
 * NOTA: Los jobRoles y categories deben existir previamente
 */

const admin = require('firebase-admin');
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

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
    credential: admin.credential.cert(serviceAccount),
  });
}

const db = admin.firestore();

// Mapeo de niveles de acceso (estos son los permisos predeterminados)
const ACCESS_LEVELS = {
  'SA': 'Super Administrador',
  'A': 'Administrador',
  'RW': 'Lectura / Escritura',
  'R': 'Lectura',
  'AU': 'Auditor',
  'X': 'Sin acceso'
};

const SISTEMAS = [
  'AWS', 'Azure', 'Servidores', 'GitLab', 'Jenkins',
  'Power BI', 'Data Lake', 'CRM Wally', 'SAP', 'Slack', 'Gsuit', 'Access Matrix'
];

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

async function importMatrizExcel() {
  try {
    console.log('📂 Leyendo archivo Excel...');
    const filePath = path.join(__dirname, '../../Matriz_Roles_Permisos_IAM.xlsx');
    
    if (!fs.existsSync(filePath)) {
      console.error('❌ Archivo Excel no encontrado en:', filePath);
      process.exit(1);
    }

    const workbook = XLSX.readFile(filePath);
    const worksheet = workbook.Sheets['Matriz IAM'];
    
    if (!worksheet) {
      console.error('❌ Hoja "Matriz IAM" no encontrada en el Excel');
      process.exit(1);
    }

    // Convertir sheet a datos
    const rawData = XLSX.utils.sheet_to_json(worksheet, { defval: '' });
    
    if (rawData.length < 2) {
      console.error('❌ El Excel no tiene suficientes filas');
      process.exit(1);
    }

    console.log('✅ Archivo leído correctamente');
    console.log(`📊 Encontrados ${ROLES_IAM.length} roles IAM y ${SISTEMAS.length} sistemas\n`);

    // 1. Crear/Actualizar Permisos (niveles de acceso predeterminados)
    console.log('🔧 1. Importando Niveles de Acceso...');
    const permisosMap = new Map();
    
    for (const [code, description] of Object.entries(ACCESS_LEVELS)) {
      const permQuery = await db.collection('permissions')
        .where('code', '==', code)
        .limit(1)
        .get();

      let permisoId;
      if (permQuery.empty) {
        const ref = await db.collection('permissions').add({
          code: code,
          name: description,
          description: `Nivel de acceso: ${description}`,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
        permisoId = ref.id;
        console.log(`   ✅ Permiso creado: ${code} - ${description}`);
      } else {
        permisoId = permQuery.docs[0].id;
        console.log(`   ℹ️  Permiso ya existe: ${code}`);
      }
      
      permisosMap.set(code, permisoId);
    }

    // 2. Obtener mapeos de roles y sistemas existentes
    console.log('\n🔧 2. Obteniendo Roles IAM existentes...');
    const rolesMap = new Map();
    
    for (const rolName of ROLES_IAM) {
      const rolesQuery = await db.collection('jobRoles')
        .where('code', '==', rolName)
        .limit(1)
        .get();

      if (!rolesQuery.empty) {
        const roleId = rolesQuery.docs[0].id;
        rolesMap.set(rolName, roleId);
        console.log(`   ✅ Rol encontrado: ${rolName}`);
      } else {
        console.log(`   ⚠️  Rol NO encontrado: ${rolName} (debe crearse manualmente)`);
      }
    }

    console.log('\n🔧 3. Obteniendo Sistemas existentes...');
    const sistemasMap = new Map();
    
    for (const sistemaName of SISTEMAS) {
      const sistemasQuery = await db.collection('categories')
        .where('name', '==', sistemaName)
        .limit(1)
        .get();

      if (!sistemasQuery.empty) {
        const sistemaId = sistemasQuery.docs[0].id;
        sistemasMap.set(sistemaName, sistemaId);
        console.log(`   ✅ Sistema encontrado: ${sistemaName}`);
      } else {
        console.log(`   ⚠️  Sistema NO encontrado: ${sistemaName}`);
      }
    }

    // 3. Crear/Actualizar Access Profiles y roleSystemPermissions
    console.log('\n🔧 4. Importando Matriz de Acceso...');
    let profilesCreated = 0;
    let permissionsUpdated = 0;
    
    for (let rowIdx = 1; rowIdx < rawData.length; rowIdx++) {
      const row = rawData[rowIdx];
      const rolName = row[0];
      
      if (!ROLES_IAM.includes(rolName) || !rolesMap.has(rolName)) continue;
      
      const roleId = rolesMap.get(rolName);

      // Procesar cada sistema
      for (let colIdx = 1; colIdx < SISTEMAS.length + 1; colIdx++) {
        const sistemaName = SISTEMAS[colIdx - 1];
        
        if (!sistemasMap.has(sistemaName)) continue;
        
        const sistemaId = sistemasMap.get(sistemaName);
        const accessLevel = row[colIdx] || 'X';

        // Crear/Actualizar Access Profile para esta combinación rol-sistema
        const profileCode = `${rolName}_${sistemaName}`.toLowerCase().replace(/\s+/g, '_');
        
        const profileQuery = await db.collection('accessProfiles')
          .where('code', '==', profileCode)
          .limit(1)
          .get();

        let profileId;
        const profilePermissions = accessLevel !== 'X' ? [permisosMap.get(accessLevel)] : [];
        
        if (profileQuery.empty) {
          const ref = await db.collection('accessProfiles').add({
            code: profileCode,
            name: `${rolName} en ${sistemaName}`,
            description: `Acceso ${ACCESS_LEVELS[accessLevel]} para ${rolName} en ${sistemaName}`,
            systemId: sistemaId,
            permissionIds: profilePermissions,
            isActive: accessLevel !== 'X',
            isPrivileged: ['SA', 'A'].includes(accessLevel),
            isDefault: false,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          profileId = ref.id;
          profilesCreated++;
        } else {
          profileId = profileQuery.docs[0].id;
          await db.collection('accessProfiles').doc(profileId).update({
            permissionIds: profilePermissions,
            isActive: accessLevel !== 'X',
            isPrivileged: ['SA', 'A'].includes(accessLevel),
            updatedAt: new Date().toISOString(),
          });
        }

        // Crear/Actualizar roleSystemPermissions
        const permissionQuery = await db.collection('roleSystemPermissions')
          .where('roleId', '==', roleId)
          .where('systemId', '==', sistemaId)
          .limit(1)
          .get();

        if (permissionQuery.empty && accessLevel !== 'X') {
          await db.collection('roleSystemPermissions').add({
            roleId,
            systemId,
            accessLevel,
            profileId,
            createdAt: new Date().toISOString(),
            createdBy: 'import-script',
          });
          permissionsUpdated++;
        } else if (!permissionQuery.empty) {
          await db.collection('roleSystemPermissions')
            .doc(permissionQuery.docs[0].id)
            .update({
              accessLevel,
              profileId,
              updatedAt: new Date().toISOString(),
            });
          permissionsUpdated++;
        }
      }
    }

    console.log('\n✨ ¡Importación completada exitosamente!');
    console.log(`
📊 Resumen:
  • 6 Niveles de Acceso (SA, A, RW, R, AU, X)
  • ${profilesCreated} Access Profiles creados
  • ${permissionsUpdated} Permisos de rol-sistema actualizados
    `);

    process.exit(0);
  } catch (error) {
    console.error('❌ Error durante la importación:', error);
    process.exit(1);
  }
}

// Ejecutar
importMatrizExcel();
