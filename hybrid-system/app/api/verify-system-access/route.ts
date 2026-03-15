import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/lib/firebase-admin';
import bcrypt from 'bcryptjs';

/**
 * GET CORS headers based on request origin
 * Only allows origins listed in CORS_ALLOWED_ORIGINS environment variable
 */
function getCorsHeaders(request: NextRequest) {
  const origin = request.headers.get('origin') || '';
  const allowedOrigins = (process.env.CORS_ALLOWED_ORIGINS || 'http://localhost:3001,http://localhost:3002')
    .split(',')
    .map(o => o.trim());
  
  const isAllowed = allowedOrigins.includes(origin);
  const allowOrigin = isAllowed ? origin : allowedOrigins[0];
  
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
  };
}

/**
 * Handle CORS preflight requests
 */
export async function OPTIONS(request: NextRequest) {
  return new NextResponse(null, {
    status: 200,
    headers: getCorsHeaders(request),
  });
}

/**
 * POST /api/verify-system-access
 * 
 * Verifies user credentials against system access records.
 * This is the central authentication endpoint for all external systems.
 * 
 * Request body:
 * {
 *   email: string (user email, will be lowercased)
 *   password: string (system-specific temporary password)
 *   systemName: string (AWS, GitLab, Management, etc.)
 * }
 * 
 * Response:
 * {
 *   success: boolean,
 *   user: { userId, email, firstName, lastName, roleName, isActive, isLocked, requiresPasswordChange },
 *   error?: string
 * }
 */
