/**
 * Integrity Verification Service
 * Checks data consistency and system integrity
 */

'use server';

import { db } from '@/lib/firebase-admin';

interface IntegrityCheck {
  id: string;
  checkType: string;
  targetType: string;
  targetId: string;
  targetName: string;
  status: 'passed' | 'failed' | 'warning';
  details: string;
  checkedAt: string;
  checkedBy: string;
  expectedValue?: any;
  actualValue?: any;
  lastModifiedAt?: string;
}

/**
 * Check if all users have valid roles
 */
export async function checkUserRoleIntegrity(): Promise<IntegrityCheck[]> {
  const results: IntegrityCheck[] = [];
  
  try {
    const usersSnapshot = await db.collection('users').get();
    const rolesSnapshot = await db.collection('roles').get();
    const validRoleIds = new Set(rolesSnapshot.docs.map(d => d.id));

    for (const userDoc of usersSnapshot.docs) {
      const userData = userDoc.data();
      const roleId = userData.roleId;
      
      if (!roleId) {
        results.push({
          id: `user-role-${userDoc.id}`,
          checkType: 'user_role_validation',
          targetType: 'User',
          targetId: userDoc.id,
          targetName: `${userData.firstName} ${userData.lastName}`,
          status: 'warning',
          details: 'Usuario sin rol asignado',
          checkedAt: new Date().toISOString(),
          checkedBy: 'system',
          expectedValue: 'valid role ID',
          actualValue: null,
        });
      } else if (!validRoleIds.has(roleId)) {
        results.push({
          id: `user-role-${userDoc.id}`,
          checkType: 'user_role_validation',
          targetType: 'User',
          targetId: userDoc.id,
          targetName: `${userData.firstName} ${userData.lastName}`,
          status: 'failed',
          details: `Rol inválido: ${roleId} no existe`,
          checkedAt: new Date().toISOString(),
          checkedBy: 'system',
          expectedValue: 'valid role ID',
          actualValue: roleId,
        });
      }
    }
  } catch (error) {
    console.error('Error checking user role integrity:', error);
  }

  return results;
}

/**
 * Check if all access IDs in roles are valid
 */
export async function checkRoleAccessIntegrity(): Promise<IntegrityCheck[]> {
  const results: IntegrityCheck[] = [];
  
  try {
    const rolesSnapshot = await db.collection('roles').get();
    const accessesSnapshot = await db.collection('accesses').get();
    const validAccessIds = new Set(accessesSnapshot.docs.map(d => d.id));

    for (const roleDoc of rolesSnapshot.docs) {
      const roleData = roleDoc.data();
      const accessIds = roleData.accessIds || [];
      
      const invalidAccessIds = accessIds.filter((id: string) => !validAccessIds.has(id));
      
      if (invalidAccessIds.length > 0) {
        results.push({
          id: `role-access-${roleDoc.id}`,
          checkType: 'role_access_validation',
          targetType: 'Role',
          targetId: roleDoc.id,
          targetName: roleData.name,
          status: 'failed',
          details: `${invalidAccessIds.length} acceso(s) inválido(s)`,
          checkedAt: new Date().toISOString(),
          checkedBy: 'system',
          expectedValue: 'all valid access IDs',
          actualValue: invalidAccessIds,
        });
      }
    }
  } catch (error) {
    console.error('Error checking role access integrity:', error);
  }

  return results;
}

/**
 * Check if all accesses have valid categories
 */
export async function checkAccessCategoryIntegrity(): Promise<IntegrityCheck[]> {
  const results: IntegrityCheck[] = [];
  
  try {
    const accessesSnapshot = await db.collection('accesses').get();
    const categoriesSnapshot = await db.collection('categories').get();
    const validCategoryIds = new Set(categoriesSnapshot.docs.map(d => d.id));

    for (const accessDoc of accessesSnapshot.docs) {
      const accessData = accessDoc.data();
      const categoryId = accessData.categoryId;
      
      if (!categoryId) {
        results.push({
          id: `access-category-${accessDoc.id}`,
          checkType: 'access_category_validation',
          targetType: 'Access',
          targetId: accessDoc.id,
          targetName: accessData.name,
          status: 'warning',
          details: 'Acceso sin categoría asignada',
          checkedAt: new Date().toISOString(),
          checkedBy: 'system',
          expectedValue: 'valid category ID',
          actualValue: null,
        });
      } else if (!validCategoryIds.has(categoryId)) {
        results.push({
          id: `access-category-${accessDoc.id}`,
          checkType: 'access_category_validation',
          targetType: 'Access',
          targetId: accessDoc.id,
          targetName: accessData.name,
          status: 'failed',
          details: `Categoría inválida: ${categoryId} no existe`,
          checkedAt: new Date().toISOString(),
          checkedBy: 'system',
          expectedValue: 'valid category ID',
          actualValue: categoryId,
        });
      }
    }
  } catch (error) {
    console.error('Error checking access category integrity:', error);
  }

  return results;
}

