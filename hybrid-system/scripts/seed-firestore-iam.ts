/**
 * SEED: Sistema IAM Completo en Firestore
 * 
 * Este script crea toda la estructura de permisos granulares en Firestore:
 * - Sistemas (AccessMatrix, Cortex XDR, etc.)
 * - Recursos por sistema
 * - 100+ Permisos granulares
 * - Perfiles predefinidos
 * 
 * USO:
 * npx tsx scripts/seed-firestore-iam.ts
 */

import { initializeApp, cert, getApps } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import * as dotenv from 'dotenv';

// Cargar variables de entorno
dotenv.config({ path: '.env.local' });

// Inicializar Firebase Admin
if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

const db = getFirestore();

// ==========================================
// DEFINICIÓN DE SISTEMAS
// ==========================================

const SYSTEMS = [
  {
    id: 'accessmatrix',
    code: 'accessmatrix',
    name: 'Access Matrix',
    description: 'Sistema central de gestión de accesos y permisos',
    isActive: true,
    icon: 'shield-check',
    color: '#3b82f6',
    order: 1,
  },
  {
    id: 'cortex-xdr',
    code: 'cortex-xdr',
    name: 'Cortex XDR',
    description: 'Sistema de detección y respuesta de endpoints',
    isActive: true,
    baseUrl: 'http://localhost:3001',
    icon: 'shield-alert',
    color: '#ef4444',
    order: 2,
  },
  {
    id: 'qualys',
    code: 'qualys',
    name: 'Qualys VMDR',
    description: 'Gestión de vulnerabilidades y detección',
    isActive: true,
    baseUrl: 'http://localhost:3002',
    icon: 'scan-search',
    color: '#10b981',
    order: 3,
  },
];

// ==========================================
// PERMISOS DE ACCESSMATRIX
// ==========================================

