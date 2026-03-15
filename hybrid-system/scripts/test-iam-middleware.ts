/**
 * Script para probar el middleware de permisos
 * Valida que checkPermission funcione correctamente con overrides
 */

const TEST_USER_ID = 'LtwdV0VnNJS9y2wWwfN6aQqd7U63';
const BASE_URL = 'http://localhost:3000';

interface TestCase {
  name: string;
  permissionCode: string;
  expectedAllowed: boolean;
  expectedSource: string;
}

const testCases: TestCase[] = [
  {
    name: 'Permiso base del rol (READ_DETAIL)',
    permissionCode: 'accessmatrix.usuarios.read_detail',
    expectedAllowed: true,
    expectedSource: 'role',
  },
  {
    name: 'Permiso GRANT temporal (DELETE)',
    permissionCode: 'accessmatrix.usuarios.delete',
    expectedAllowed: true,
    expectedSource: 'temporary',
  },
  {
    name: 'Permiso REVOKE (READ_LIST)',
    permissionCode: 'accessmatrix.usuarios.read_list',
    expectedAllowed: false,
    expectedSource: 'revoke',
  },
  {
    name: 'Permiso no asignado (CREATE)',
    permissionCode: 'accessmatrix.usuarios.create',
    expectedAllowed: false,
    expectedSource: 'role',
  },
];

async function testPermission(testCase: TestCase) {
  console.log(`\n🧪 ${testCase.name}`);
  console.log('─'.repeat(60));

  const url = `${BASE_URL}/api/iam/check-permission?userId=${TEST_USER_ID}&permissionCode=${testCase.permissionCode}`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      console.log(`❌ Error HTTP: ${response.status}`);
      return false;
    }

    const passed =
      data.allowed === testCase.expectedAllowed &&
      data.source === testCase.expectedSource;

    if (passed) {
      console.log(`✅ PASS`);
      console.log(`   Allowed: ${data.allowed} (esperado: ${testCase.expectedAllowed})`);
      console.log(`   Source: ${data.source} (esperado: ${testCase.expectedSource})`);
      
      if (data.isTemporary) {
        console.log(`   ⏰ Expira: ${data.expiresAt}`);
      }
    } else {
      console.log(`❌ FAIL`);
      console.log(`   Allowed: ${data.allowed} (esperado: ${testCase.expectedAllowed})`);
      console.log(`   Source: ${data.source} (esperado: ${testCase.expectedSource})`);
    }

    return passed;
  } catch (error) {
    console.error(`❌ Error de conexión:`, error);
    console.log('⚠️  Asegúrate de que el servidor Next.js esté corriendo (npm run dev)');
    return false;
  }
}

async function testEffectivePermissions() {
  console.log(`\n📊 Test: Effective Permissions con Overrides`);
  console.log('─'.repeat(60));

  const url = `${BASE_URL}/api/iam/effective-permissions?userId=${TEST_USER_ID}&systemId=accessmatrix`;

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (!response.ok) {
      console.log(`❌ Error HTTP: ${response.status}`);
      return false;
    }

    console.log(`✅ Status: 200`);
    console.log(`📊 Resumen:`);
    console.log(`   Permisos base: ${data.summary.basePermissions}`);
    console.log(`   Permisos finales: ${data.summary.finalPermissions}`);
    console.log(`   Overrides aplicados: ${data.summary.overridesApplied}`);

    // Verificar que DELETE está incluido (GRANT)
    const hasDelete = data.permissions.some(
      (p: any) => p.code === 'accessmatrix.usuarios.delete'
    );
    
    // Verificar que READ_LIST NO está incluido (REVOKE)
    const hasReadList = data.permissions.some(
      (p: any) => p.code === 'accessmatrix.usuarios.read_list'
    );

    console.log(`\n🔍 Validaciones:`);
    console.log(`   ${hasDelete ? '✅' : '❌'} DELETE agregado por GRANT`);
    console.log(`   ${!hasReadList ? '✅' : '❌'} READ_LIST removido por REVOKE`);

    if (data.overrides && data.overrides.length > 0) {
      console.log(`\n📋 Overrides activos:`);
      data.overrides.forEach((override: any) => {
        console.log(`   - ${override.permissionCode} (${override.type})`);
        if (override.isTemporary) {
          console.log(`     ⏰ Expira: ${override.expiresAt}`);
        }
      });
    }

    return hasDelete && !hasReadList;
  } catch (error) {
    console.error(`❌ Error:`, error);
    return false;
  }
}

async function runMiddlewareTests() {
  console.log('🚀 Iniciando pruebas de Middleware IAM\n');
  console.log(`👤 Usuario: ${TEST_USER_ID}`);
  console.log(`🎭 Rol base: Analista SOC L1`);
  console.log(`🔧 Overrides activos: GRANT (delete) + REVOKE (read_list)\n`);

  let passedTests = 0;
  let totalTests = testCases.length + 1; // +1 for effective permissions

  // Test individual permissions
  for (const testCase of testCases) {
    const passed = await testPermission(testCase);
    if (passed) passedTests++;
  }

  // Test effective permissions
  const effectivePassed = await testEffectivePermissions();
  if (effectivePassed) passedTests++;

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log(`📊 Resultados: ${passedTests}/${totalTests} pruebas pasaron`);
  console.log('='.repeat(60));

  if (passedTests === totalTests) {
    console.log('✅ Todas las pruebas pasaron correctamente!');
    console.log('\n🎉 El middleware IAM funciona perfectamente con:');
    console.log('   ✅ Permisos base del rol');
    console.log('   ✅ Overrides GRANT temporales');
    console.log('   ✅ Overrides REVOKE permanentes');
  } else {
    console.log(`⚠️  ${totalTests - passedTests} prueba(s) fallaron`);
  }
}

runMiddlewareTests().catch(console.error);
