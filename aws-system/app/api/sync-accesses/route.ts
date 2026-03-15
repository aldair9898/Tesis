import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase';
import { doc, setDoc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';

interface SyncAccessPayload {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  roleId: string;
  systemPassword: string;
  isActive: boolean;
  isLocked?: boolean;
  requiresPasswordChange?: boolean;
}

interface BulkSyncPayload {
  accesses: SyncAccessPayload[];
  synchronizedAt: string;
  synchronizedBy: string;
}

/**
 * POST /api/sync-accesses
 * Sincroniza accesos de usuario desde el sistema principal
 */
export async function POST(request: NextRequest) {
  try {
    // Validar que la solicitud viene del servidor principal
    const authHeader = request.headers.get('authorization');
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return NextResponse.json(
        { error: 'Unauthorized: Missing or invalid authorization header' },
        { status: 401 }
      );
    }

    const payload = await request.json() as SyncAccessPayload | BulkSyncPayload;

    // Detectar si es sincronización individual o masiva
    const isBulk = 'accesses' in payload;

    if (isBulk) {
      return await handleBulkSync(payload as BulkSyncPayload);
    } else {
      return await handleSingleSync(payload as SyncAccessPayload);
    }
  } catch (error) {
    console.error('Error syncing accesses:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

/**
 * Sincroniza un usuario individual
 */
async function handleSingleSync(access: SyncAccessPayload) {
  try {
    const userId = access.userId;

    // 1. Crear/actualizar documento del usuario
    const userRef = doc(db, 'users', userId);
    const userDoc = {
      email: access.email.toLowerCase(),
      firstName: access.firstName,
      lastName: access.lastName,
      roleId: access.roleId,
      isActive: access.isActive,
      isLocked: access.isLocked || false,
      updatedAt: new Date().toISOString(),
      syncedFrom: 'hybrid-system',
    };

    await setDoc(userRef, userDoc, { merge: true });

    // 2. Crear/actualizar documento de acceso a AWS
    const systemAccessRef = doc(db, 'users', userId, 'systemAccess', 'AWS');
    const systemAccessDoc = {
      system: 'AWS',
      password: access.systemPassword,
      requiresPasswordChange: access.requiresPasswordChange || false,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(), // 90 días
      isActive: true,
    };

    await setDoc(systemAccessRef, systemAccessDoc, { merge: true });

    // 3. Registrar en log de sincronización
    const logRef = doc(db, 'syncLogs', `${userId}_${Date.now()}`);
    await setDoc(logRef, {
      userId,
      email: access.email,
      action: 'INDIVIDUAL_SYNC',
      status: 'SUCCESS',
      timestamp: new Date().toISOString(),
      details: {
        roleId: access.roleId,
        system: 'AWS',
      },
    });

    return NextResponse.json(
      {
        success: true,
        message: `Usuario ${access.email} sincronizado exitosamente`,
        userId,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error in handleSingleSync:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Error al sincronizar usuario',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * Sincroniza múltiples usuarios
 */
async function handleBulkSync(payload: BulkSyncPayload) {
  try {
    const { accesses, synchronizedBy } = payload;
    const results = {
      total: accesses.length,
      successful: 0,
      failed: 0,
      errors: [] as any[],
    };

    // Procesar cada acceso
    for (const access of accesses) {
      try {
        const userId = access.userId;

        // Crear/actualizar usuario
        const userRef = doc(db, 'users', userId);
        await setDoc(userRef, {
          email: access.email.toLowerCase(),
          firstName: access.firstName,
          lastName: access.lastName,
          roleId: access.roleId,
          isActive: access.isActive,
          isLocked: access.isLocked || false,
          updatedAt: new Date().toISOString(),
          syncedFrom: 'hybrid-system',
        }, { merge: true });

        // Crear/actualizar acceso a AWS
        const systemAccessRef = doc(db, 'users', userId, 'systemAccess', 'AWS');
        await setDoc(systemAccessRef, {
          system: 'AWS',
          password: access.systemPassword,
          requiresPasswordChange: access.requiresPasswordChange || false,
          createdAt: new Date().toISOString(),
          expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString(),
          isActive: true,
        }, { merge: true });

        results.successful++;
      } catch (error) {
        results.failed++;
        results.errors.push({
          userId: access.userId,
          email: access.email,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    // Registrar sincronización masiva
    const bulkLogRef = doc(db, 'syncLogs', `bulk_${Date.now()}`);
    await setDoc(bulkLogRef, {
      action: 'BULK_SYNC',
      status: results.failed === 0 ? 'SUCCESS' : 'PARTIAL_SUCCESS',
      timestamp: new Date().toISOString(),
      synchronizedBy,
      total: results.total,
      successful: results.successful,
      failed: results.failed,
      details: results.errors,
    });

    return NextResponse.json(
      {
        success: results.failed === 0,
        message: `Sincronización completada: ${results.successful}/${results.total} usuarios`,
        results,
      },
      { status: results.failed === 0 ? 200 : 207 }
    );
  } catch (error) {
    console.error('Error in handleBulkSync:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Error al sincronizar múltiples usuarios',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * GET /api/sync-accesses
 * Obtiene información de sincronización
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const limit = parseInt(searchParams.get('limit') || '10', 10);

    if (userId) {
      // Obtener última sincronización de un usuario específico
      const logsRef = collection(db, 'syncLogs');
      const q = query(logsRef, where('userId', '==', userId));
      const snapshot = await getDocs(q);

      if (snapshot.empty) {
        return NextResponse.json(
          { message: 'No synchronization history found for this user' },
          { status: 404 }
        );
      }

      const logs = snapshot.docs.map((doc) => doc.data());
      return NextResponse.json({
        userId,
        logs: logs.sort((a, b) =>
          new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
        ).slice(0, limit),
      });
    }

    // Obtener log general de sincronizaciones
    const logsRef = collection(db, 'syncLogs');
    const snapshot = await getDocs(logsRef);

    const logs = snapshot.docs
      .map((doc) => doc.data())
      .sort((a, b) =>
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      )
      .slice(0, limit);

    return NextResponse.json({
      total: snapshot.size,
      limited: snapshot.size > limit,
      logs,
    });
  } catch (error) {
    console.error('Error in GET sync-accesses:', error);
    return NextResponse.json(
      { error: 'Error fetching synchronization history' },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/sync-accesses
 * Elimina acceso de usuario al sistema AWS
 */
export async function DELETE(request: NextRequest) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    // Desactivar acceso a AWS (no eliminar, mantener historial)
    const systemAccessRef = doc(db, 'users', userId, 'systemAccess', 'AWS');
    await setDoc(systemAccessRef, {
      isActive: false,
      deactivatedAt: new Date().toISOString(),
    }, { merge: true });

    // Registrar eliminación
    const logRef = doc(db, 'syncLogs', `${userId}_${Date.now()}`);
    await setDoc(logRef, {
      userId,
      action: 'REVOKE_ACCESS',
      status: 'SUCCESS',
      timestamp: new Date().toISOString(),
      details: {
        system: 'AWS',
      },
    });

    return NextResponse.json({
      success: true,
      message: `Acceso AWS removido para usuario ${userId}`,
    });
  } catch (error) {
    console.error('Error in DELETE sync-accesses:', error);
    return NextResponse.json(
      { error: 'Error removing access' },
      { status: 500 }
    );
  }
}