/**
 * Check for orphaned systemAccess records
 */
export async function checkSystemAccessIntegrity(): Promise<IntegrityCheck[]> {
  const results: IntegrityCheck[] = [];
  
  try {
    const usersSnapshot = await db.collection('users').get();
    const categoriesSnapshot = await db.collection('categories').get();
    const validCategoryIds = new Set(categoriesSnapshot.docs.map(d => d.id));

    for (const userDoc of usersSnapshot.docs) {
      const userData = userDoc.data();
      const systemAccessSnapshot = await userDoc.ref.collection('systemAccess').get();
      
      for (const sysAccessDoc of systemAccessSnapshot.docs) {
        const categoryId = sysAccessDoc.id;
        
        if (!validCategoryIds.has(categoryId)) {
          results.push({
            id: `sysaccess-${userDoc.id}-${categoryId}`,
            checkType: 'system_access_validation',
            targetType: 'SystemAccess',
            targetId: `${userDoc.id}/${categoryId}`,
            targetName: `${userData.firstName} ${userData.lastName} - ${categoryId}`,
            status: 'failed',
            details: 'Acceso a categoría que no existe',
            checkedAt: new Date().toISOString(),
            checkedBy: 'system',
            expectedValue: 'valid category ID',
            actualValue: categoryId,
          });
        }
      }
    }
  } catch (error) {
    console.error('Error checking system access integrity:', error);
  }

  return results;
}

/**
 * Check for users with locked accounts but no failed attempts
 */
export async function checkLockedAccountsIntegrity(): Promise<IntegrityCheck[]> {
  const results: IntegrityCheck[] = [];
  
  try {
    const usersSnapshot = await db.collection('users')
      .where('isLocked', '==', true)
      .get();

    for (const userDoc of usersSnapshot.docs) {
      const userData = userDoc.data();
      const failedAttempts = userData.failedLoginAttempts || 0;
      
      if (failedAttempts < 5) {
        results.push({
          id: `locked-account-${userDoc.id}`,
          checkType: 'locked_account_validation',
          targetType: 'User',
          targetId: userDoc.id,
          targetName: `${userData.firstName} ${userData.lastName}`,
          status: 'warning',
          details: `Cuenta bloqueada con solo ${failedAttempts} intentos fallidos`,
          checkedAt: new Date().toISOString(),
          checkedBy: 'system',
          expectedValue: '5 or more failed attempts',
          actualValue: failedAttempts,
        });
      }
    }
  } catch (error) {
    console.error('Error checking locked accounts integrity:', error);
  }

  return results;
}

/**
 * Run all integrity checks and save results
 */
export async function runIntegrityChecks(): Promise<{
  success: boolean;
  totalChecks: number;
  passed: number;
  warnings: number;
  failed: number;
}> {
  try {
    console.log('🔍 Running integrity checks...');

    const [
      userRoleChecks,
      roleAccessChecks,
      accessCategoryChecks,
      systemAccessChecks,
      lockedAccountsChecks,
    ] = await Promise.all([
      checkUserRoleIntegrity(),
      checkRoleAccessIntegrity(),
      checkAccessCategoryIntegrity(),
      checkSystemAccessIntegrity(),
      checkLockedAccountsIntegrity(),
    ]);

    const allChecks = [
      ...userRoleChecks,
      ...roleAccessChecks,
      ...accessCategoryChecks,
      ...systemAccessChecks,
      ...lockedAccountsChecks,
    ];

    // Save results to Firestore
    const batch = db.batch();
    
    // Delete old checks (keep only last 100)
    const oldChecks = await db.collection('integrityChecks')
      .orderBy('checkedAt', 'desc')
      .limit(100)
      .get();
    
    if (oldChecks.size >= 100) {
      const toDelete = await db.collection('integrityChecks')
        .orderBy('checkedAt', 'asc')
        .limit(oldChecks.size - 90)
        .get();
      
      toDelete.docs.forEach(doc => batch.delete(doc.ref));
    }

    // Add new checks
    allChecks.forEach(check => {
      const ref = db.collection('integrityChecks').doc();
      batch.set(ref, check);
    });

    await batch.commit();

    const stats = {
      success: true,
      totalChecks: allChecks.length,
      passed: allChecks.filter(c => c.status === 'passed').length,
      warnings: allChecks.filter(c => c.status === 'warning').length,
      failed: allChecks.filter(c => c.status === 'failed').length,
    };

    console.log('✅ Integrity checks completed:', stats);
    
    return stats;
  } catch (error) {
    console.error('❌ Error running integrity checks:', error);
    return {
      success: false,
      totalChecks: 0,
      passed: 0,
      warnings: 0,
      failed: 0,
    };
  }
}