export async function POST(request: NextRequest) {
  const startTime = Date.now();
  
  try {
    console.log('[VERIFY_ACCESS] Request started');
    
    // Parse and validate request
    const body = await request.json();
    const { email, password, systemName } = body;

    if (!email || !password || !systemName) {
      console.warn('[VERIFY_ACCESS] Missing required fields');
      return NextResponse.json(
        { success: false, error: 'Email, password y systemName son requeridos' },
        { status: 400, headers: getCorsHeaders(request) }
      );
    }

    // Get Firestore instance (with robust initialization)
    const db = getDb();
    console.log('[VERIFY_ACCESS] Firebase initialized successfully');

    // Step 1: Query user by email
    const usersSnapshot = await db
      .collection('users')
      .where('email', '==', email.toLowerCase())
      .limit(1)
      .get();

    if (usersSnapshot.empty) {
      console.warn(`[VERIFY_ACCESS] User not found: ${email}`);
      return NextResponse.json(
        { success: false, error: 'Usuario o contraseña incorrecta' },
        { status: 401, headers: getCorsHeaders(request) }
      );
    }

    const userDoc = usersSnapshot.docs[0];
    const user = userDoc.data();
    const userId = userDoc.id;

    console.log(`[VERIFY_ACCESS] User found: ${userId}`);

    // Step 2: Verify user is active and not locked
    if (!user.isActive) {
      console.warn(`[VERIFY_ACCESS] User is inactive: ${userId}`);
      return NextResponse.json(
        { success: false, error: 'Usuario inactivo' },
        { status: 403, headers: getCorsHeaders(request) }
      );
    }

    if (user.isLocked) {
      console.warn(`[VERIFY_ACCESS] User is locked: ${userId}`);
      return NextResponse.json(
        { success: false, error: 'Usuario bloqueado' },
        { status: 403, headers: getCorsHeaders(request) }
      );
    }

    // Step 3: Query systemAccess for this system
    const systemAccessSnapshot = await db
      .collection('users')
      .doc(userId)
      .collection('systemAccess')
      .where('systemName', '==', systemName)
      .limit(1)
      .get();

    if (systemAccessSnapshot.empty) {
      console.warn(`[VERIFY_ACCESS] No access to system ${systemName}: ${userId}`);
      return NextResponse.json(
        { success: false, error: `Usuario no tiene acceso al sistema ${systemName}` },
        { status: 403, headers: getCorsHeaders(request) }
      );
    }

    const systemAccessDoc = systemAccessSnapshot.docs[0];
    const systemAccess = systemAccessDoc.data();

    console.log(`[VERIFY_ACCESS] System access found: ${systemName}`);

    // Step 4: Verify password (handle both hashed and plain text)
    let passwordValid = false;
    
    console.log(`[VERIFY_ACCESS] Password check - Stored: ${systemAccess.password?.substring(0, 20)}...`);
    console.log(`[VERIFY_ACCESS] Password check - Received: ${password?.substring(0, 20)}...`);
    console.log(`[VERIFY_ACCESS] Is hashed: ${systemAccess.password?.startsWith('$2b$')}`);
    
    if (systemAccess.password?.startsWith('$2b$')) {
      // Password is bcrypt-hashed
      try {
        passwordValid = await bcrypt.compare(password, systemAccess.password);
        console.log(`[VERIFY_ACCESS] Bcrypt comparison result: ${passwordValid}`);
      } catch (error) {
        console.error('[VERIFY_ACCESS] Bcrypt error:', error);
        passwordValid = false;
      }
    } else {
      // Plain text password (temporary passwords from generation)
      // TODO: After confirming all passwords are hashed, remove this branch
      passwordValid = systemAccess.password === password;
      console.log(`[VERIFY_ACCESS] Plain text comparison result: ${passwordValid}`);
      if (!passwordValid) {
        console.warn(`[VERIFY_ACCESS] Password mismatch:`);
        console.warn(`[VERIFY_ACCESS]   Stored length: ${systemAccess.password?.length}`);
        console.warn(`[VERIFY_ACCESS]   Received length: ${password?.length}`);
      }
    }

    if (!passwordValid) {
      console.warn(`[VERIFY_ACCESS] Invalid password: ${userId} - ${systemName}`);
      
      // Track failed login attempts
      try {
        await systemAccessDoc.ref.update({
          failedLoginAttempts: (systemAccess.failedLoginAttempts || 0) + 1,
          lastFailedLoginTime: new Date().toISOString(),
        });
      } catch (error) {
        console.warn('[VERIFY_ACCESS] Failed to update login attempts');
      }
      
      return NextResponse.json(
        { success: false, error: 'Usuario o contraseña incorrecta' },
        { status: 401, headers: getCorsHeaders(request) }
      );
    }

    // Step 5: Reset failed login attempts on success
    try {
      await systemAccessDoc.ref.update({
        failedLoginAttempts: 0,
        lastSuccessfulLoginTime: new Date().toISOString(),
      });
    } catch (error) {
      console.warn('[VERIFY_ACCESS] Failed to update last login time');
    }

    // Step 6: Get role information from systemAccess
    // Priority order:
    // 1. Direct roleName field
    // 2. Role field
    // 3. Look up by roleId
    // 4. Extract from accessIds if available
    
    let roleName = systemAccess.roleName || systemAccess.role;
    
    // Try roleId lookup first
    if (!roleName && systemAccess.roleId) {
      try {
        const roleDoc = await db.collection('roles').doc(systemAccess.roleId).get();
        if (roleDoc.exists) {
          roleName = roleDoc.data()?.name;
          console.log(`[VERIFY_ACCESS] Role found from roleId: ${roleName}`);
        }
      } catch (error) {
        console.warn('[VERIFY_ACCESS] Failed to fetch role from roleId:', error);
      }
    }

    // Default to 'User' if nothing found
    if (!roleName) {
      roleName = 'User';
    }

    console.log('[VERIFY_ACCESS] Final roleName:', roleName);
    console.log('[VERIFY_ACCESS] systemAccess data:', {
      systemName: systemAccess.systemName,
      hasRoleName: !!systemAccess.roleName,
      hasRole: !!systemAccess.role,
      hasRoleId: !!systemAccess.roleId,
      categoryId: systemAccess.categoryId,
    });

    // Step 7: Log successful authentication
    try {
      await db.collection('authLogs').add({
        userId,
        email: user.email,
        systemName,
        action: 'LOGIN_SUCCESS',
        timestamp: new Date().toISOString(),
        ipAddress: request.headers.get('x-forwarded-for') || 'unknown',
      });
    } catch (error) {
      console.warn('[VERIFY_ACCESS] Failed to log authentication');
    }

    const duration = Date.now() - startTime;
    console.log(`[VERIFY_ACCESS] ✓ Success (${duration}ms) - User: ${userId}, System: ${systemName}`);

    return NextResponse.json(
      {
        success: true,
        user: {
          userId,
          email: user.email,
          firstName: user.firstName || '',
          lastName: user.lastName || '',
          roleName,
          isActive: user.isActive,
          isLocked: user.isLocked,
          requiresPasswordChange: systemAccess.requiresPasswordChange || false, // Use systemAccess flag, not user flag
        },
      },
      { status: 200, headers: getCorsHeaders(request) }
    );

  } catch (error) {
    const duration = Date.now() - startTime;
    const errorMessage = error instanceof Error ? error.message : String(error);
    console.error(`[VERIFY_ACCESS] ✗ Error (${duration}ms): ${errorMessage}`);
    
    if (error instanceof Error) {
      console.error('[VERIFY_ACCESS] Stack:', error.stack);
    }

    return NextResponse.json(
      { success: false, error: 'Error al verificar acceso' },
      { status: 500, headers: getCorsHeaders(request) }
    );
  }
}
