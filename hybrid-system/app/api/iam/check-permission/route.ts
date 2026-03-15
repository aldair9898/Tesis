/**
 * API: Check Permission
 * 
 * Verifica si un usuario tiene un permiso específico
 * 
 * GET /api/iam/check-permission?userId=xxx&permissionCode=yyy
 */

import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/src/firebase/init-server-stub';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const permissionCode = searchParams.get('permissionCode');

    if (!userId || !permissionCode) {
      return NextResponse.json(
        { error: 'userId and permissionCode are required' },
        { status: 400 }
      );
    }

    const { firestore } = await getDb();

    // 1. Obtener el permiso solicitado
    const permissionsSnapshot = await firestore
      .collection('permissions')
      .where('code', '==', permissionCode)
      .limit(1)
      .get();

    if (permissionsSnapshot.empty) {
      return NextResponse.json({
        allowed: false,
        reason: 'Permission not found',
        permissionCode,
      });
    }

    const permissionDoc = permissionsSnapshot.docs[0];
    const permissionData = permissionDoc.data();
    const permissionId = permissionDoc.id;
    const systemId = permissionData.systemId;

    // 2. Obtener usuario
    const userDoc = await firestore.collection('users').doc(userId).get();
    
    if (!userDoc.exists) {
      return NextResponse.json({
        allowed: false,
        reason: 'User not found',
        permissionCode,
      });
    }

    const userData = userDoc.data();
    const jobRoleId = userData?.jobRoleId;

    if (!jobRoleId) {
      return NextResponse.json({
        allowed: false,
        reason: 'User has no job role assigned',
        permissionCode,
      });
    }

    // 3. Verificar permisos base del rol
    const templateDoc = await firestore
      .collection('jobRoles')
      .doc(jobRoleId)
      .collection('templates')
      .doc(systemId)
      .get();

    let hasBasePermission = false;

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
          const permissionIds = profileData?.permissionIds || [];
          hasBasePermission = permissionIds.includes(permissionId);
        }
      }
    }

    // 4. Verificar overrides del usuario
    const overridesSnapshot = await firestore
      .collection('users')
      .doc(userId)
      .collection('permissionOverrides')
      .where('permissionId', '==', permissionId)
      .get();

    let overrideApplied = null;
    let isTemporaryAccess = false;
    let expiresAt = null;

    for (const overrideDoc of overridesSnapshot.docs) {
      const overrideData = overrideDoc.data();
      const { type, isTemporary, endAt } = overrideData;

      // Verificar si está vigente
      if (isTemporary && endAt) {
        const expirationDate = new Date(endAt);
        if (expirationDate < new Date()) {
          continue; // Expirado
        }
        isTemporaryAccess = true;
        expiresAt = endAt;
      }

      overrideApplied = type;
    }

    // 5. Determinar resultado final
    let allowed = hasBasePermission;
    let source = 'role';

    if (overrideApplied === 'GRANT') {
      allowed = true;
      source = isTemporaryAccess ? 'temporary' : 'grant';
    } else if (overrideApplied === 'REVOKE') {
      allowed = false;
      source = 'revoke';
    }

    return NextResponse.json({
      allowed,
      permissionCode,
      permissionId,
      source,
      isTemporary: isTemporaryAccess,
      expiresAt,
      details: {
        hasBasePermission,
        overrideApplied,
        jobRoleId,
      },
    });

  } catch (error: any) {
    console.error('Error checking permission:', error);
    return NextResponse.json(
      { error: 'Failed to check permission', details: error.message },
      { status: 500 }
    );
  }
}
