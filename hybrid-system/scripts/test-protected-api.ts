/**
 * Script para probar API routes protegidas con middleware
 */

const TEST_USER_ID = 'LtwdV0VnNJS9y2wWwfN6aQqd7U63';
const BASE_URL = 'http://localhost:3000';

async function testGetUsers() {
  console.log('\n🧪 Test 1: GET /api/demo/users (READ_LIST - REVOCADO)');
  console.log('─'.repeat(60));

  try {
    const response = await fetch(`${BASE_URL}/api/demo/users?userId=${TEST_USER_ID}`);
    const data = await response.json();

    if (response.status === 403) {
      console.log('✅ Correctamente bloqueado (403 Forbidden)');
      console.log(`   Error: ${data.message}`);
      console.log(`   Permission: ${data.permissionCode}`);
      return true;
    } else {
      console.log(`❌ Esperaba 403, recibió ${response.status}`);
      return false;
    }
  } catch (error) {
    console.error('❌ Error:', error);
    return false;
  }
}

async function testCreateUser() {
  console.log('\n🧪 Test 2: POST /api/demo/users (CREATE - NO TIENE)');
  console.log('─'.repeat(60));

  try {
    const response = await fetch(`${BASE_URL}/api/demo/users?userId=${TEST_USER_ID}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Test User', role: 'Analyst' }),
    });
    const data = await response.json();

    if (response.status === 403) {
      console.log('✅ Correctamente bloqueado (403 Forbidden)');
      console.log(`   Error: ${data.message}`);
      console.log(`   Permission: ${data.permissionCode}`);
      return true;
    } else {
      console.log(`❌ Esperaba 403, recibió ${response.status}`);
      return false;
    }
  } catch (error) {
    console.error('❌ Error:', error);
    return false;
  }
}

async function testDeleteUser() {
  console.log('\n🧪 Test 3: DELETE /api/demo/users (DELETE - GRANT TEMPORAL)');
  console.log('─'.repeat(60));

  try {
    const response = await fetch(
      `${BASE_URL}/api/demo/users?userId=${TEST_USER_ID}&targetUserId=123`,
      { method: 'DELETE' }
    );
    const data = await response.json();

    if (response.status === 200) {
      console.log('✅ Permiso concedido correctamente (200 OK)');
      console.log(`   Success: ${data.success}`);
      console.log(`   Message: ${data.message}`);
      return true;
    } else {
      console.log(`❌ Esperaba 200, recibió ${response.status}`);
      console.log(`   Response:`, data);
      return false;
    }
  } catch (error) {
    console.error('❌ Error:', error);
    return false;
  }
}

async function runProtectedApiTests() {
  console.log('🚀 Iniciando pruebas de API Routes Protegidas\n');
  console.log(`👤 Usuario: ${TEST_USER_ID}`);
  console.log(`🎭 Rol: Analista SOC L1`);
  console.log(`🔧 Overrides:`);
  console.log(`   - GRANT temporal: accessmatrix.usuarios.delete (expira en 1h)`);
  console.log(`   - REVOKE: accessmatrix.usuarios.read_list`);

  let passed = 0;
  const total = 3;

  if (await testGetUsers()) passed++;
  if (await testCreateUser()) passed++;
  if (await testDeleteUser()) passed++;

  console.log('\n' + '='.repeat(60));
  console.log(`📊 Resultados: ${passed}/${total} pruebas pasaron`);
  console.log('='.repeat(60));

  if (passed === total) {
    console.log('\n✅ Middleware de protección funcionando correctamente!');
    console.log('\n🎯 Validaciones exitosas:');
    console.log('   ✅ Bloquea permisos revocados (REVOKE)');
    console.log('   ✅ Bloquea permisos no asignados');
    console.log('   ✅ Permite permisos otorgados temporalmente (GRANT)');
  } else {
    console.log(`\n⚠️  ${total - passed} prueba(s) fallaron`);
  }
}

runProtectedApiTests().catch(console.error);