const ACCESS_MATRIX_PERMISSIONS = {
  // 1. USUARIOS
  usuarios: [
    { action: 'read_list', name: 'Ver listado de usuarios', category: 'read' },
    { action: 'read_detail', name: 'Ver detalle de usuario', category: 'read' },
    { action: 'search', name: 'Buscar usuarios', category: 'read' },
    { action: 'create', name: 'Crear usuario', category: 'write', isPrivileged: true },
    { action: 'update_basic_data', name: 'Actualizar datos básicos', category: 'write' },
    { action: 'update_job_role', name: 'Cambiar puesto de trabajo', category: 'write', isPrivileged: true },
    { action: 'update_status', name: 'Activar/Desactivar usuario', category: 'admin', isPrivileged: true },
    { action: 'delete', name: 'Eliminar usuario', category: 'admin', isPrivileged: true },
    { action: 'export', name: 'Exportar usuarios', category: 'read' },
    { action: 'view_login_history', name: 'Ver historial de accesos', category: 'read' },
    { action: 'view_assigned_access', name: 'Ver accesos asignados', category: 'read' },
    { action: 'view_effective_permissions', name: 'Ver permisos efectivos', category: 'read' },
  ],

  // 2. ROLES / PUESTOS
  roles: [
    { action: 'read_list', name: 'Ver listado de roles', category: 'read' },
    { action: 'read_detail', name: 'Ver detalle de rol', category: 'read' },
    { action: 'create', name: 'Crear rol', category: 'write', isPrivileged: true },
    { action: 'update', name: 'Actualizar rol', category: 'write', isPrivileged: true },
    { action: 'rename', name: 'Renombrar rol', category: 'write', isPrivileged: true },
    { action: 'delete', name: 'Eliminar rol', category: 'admin', isPrivileged: true },
    { action: 'assign_to_user', name: 'Asignar rol a usuario', category: 'write', isPrivileged: true },
    { action: 'remove_from_user', name: 'Remover rol de usuario', category: 'write', isPrivileged: true },
    { action: 'clone_role', name: 'Clonar rol', category: 'write' },
    { action: 'export', name: 'Exportar roles', category: 'read' },
  ],

  // 3. SISTEMAS
  sistemas: [
    { action: 'read_list', name: 'Ver listado de sistemas', category: 'read' },
    { action: 'read_detail', name: 'Ver detalle de sistema', category: 'read' },
    { action: 'register_system', name: 'Registrar nuevo sistema', category: 'admin', isPrivileged: true },
    { action: 'update_system', name: 'Actualizar sistema', category: 'admin', isPrivileged: true },
    { action: 'disable_system', name: 'Deshabilitar sistema', category: 'admin', isPrivileged: true },
    { action: 'enable_system', name: 'Habilitar sistema', category: 'admin', isPrivileged: true },
    { action: 'manage_integration', name: 'Gestionar integración', category: 'admin', isPrivileged: true },
    { action: 'export', name: 'Exportar sistemas', category: 'read' },
  ],

  // 4. PERFILES DE ACCESO
  perfiles: [
    { action: 'read_list', name: 'Ver listado de perfiles', category: 'read' },
    { action: 'read_detail', name: 'Ver detalle de perfil', category: 'read' },
    { action: 'create', name: 'Crear perfil', category: 'write', isPrivileged: true },
    { action: 'update', name: 'Actualizar perfil', category: 'write', isPrivileged: true },
    { action: 'rename', name: 'Renombrar perfil', category: 'write' },
    { action: 'delete', name: 'Eliminar perfil', category: 'admin', isPrivileged: true },
    { action: 'clone_profile', name: 'Clonar perfil', category: 'write' },
    { action: 'mark_as_default', name: 'Marcar como predeterminado', category: 'admin' },
    { action: 'mark_as_privileged', name: 'Marcar como privilegiado', category: 'admin', isPrivileged: true },
    { action: 'export', name: 'Exportar perfiles', category: 'read' },
  ],

  // 5. MATRIZ DE PERMISOS
  matriz: [
    { action: 'read', name: 'Ver matriz de permisos', category: 'read' },
    { action: 'read_resources', name: 'Ver recursos del sistema', category: 'read' },
    { action: 'add_resource', name: 'Agregar recurso', category: 'admin', isPrivileged: true },
    { action: 'remove_resource', name: 'Eliminar recurso', category: 'admin', isPrivileged: true },
    { action: 'add_action_to_resource', name: 'Agregar acción a recurso', category: 'admin', isPrivileged: true },
    { action: 'update_action_rule', name: 'Actualizar regla de acción', category: 'admin', isPrivileged: true },
    { action: 'remove_action_from_resource', name: 'Eliminar acción de recurso', category: 'admin', isPrivileged: true },
    { action: 'reset_profile_rules', name: 'Resetear reglas de perfil', category: 'admin', isPrivileged: true },
    { action: 'copy_rules_between_profiles', name: 'Copiar reglas entre perfiles', category: 'write' },
    { action: 'copy_rules_between_systems', name: 'Copiar reglas entre sistemas', category: 'write' },
  ],

  // 6. PLANTILLAS POR ROL
  plantillas: [
    { action: 'read', name: 'Ver plantillas', category: 'read' },
    { action: 'update', name: 'Actualizar plantilla', category: 'write', isPrivileged: true },
    { action: 'reset_to_default', name: 'Resetear a predeterminados', category: 'write' },
    { action: 'assign_profile_to_role', name: 'Asignar perfil a rol', category: 'write', isPrivileged: true },
    { action: 'remove_profile_from_role', name: 'Remover perfil de rol', category: 'write', isPrivileged: true },
    { action: 'copy_from_role', name: 'Copiar desde otro rol', category: 'write' },
    { action: 'view_role_preview', name: 'Vista previa de permisos', category: 'read' },
    { action: 'export', name: 'Exportar plantillas', category: 'read' },
  ],

  // 7. ACCESOS POR USUARIO
  useraccess: [
    { action: 'read_basic', name: 'Ver accesos básicos', category: 'read' },
    { action: 'read_full', name: 'Ver todos los accesos', category: 'read' },
    { action: 'grant_profile', name: 'Otorgar perfil', category: 'write', isPrivileged: true },
    { action: 'revoke_profile', name: 'Revocar perfil', category: 'write', isPrivileged: true },
    { action: 'apply_exception_permission', name: 'Aplicar excepción', category: 'admin', isPrivileged: true },
    { action: 'remove_exception_permission', name: 'Remover excepción', category: 'admin', isPrivileged: true },
    { action: 'view_history', name: 'Ver historial de cambios', category: 'read' },
    { action: 'export', name: 'Exportar accesos', category: 'read' },
  ],

  // 8. ACCESOS TEMPORALES
  temporales: [
    { action: 'read_active', name: 'Ver accesos activos', category: 'read' },
    { action: 'read_history', name: 'Ver historial', category: 'read' },
    { action: 'request', name: 'Solicitar acceso temporal', category: 'write' },
    { action: 'grant', name: 'Otorgar acceso temporal', category: 'admin', isPrivileged: true },
    { action: 'revoke', name: 'Revocar acceso temporal', category: 'admin', isPrivileged: true },
    { action: 'extend', name: 'Extender plazo', category: 'admin', isPrivileged: true },
    { action: 'approve', name: 'Aprobar solicitud', category: 'admin', isPrivileged: true },
    { action: 'reject', name: 'Rechazar solicitud', category: 'admin' },
    { action: 'bulk_revoke', name: 'Revocar múltiples', category: 'admin', isPrivileged: true },
    { action: 'export', name: 'Exportar temporales', category: 'read' },
  ],

  // 9. PARÁMETROS
  parametros: [
    { action: 'read', name: 'Ver parámetros', category: 'read' },
    { action: 'create', name: 'Crear parámetro', category: 'admin', isPrivileged: true },
    { action: 'update', name: 'Actualizar parámetro', category: 'admin', isPrivileged: true },
    { action: 'delete', name: 'Eliminar parámetro', category: 'admin', isPrivileged: true },
    { action: 'export', name: 'Exportar parámetros', category: 'read' },
  ],

  // 10. REPORTES
  reportes: [
    { action: 'view_summary', name: 'Ver reporte resumen', category: 'read' },
    { action: 'view_by_system', name: 'Ver por sistema', category: 'read' },
    { action: 'view_by_role', name: 'Ver por rol', category: 'read' },
    { action: 'view_by_user', name: 'Ver por usuario', category: 'read' },
    { action: 'export_summary', name: 'Exportar resumen', category: 'read' },
    { action: 'export_detailed', name: 'Exportar detallado', category: 'read' },
  ],

  // 11. AUDITORÍA
  auditoria: [
    { action: 'read_logs', name: 'Ver registros de auditoría', category: 'read' },
    { action: 'read_user_activity', name: 'Ver actividad de usuario', category: 'read' },
    { action: 'read_system_changes', name: 'Ver cambios del sistema', category: 'read' },
    { action: 'export', name: 'Exportar auditoría', category: 'read' },
  ],
};

