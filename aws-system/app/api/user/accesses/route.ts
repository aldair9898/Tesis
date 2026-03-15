/**
 * API Endpoint: Obtener Accesos del Usuario
 * POST /api/user/accesses
 */

import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Initialize Firebase Admin
const apps = getApps();
const adminApp = apps.length === 0 
  ? initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      } as any),
      databaseURL: `https://${process.env.FIREBASE_PROJECT_ID}.firebaseio.com`,
    })
  : apps[0];

const adminDb = getFirestore(adminApp);

export async function POST(request: Request) {
  try {
    const { email } = await request.json();

    if (!email) {
      return Response.json({ error: 'Email is required' }, { status: 400 });
    }

    // Find user by email
    const usersRef = adminDb.collection('users');
    const userSnapshot = await usersRef.where('email', '==', email).get();

    if (userSnapshot.empty) {
      return Response.json({ accesses: [] });
    }

    const userId = userSnapshot.docs[0].id;

    // Get system accesses for this user - FILTER FOR AWS ONLY
    const systemAccessesRef = adminDb.collection(`users/${userId}/systemAccess`);
    const systemAccessesSnapshot = await systemAccessesRef
      .where('categoryName', '==', 'AWS')
      .get();

    const accesses = systemAccessesSnapshot.docs.map((doc) => {
      const data = doc.data();
      return {
        id: doc.id,
        categoryName: 'AWS',
        name: data.categoryName || 'AWS',
        description: 'Acceso a Sistema AWS',
        accessLevel: data.accessLevel || data.roleName?.split(' - ')[0] || 'R',
        roleName: data.roleName,
        roleNames: data.roleNames,
        accessIds: data.accessIds,
      };
    });

    return Response.json({ accesses });
  } catch (error) {
    console.error('Error fetching user accesses:', error);
    return Response.json({ error: 'Failed to fetch accesses', details: String(error) }, { status: 500 });
  }
}
