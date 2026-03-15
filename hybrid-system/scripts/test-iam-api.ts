/**
 * Script de prueba para las APIs de IAM
 * Requiere que el servidor Next.js esté corriendo en http://localhost:3000
 */

const TEST_USER_ID = 'LtwdV0VnNJS9y2wWwfN6aQqd7U63';
const BASE_URL = 'http://localhost:3000';

async function testEffectivePermissions() {
  console.log('🧪 Test 1: Effective Permissions');
  console.log('─'.repeat(60));

  const url = `${BASE_URL}/api/iam/effective-permissions?userId=${TEST_USER_ID}&systemId=accessmatrix`;
  console.log(`GET ${url}\n`);

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (response.ok) {
      console.log('✅ Status:', response.status);
      console.log('📊 Resumen:', data.summary);
      console.log('🎭 JobRole:', data.jobRoleId);
      console.log(`📋 Permisos (mostrando primeros 5 de ${data.permissions.length}):`);
      data.permissions.slice(0, 5).forEach((p: any) => {
        console.log(`   - ${p.code} (${p.action})`);
      });
    } else {
      console.log('❌ Error:', response.status);
      console.log('📄 Response:', data);
    }
  } catch (error) {
    console.error('❌ Error de conexión:', error);
    console.log('⚠️  Asegúrate de que el servidor Next.js esté corriendo (npm run dev)');
  }

  console.log('\n');
}

async function testCheckPermission() {
  console.log('🧪 Test 2: Check Permission (permitido)');
  console.log('─'.repeat(60));

  const permissionCode = 'accessmatrix.usuarios.read_list';
  const url = `${BASE_URL}/api/iam/check-permission?userId=${TEST_USER_ID}&permissionCode=${permissionCode}`;
  console.log(`GET ${url}\n`);

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (response.ok) {
      console.log('✅ Status:', response.status);
      console.log('🔐 Allowed:', data.allowed);
      console.log('📌 Source:', data.source);
      console.log('📄 Details:', JSON.stringify(data.details, null, 2));
    } else {
      console.log('❌ Error:', response.status);
      console.log('📄 Response:', data);
    }
  } catch (error) {
    console.error('❌ Error de conexión:', error);
  }

  console.log('\n');
}

async function testCheckPermissionDenied() {
  console.log('🧪 Test 3: Check Permission (denegado)');
  console.log('─'.repeat(60));

  // Los Analistas NO tienen permisos de delete
  const permissionCode = 'accessmatrix.usuarios.delete';
  const url = `${BASE_URL}/api/iam/check-permission?userId=${TEST_USER_ID}&permissionCode=${permissionCode}`;
  console.log(`GET ${url}\n`);

  try {
    const response = await fetch(url);
    const data = await response.json();

    if (response.ok) {
      console.log('✅ Status:', response.status);
      console.log('🔐 Allowed:', data.allowed);
      console.log('📌 Source:', data.source);
      console.log('📄 Details:', JSON.stringify(data.details, null, 2));
    } else {
      console.log('❌ Error:', response.status);
      console.log('📄 Response:', data);
    }
  } catch (error) {
    console.error('❌ Error de conexión:', error);
  }

  console.log('\n');
}

async function runTests() {
  console.log('🚀 Iniciando pruebas de IAM APIs\n');
  console.log(`👤 Usuario de prueba: ${TEST_USER_ID}`);
  console.log(`🎭 Rol: Analista SOC L1 (40 permisos)\n`);

  await testEffectivePermissions();
  await testCheckPermission();
  await testCheckPermissionDenied();

  console.log('✅ Pruebas completadas!');
}

runTests().catch(console.error);
