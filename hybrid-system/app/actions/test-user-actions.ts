'use server';

import { doc, setDoc, addDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { createUserWithEmailAndPassword, getAuth } from 'firebase/auth';
import { getApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

export async function createTestUser(
  email: string,
  password: string,
  roleId: string,
  systemIds: string[]
) {
  try {
    const app = getApp();
    const auth = getAuth(app);
    const firestore = getFirestore(app);

    // 1. Create Firebase Auth user
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const uid = userCredential.user.uid;

    // 2. Create Firestore user document
    await setDoc(doc(firestore, 'users', uid), {
      email: email.toLowerCase(),
      uid,
      role: roleId,
      active: true,
      locked: false,
      failedAttempts: 0,
      createdAt: new Date(),
      lastLogin: null,
    });

    // 3. Create accesses for each system
    const accessesRef = collection(firestore, 'accesses');
    for (const systemId of systemIds) {
      // Find category by systemId
      const categoryQuery = query(
        collection(firestore, 'categories'),
        where('systemId', '==', systemId)
      );
      const categorySnapshot = await getDocs(categoryQuery);

      if (!categorySnapshot.empty) {
        const categoryId = categorySnapshot.docs[0].id;
        
        // Create access
        await addDoc(accessesRef, {
          role: roleId,
          category: categoryId,
          createdAt: new Date(),
        });
      }
    }

    return {
      success: true,
      message: `Usuario ${email} creado exitosamente`,
      uid,
    };
  } catch (error: any) {
    console.error('Error creating test user:', error);
    return {
      success: false,
      message: error.message || 'Error creando usuario',
    };
  }
}
