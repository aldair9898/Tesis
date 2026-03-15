import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/firebase-admin';
import bcrypt from 'bcryptjs';

/**
 * POST /api/change-password
 * 
 * Changes user's system password in Firebase
 * 
 * Request body:
 * {
 *   email: string
 *   currentPassword: string (system temporary password)
 *   newPassword: string
 *   systemName: string (AWS, GitLab, etc.)
 * }
 * 
 * Response:
 * {
 *   success: boolean,
 *   error?: string
 * }
 */
export async function POST(request: NextRequest) {
  try {
    console.log('[CHANGE_PASSWORD] Request started');

    const body = await request.json();
    const { email, currentPassword, newPassword, systemName = 'AWS' } = body;

    // Basic validation: email and newPassword are always required
    if (!email || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'Email y newPassword son requeridos' },
        { status: 400 }
      );
    }

    // Get Firestore instance
    const db = getDb();
    console.log('[CHANGE_PASSWORD] Firebase initialized');

    // Step 1: Find user by email
    const usersSnapshot = await db
      .collection('users')
      .where('email', '==', email.toLowerCase())
      .limit(1)
      .get();

    if (usersSnapshot.empty) {
      console.warn(`[CHANGE_PASSWORD] User not found: ${email}`);
      return NextResponse.json(
        { success: false, error: 'Usuario no encontrado' },
        { status: 401 }
      );
    }

    const userDoc = usersSnapshot.docs[0];
    const userId = userDoc.id;
    const userData = userDoc.data();
    // If currentPassword is empty/not provided OR requiresPasswordChange is true, treat as temporary password change
    const isTemporaryPassword = !currentPassword || userData?.requiresPasswordChange === true;
    console.log(`[CHANGE_PASSWORD] User found: ${userId}, isTemporaryPassword: ${isTemporaryPassword}, currentPasswordProvided: ${!!currentPassword}`);

    // Step 2: Get current system access record
    const systemAccessSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('systemAccess')
      .where('systemName', '==', systemName)
      .limit(1)
      .get();

    if (systemAccessSnapshot.empty) {
      console.warn(`[CHANGE_PASSWORD] No access to system ${systemName}: ${userId}`);
      return NextResponse.json(
        { success: false, error: `Usuario no tiene acceso al sistema ${systemName}` },
        { status: 403 }
      );
    }

    const systemAccessDoc = systemAccessSnapshot.docs[0];
    const systemAccess = systemAccessDoc.data();
    console.log(`[CHANGE_PASSWORD] System access found: ${systemName}`);

    // Step 3: Verify current password (only if not a temporary password change)
    console.log('[CHANGE_PASSWORD] Current password validation needed:', !isTemporaryPassword);

    if (!isTemporaryPassword) {
      // For regular password changes, verify the current password
      if (!currentPassword) {
        return NextResponse.json(
          { success: false, error: 'currentPassword es requerido para cambios de contraseña regular' },
          { status: 400 }
        );
      }

      let currentPasswordValid = false;
      console.log('[CHANGE_PASSWORD] Verifying current password...');

      if (systemAccess.password?.startsWith('$2b$')) {
        // Hashed password
        currentPasswordValid = await bcrypt.compare(currentPassword, systemAccess.password);
      } else {
        // Plain text password
        currentPasswordValid = systemAccess.password === currentPassword;
      }

      if (!currentPasswordValid) {
        console.warn(`[CHANGE_PASSWORD] Invalid current password for ${userId}`);
        return NextResponse.json(
          { success: false, error: 'Contraseña actual incorrecta' },
          { status: 401 }
        );
      }
    } else {
      // For temporary password changes, skip current password verification
      console.log('[CHANGE_PASSWORD] Skipping current password verification for temporary password change');
    }

    // Step 4: Hash new password
    console.log('[CHANGE_PASSWORD] Hashing new password...');
    const hashedNewPassword = await bcrypt.hash(newPassword, 10);

    // Step 5: Update password in Firestore - IMPORTANT: Use batch for atomicity
    console.log('[CHANGE_PASSWORD] Updating password in Firestore...');
    const batch = db.batch();
    
    // Update systemAccess document
    batch.update(systemAccessDoc.ref, {
      password: hashedNewPassword,
      lastPasswordChangeTime: new Date().toISOString(),
      requiresPasswordChange: false,
    });

    // Also always update user document to match (single source of truth)
    batch.update(userDoc.ref, {
      requiresPasswordChange: false,
      lastPasswordChangeTime: new Date().toISOString(),
    });

    await batch.commit();
    console.log('[CHANGE_PASSWORD] ✓ All updates committed to Firestore');

    console.log('[CHANGE_PASSWORD] ✓ Password changed successfully');

    return NextResponse.json(
      { success: true, message: 'Password changed successfully' },
      { status: 200 }
    );
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[CHANGE_PASSWORD] ✗ Error: ${errorMessage}`);

    if (error instanceof Error) {
      console.error('[CHANGE_PASSWORD] Stack:', error.stack);
    }

    return NextResponse.json(
      { success: false, error: 'Error al cambiar la contraseña' },
      { status: 500 }
    );
  }
}
