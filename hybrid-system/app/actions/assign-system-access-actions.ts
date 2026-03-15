'use server';

import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  query,
  where,
  getDocs,
  doc,
  setDoc,
} from 'firebase/firestore';
import { firebaseConfig } from '@/src/firebase/config';

const app = getApps().length > 0 ? getApps()[0] : initializeApp(firebaseConfig);
const db = getFirestore(app);

/**
 * Asigna acceso a un sistema para un usuario existente
 * Busca el usuario por email, obtiene su roleId, y crea documento en accesses
 */
export async function assignSystemAccess(
  email: string,
  systemId: string
): Promise<{ success: boolean; message: string }> {
  try {
    // 1. Encontrar usuario por email
    const usersRef = collection(db, 'users');
    const userQuery = query(usersRef, where('email', '==', email.toLowerCase()));
    const userDocs = await getDocs(userQuery);

    if (userDocs.empty) {
      return { success: false, message: 'Usuario no encontrado' };
    }

    const userData = userDocs.docs[0].data();
    const roleId = userData.roleId;

    if (!roleId) {
      return { success: false, message: 'Usuario sin rol asignado' };
    }

    // 2. Verificar que la categoría existe
    const categoryRef = doc(db, 'categories', systemId);
    const categoryDoc = await getDocs(query(collection(db, 'categories'), where('__name__', '==', systemId)));
    
    if (categoryDoc.empty) {
      return { success: false, message: `Sistema ${systemId} no configurado` };
    }

    // 3. Crear o actualizar documento en accesses
    const accessDocId = `${roleId}_${systemId}`;
    const accessRef = doc(db, 'accesses', accessDocId);

    await setDoc(accessRef, {
      roleId,
      categoryId: systemId,
      createdAt: new Date().toISOString(),
    });

    return {
      success: true,
      message: `Acceso a ${systemId} asignado correctamente`,
    };
  } catch (error) {
    console.error('Error assigning system access:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Error asignando acceso',
    };
  }
}

/**
 * Asigna acceso a múltiples sistemas para un usuario
 */
export async function assignMultipleSystemAccess(
  email: string,
  systemIds: string[]
): Promise<{ success: boolean; message: string }> {
  const results = [];

  for (const systemId of systemIds) {
    const result = await assignSystemAccess(email, systemId);
    results.push({ systemId, ...result });
  }

  const allSuccess = results.every((r) => r.success);
  const messages = results.map((r) => `${r.systemId}: ${r.message}`).join(' | ');

  return {
    success: allSuccess,
    message: messages,
  };
}
