'use server';

import { initializeApp, getApps } from 'firebase/app';
import { getFirestore, collection, query, where, getDocs, doc, getDoc } from 'firebase/firestore';
import { firebaseConfig } from '@/src/firebase/config';

// Inicializar Firestore
const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);

/**
 * Verifica si un usuario tiene acceso a un sistema específico
 * @param email Email del usuario
 * @param systemId ID del sistema (categoryId)
 * @returns { hasAccess, user, system, error }
 */
export async function verifySystemAccess(email: string, systemId: string) {
  try {
    // 1. Encontrar usuario por email
    const usersRef = collection(db, 'users');
    const userQuery = query(usersRef, where('email', '==', email));
    const userSnap = await getDocs(userQuery);

    if (userSnap.empty) {
      return {
        hasAccess: false,
        error: 'El usuario no existe.',
      };
    }

    const userDoc = userSnap.docs[0];
    const userData = userDoc.data();
    const userId = userDoc.id;

    // 2. Verificar si el usuario está activo
    if (!userData.isActive) {
      return {
        hasAccess: false,
        error: 'Esta cuenta ha sido desactivada.',
      };
    }

    // 3. Verificar si el usuario está bloqueado
    if (userData.isLocked) {
      return {
        hasAccess: false,
        error: 'Esta cuenta ha sido bloqueada. Contacte al administrador.',
      };
    }

    // 4. Obtener el rol del usuario
    const roleId = userData.roleId;
    const roleRef = doc(db, 'roles', roleId);
    const roleSnap = await getDoc(roleRef);

    if (!roleSnap.exists()) {
      return {
        hasAccess: false,
        error: 'El rol del usuario no existe.',
      };
    }

    const roleData = roleSnap.data();
    const accessIds: string[] = roleData.accessIds || [];

    // 5. Obtener el sistema (categoría)
    const systemRef = doc(db, 'categories', systemId);
    const systemSnap = await getDoc(systemRef);

    if (!systemSnap.exists()) {
      return {
        hasAccess: false,
        error: 'El sistema no existe.',
      };
    }

    const systemData = systemSnap.data();

    // 6. Verificar si algún acceso del rol pertenece a este sistema
    let hasSystemAccess = false;

    if (accessIds.length > 0) {
      const accessesRef = collection(db, 'accesses');
      const accessesQuery = query(accessesRef, where('categoryId', '==', systemId));
      const accessesSnap = await getDocs(accessesQuery);

      // Verificar si el usuario tiene al menos un acceso para este sistema
      for (const accessDoc of accessesSnap.docs) {
        if (accessIds.includes(accessDoc.id)) {
          hasSystemAccess = true;
          break;
        }
      }
    }

    // 7. Verificar excepciones de acceso (si hay)
    // Por ahora, simplemente verificamos el acceso principal

    if (!hasSystemAccess) {
      return {
        hasAccess: false,
        error: `No tiene acceso al sistema "${systemData.name}".`,
      };
    }

    return {
      hasAccess: true,
      user: {
        id: userId,
        email: userData.email,
        firstName: userData.firstName,
        lastName: userData.lastName,
      },
      system: {
        id: systemId,
        name: systemData.name,
      },
    };
  } catch (error) {
    console.error('Error verifying system access:', error);
    return {
      hasAccess: false,
      error: 'Error al verificar acceso. Intente de nuevo.',
    };
  }
}

/**
 * Verifica credenciales del usuario contra el sistema
 * @param email Email del usuario
 * @param password Contraseña (hash)
 * @param systemId ID del sistema
 */
export async function verifySystemLogin(email: string, systemId: string) {
  try {
    // 1. Verificar acceso al sistema
    const accessResult = await verifySystemAccess(email, systemId);

    if (!accessResult.hasAccess) {
      return {
        success: false,
        error: accessResult.error || 'No tiene acceso a este sistema.',
      };
    }

    // 2. Si llegó aquí, tiene acceso. En producción, aquí validarías la contraseña
    // Por ahora, solo retornamos que tiene acceso
    return {
      success: true,
      user: accessResult.user,
      system: accessResult.system,
    };
  } catch (error) {
    console.error('Error in system login:', error);
    return {
      success: false,
      error: 'Error al procesar el login.',
    };
  }
}