// ==========================================
// FUNCIÓN PRINCIPAL
// ==========================================

async function seedFirestoreIAM() {
  console.log('🔥 Iniciando seed de IAM en Firestore...\n');

  try {
    // 1. CREAR SISTEMAS
    console.log('📦 Creando sistemas...');
    for (const system of SYSTEMS) {
      await db.collection('systems').doc(system.id).set({
        ...system,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      console.log(`  ✅ ${system.name}`);
    }

    // 2. CREAR RECURSOS Y PERMISOS DE ACCESSMATRIX
    console.log('\n📂 Creando recursos y permisos de AccessMatrix...');
    let totalPermissions = 0;

    for (const [resourceCode, permissions] of Object.entries(ACCESS_MATRIX_PERMISSIONS)) {
      // Crear recurso
      const resourceRef = db.collection('resources').doc();
      await resourceRef.set({
        systemId: 'accessmatrix',
        code: resourceCode,
        name: resourceCode.charAt(0).toUpperCase() + resourceCode.slice(1),
        order: totalPermissions,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      console.log(`  📁 ${resourceCode}`);

      // Crear permisos
      for (const perm of permissions) {
        const permissionCode = `accessmatrix.${resourceCode}.${perm.action}`;
        const permissionRef = db.collection('permissions').doc();
        
        await permissionRef.set({
          code: permissionCode,
          systemId: 'accessmatrix',
          resourceId: resourceRef.id,
          resource: resourceCode, // Código del recurso (ej: "users")
          name: perm.name,
          description: `Permite ${perm.name.toLowerCase()} en el recurso ${resourceCode}`,
          action: perm.action,
          category: perm.category,
          isPrivileged: perm.isPrivileged || false,
          isActive: true,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });

        totalPermissions++;
      }
    }

    console.log(`\n✅ Total: ${totalPermissions} permisos creados`);

    // 3. CREAR PERFILES PREDEFINIDOS
    console.log('\n🎭 Creando perfiles predefinidos...');
    await createDefaultProfiles();

    console.log('\n✅ Seed completado exitosamente!');
    console.log(`\n📊 Resumen:`);
    console.log(`   - Sistemas: ${SYSTEMS.length}`);
    console.log(`   - Recursos: ${Object.keys(ACCESS_MATRIX_PERMISSIONS).length}`);
    console.log(`   - Permisos: ${totalPermissions}`);
    console.log(`   - Perfiles: 4`);

  } catch (error) {
    console.error('❌ Error en seed:', error);
    throw error;
  }
}

// ==========================================
// CREAR PERFILES PREDEFINIDOS
// ==========================================

async function createDefaultProfiles() {
  const profiles = [
    {
      code: 'superadmin',
      name: 'Super Administrador',
      description: 'Acceso completo a todas las funciones',
      isPrivileged: true,
      isDefault: false,
      category: 'all',
    },
    {
      code: 'admin',
      name: 'Administrador',
      description: 'Gestión completa de usuarios, roles y accesos',
      isPrivileged: true,
      isDefault: false,
      category: ['read', 'write'],
    },
    {
      code: 'manager',
      name: 'Gerente',
      description: 'Aprobación de solicitudes y gestión de equipo',
      isPrivileged: false,
      isDefault: false,
      category: ['read'],
    },
    {
      code: 'analyst',
      name: 'Analista',
      description: 'Visualización de información y reportes',
      isPrivileged: false,
      isDefault: true,
      category: ['read'],
    },
  ];

  for (const profileData of profiles) {
    // Obtener permisos según categoría
    const permissionsQuery = db.collection('permissions')
      .where('systemId', '==', 'accessmatrix');

    let permissions;
    if (profileData.category === 'all') {
      permissions = await permissionsQuery.get();
    } else {
      permissions = await permissionsQuery
        .where('category', 'in', Array.isArray(profileData.category) ? profileData.category : [profileData.category])
        .get();
    }

    const permissionIds = permissions.docs.map(doc => doc.id);

    // Crear perfil
    await db.collection('accessProfiles').add({
      systemId: 'accessmatrix',
      code: profileData.code,
      name: profileData.name,
      description: profileData.description,
      permissionIds,
      isPrivileged: profileData.isPrivileged,
      isDefault: profileData.isDefault,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    console.log(`  ✅ ${profileData.name} (${permissionIds.length} permisos)`);
  }
}

// ==========================================
// EJECUTAR
// ==========================================

seedFirestoreIAM()
  .then(() => {
    console.log('\n🎉 Proceso finalizado');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n❌ Error fatal:', error);
    process.exit(1);
  });
