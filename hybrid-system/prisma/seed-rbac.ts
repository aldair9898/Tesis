/**
 * SEED: Permisos iniciales del sistema AccessMatrix
 * 
 * Este archivo crea todos los permisos granulares para el sistema de gestión de accesos
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// ==========================================
// DEFINICIÓN DE PERMISOS POR RECURSO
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
    { action: 'manage_integration', name: 'Gestionar integración (URLs, tokens)', category: 'admin', isPrivileged: true },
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
    { action: 'reset_to_default', name: 'Resetear a valores predeterminados', category: 'write' },
    { action: 'assign_profile_to_role', name: 'Asignar perfil a rol', category: 'write', isPrivileged: true },
    { action: 'remove_profile_from_role', name: 'Remover perfil de rol', category: 'write', isPrivileged: true },
    { action: 'copy_from_role', name: 'Copiar desde otro rol', category: 'write' },
    { action: 'view_role_preview', name: 'Vista previa de permisos del rol', category: 'read' },
    { action: 'export', name: 'Exportar plantillas', category: 'read' },
  ],

  // 7. ACCESOS POR USUARIO
  useraccess: [
    { action: 'read_basic', name: 'Ver accesos básicos de usuario', category: 'read' },
    { action: 'read_full', name: 'Ver todos los accesos de usuario', category: 'read' },
    { action: 'grant_profile', name: 'Otorgar perfil a usuario', category: 'write', isPrivileged: true },
    { action: 'revoke_profile', name: 'Revocar perfil de usuario', category: 'write', isPrivileged: true },
    { action: 'apply_exception_permission', name: 'Aplicar excepción de permiso', category: 'admin', isPrivileged: true },
    { action: 'remove_exception_permission', name: 'Remover excepción de permiso', category: 'admin', isPrivileged: true },
    { action: 'view_history', name: 'Ver historial de cambios', category: 'read' },
    { action: 'export', name: 'Exportar accesos de usuario', category: 'read' },
  ],

  // 8. ACCESOS TEMPORALES
  temporales: [
    { action: 'read_active', name: 'Ver accesos temporales activos', category: 'read' },
    { action: 'read_history', name: 'Ver historial de accesos temporales', category: 'read' },
    { action: 'request', name: 'Solicitar acceso temporal', category: 'write' },
    { action: 'grant', name: 'Otorgar acceso temporal', category: 'admin', isPrivileged: true },
    { action: 'revoke', name: 'Revocar acceso temporal', category: 'admin', isPrivileged: true },
    { action: 'extend', name: 'Extender plazo de acceso temporal', category: 'admin', isPrivileged: true },
    { action: 'approve', name: 'Aprobar solicitud de acceso', category: 'admin', isPrivileged: true },
    { action: 'reject', name: 'Rechazar solicitud de acceso', category: 'admin' },
    { action: 'bulk_revoke', name: 'Revocar múltiples accesos', category: 'admin', isPrivileged: true },
    { action: 'export', name: 'Exportar accesos temporales', category: 'read' },
  ],

  // 9. PARÁMETROS / CATÁLOGOS
  parametros: [
    { action: 'read', name: 'Ver parámetros', category: 'read' },
    { action: 'create', name: 'Crear parámetro', category: 'admin', isPrivileged: true },
    { action: 'update', name: 'Actualizar parámetro', category: 'admin', isPrivileged: true },
    { action: 'delete', name: 'Eliminar parámetro', category: 'admin', isPrivileged: true },
    { action: 'export', name: 'Exportar parámetros', category: 'read' },
  ],

  // 10. REPORTES DE ACCESOS
  reportes: [
    { action: 'view_summary', name: 'Ver reporte resumen', category: 'read' },
    { action: 'view_by_system', name: 'Ver reporte por sistema', category: 'read' },
    { action: 'view_by_role', name: 'Ver reporte por rol', category: 'read' },
    { action: 'view_by_user', name: 'Ver reporte por usuario', category: 'read' },
    { action: 'export_summary', name: 'Exportar reporte resumen', category: 'read' },
    { action: 'export_detailed', name: 'Exportar reporte detallado', category: 'read' },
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
// FUNCIÓN PRINCIPAL DE SEED
// ==========================================

async function seedAccessMatrixPermissions() {
  console.log('🌱 Iniciando seed de permisos de AccessMatrix...');

  try {
    // 1. Crear o verificar sistema AccessMatrix
    let accessMatrix = await prisma.accessSystem.findUnique({
      where: { code: 'accessmatrix' },
    });

    if (!accessMatrix) {
      accessMatrix = await prisma.accessSystem.create({
        data: {
          code: 'accessmatrix',
          name: 'Access Matrix',
          description: 'Sistema central de gestión de accesos y permisos',
          isActive: true,
          icon: 'shield-check',
          color: '#3b82f6',
          order: 1,
        },
      });
      console.log('✅ Sistema AccessMatrix creado');
    } else {
      console.log('✅ Sistema AccessMatrix ya existe');
    }

    // 2. Crear recursos y permisos
    let totalPermissions = 0;
    let totalResources = 0;

    for (const [resourceCode, permissions] of Object.entries(ACCESS_MATRIX_PERMISSIONS)) {
      // Crear recurso
      let resource = await prisma.accessResource.findUnique({
        where: {
          systemId_code: {
            systemId: accessMatrix.id,
            code: resourceCode,
          },
        },
      });

      if (!resource) {
        resource = await prisma.accessResource.create({
          data: {
            systemId: accessMatrix.id,
            code: resourceCode,
            name: resourceCode.charAt(0).toUpperCase() + resourceCode.slice(1),
            order: totalResources,
          },
        });
        totalResources++;
        console.log(`  ✅ Recurso creado: ${resourceCode}`);
      }

      // Crear permisos
      for (const perm of permissions) {
        const permissionCode = `accessmatrix.${resourceCode}.${perm.action}`;

        const existingPermission = await prisma.permission.findUnique({
          where: { code: permissionCode },
        });

        if (!existingPermission) {
          await prisma.permission.create({
            data: {
              systemId: accessMatrix.id,
              resourceId: resource.id,
              code: permissionCode,
              name: perm.name,
              action: perm.action,
              category: perm.category,
              isPrivileged: perm.isPrivileged || false,
              isActive: true,
            },
          });
          totalPermissions++;
        }
      }
    }

    console.log(`✅ Seed completado: ${totalResources} recursos, ${totalPermissions} permisos creados`);

    // 3. Crear perfiles predefinidos
    await createDefaultProfiles(accessMatrix.id);

  } catch (error) {
    console.error('❌ Error en seed:', error);
    throw error;
  }
}

// ==========================================
// PERFILES PREDEFINIDOS
// ==========================================

async function createDefaultProfiles(systemId: string) {
  console.log('🎭 Creando perfiles predefinidos...');

  const profiles = [
    {
      code: 'superadmin',
      name: 'Super Administrador',
      description: 'Acceso completo a todas las funciones del sistema',
      isPrivileged: true,
      isDefault: false,
      permissionCategory: 'all', // Todos los permisos
    },
    {
      code: 'admin',
      name: 'Administrador',
      description: 'Gestión completa de usuarios, roles y accesos',
      isPrivileged: true,
      isDefault: false,
      permissionCategory: ['read', 'write'], // Sin permisos admin
    },
    {
      code: 'manager',
      name: 'Gerente',
      description: 'Aprobación de solicitudes y gestión de equipo',
      isPrivileged: false,
      isDefault: false,
      permissionCategory: ['read'], // Solo lectura + aprobar temporales
    },
    {
      code: 'analyst',
      name: 'Analista',
      description: 'Visualización de información y reportes',
      isPrivileged: false,
      isDefault: true,
      permissionCategory: ['read'], // Solo lectura
    },
  ];

  for (const profileData of profiles) {
    const existingProfile = await prisma.accessProfile.findUnique({
      where: {
        systemId_code: {
          systemId,
          code: profileData.code,
        },
      },
    });

    if (!existingProfile) {
      const profile = await prisma.accessProfile.create({
        data: {
          systemId,
          code: profileData.code,
          name: profileData.name,
          description: profileData.description,
          isPrivileged: profileData.isPrivileged,
          isDefault: profileData.isDefault,
        },
      });

      // Asignar permisos según categoría
      const permissions = await prisma.permission.findMany({
        where: {
          systemId,
          ...(profileData.permissionCategory === 'all'
            ? {}
            : {
                category: {
                  in: Array.isArray(profileData.permissionCategory)
                    ? profileData.permissionCategory
                    : [profileData.permissionCategory],
                },
              }),
        },
      });

      for (const permission of permissions) {
        await prisma.profilePermission.create({
          data: {
            profileId: profile.id,
            permissionId: permission.id,
          },
        });
      }

      console.log(`  ✅ Perfil creado: ${profileData.name} (${permissions.length} permisos)`);
    }
  }
}

// ==========================================
// EJECUTAR SEED
// ==========================================

seedAccessMatrixPermissions()
  .then(async () => {
    await prisma.$disconnect();
    console.log('✅ Seed finalizado exitosamente');
  })
  .catch(async (e) => {
    console.error('❌ Error fatal:', e);
    await prisma.$disconnect();
    process.exit(1);
  });
