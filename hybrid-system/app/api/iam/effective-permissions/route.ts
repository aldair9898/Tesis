/**
 * API: Effective Permissions
 * 
 * Calcula los permisos efectivos de un usuario en un sistema específico
 * 
 * GET /api/iam/effective-permissions?userId=xxx&systemId=yyy
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/src/firebase/init-server-stub';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const systemId = searchParams.get('systemId');

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    const { firestore } = await getDb();

    // 1. Obtener datos del usuario
    const userDoc = await firestore.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404 }
      );
    }

    const userData = userDoc.data();
    const jobRoleId = userData?.jobRoleId;

    // 2. Si no tiene rol, retornar vacío
    if (!jobRoleId) {
      return NextResponse.json({
        userId,
        systemId,
        permissions: [],
        source: 'none',
        message: 'User has no job role assigned'
      });
    }

    // 3. Obtener permisos base del rol
    let basePermissionIds: string[] = [];

    if (systemId) {
      // Permisos de un sistema específico
      const templateDoc = await firestore
        .collection('jobRoles')
        .doc(jobRoleId)
        .collection('templates')
        .doc(systemId)
        .get();

      if (templateDoc.exists) {
        const templateData = templateDoc.data();
        const profileId = templateData?.profileId;

        if (profileId) {
          const profileDoc = await firestore
            .collection('accessProfiles')
            .doc(profileId)
            .get();

          if (profileDoc.exists) {
            const profileData = profileDoc.data();
            basePermissionIds = profileData?.permissionIds || [];
          }
        }
      }
    } else {
      // Permisos de todos los sistemas del usuario
      const templatesSnapshot = await firestore
        .collection('jobRoles')
        .doc(jobRoleId)
        .collection('templates')
        .get();

      const allPermissionIds = new Set<string>();

      for (const templateDoc of templatesSnapshot.docs) {
        const templateData = templateDoc.data();
        const profileId = templateData?.profileId;

        if (profileId) {
          const profileDoc = await firestore
            .collection('accessProfiles')
            .doc(profileId)
            .get();

          if (profileDoc.exists) {
            const profileData = profileDoc.data();
            const permissionIds = profileData?.permissionIds || [];
            permissionIds.forEach((id: string) => allPermissionIds.add(id));
          }
        }
      }

      basePermissionIds = Array.from(allPermissionIds);
    }

    // 4. Aplicar overrides del usuario
    const overridesSnapshot = await firestore
      .collection('users')
      .doc(userId)
      .collection('permissionOverrides')
      .get();

    const finalPermissionIds = new Set(basePermissionIds);
    const overrideDetails: any[] = [];

    for (const overrideDoc of overridesSnapshot.docs) {
      const overrideData = overrideDoc.data();
      const { permissionId, type, isTemporary, endAt } = overrideData;

      // Verificar si el override está vigente
      if (isTemporary && endAt) {
        const expirationDate = new Date(endAt);
        if (expirationDate < new Date()) {
          // Override expirado, ignorar
          continue;
        }
      }

      // Filtrar por sistema si se especificó
      if (systemId) {
        const permDoc = await firestore
          .collection('permissions')
          .doc(permissionId)
          .get();

        if (permDoc.exists) {
          const permData = permDoc.data();
          if (permData?.systemId !== systemId) {
            continue; // No es del sistema solicitado
          }
        }
      }

      // Aplicar override
      if (type === 'GRANT') {
        finalPermissionIds.add(permissionId);
        overrideDetails.push({
          permissionId,
          type: 'GRANT',
          isTemporary,
          endAt: endAt || null,
        });
      } else if (type === 'REVOKE') {
        finalPermissionIds.delete(permissionId);
        overrideDetails.push({
          permissionId,
          type: 'REVOKE',
          isTemporary,
          endAt: endAt || null,
        });
      }
    }

    // 5. Obtener detalles de los permisos finales
    const permissionDetails = [];

    for (const permissionId of Array.from(finalPermissionIds)) {
      const permDoc = await firestore
        .collection('permissions')
        .doc(permissionId)
        .get();

      if (permDoc.exists) {
        permissionDetails.push({
          id: permDoc.id,
          ...permDoc.data(),
        });
      }
    }

    // 6. Retornar resultado
    return NextResponse.json({
      userId,
      systemId: systemId || 'all',
      jobRoleId,
      permissions: permissionDetails,
      overrides: overrideDetails,
      summary: {
        basePermissions: basePermissionIds.length,
        finalPermissions: finalPermissionIds.size,
        overridesApplied: overrideDetails.length,
      },
    });

  } catch (error: any) {
    console.error('Error calculating effective permissions:', error);
    return NextResponse.json(
      { error: 'Failed to calculate permissions', details: error.message },
      { status: 500 }
    );
  }
}
