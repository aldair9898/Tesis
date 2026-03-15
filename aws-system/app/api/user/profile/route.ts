/**
 * API Endpoint: Obtener Perfil del Usuario
 * POST /api/user/profile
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
      return Response.json({ profile: null });
    }

    const userDoc = userSnapshot.docs[0];
    const userId = userDoc.id;
    const userData = userDoc.data();

    // Get system access info (AWS system ONLY)
    const systemAccessRef = adminDb.collection(`users/${userId}/systemAccess`);
    const systemAccessSnapshot = await systemAccessRef
      .where('categoryName', '==', 'AWS')
      .get();

    let profile = {
      name: (userData.firstName || '') + ' ' + (userData.lastName || ''),
      description: 'Perfil en Sistema AWS',
      permissions: [] as string[],
      role: userData.role,
      status: userData.status,
      createdAt: userData.createdAt,
    };

    // Extract permissions from AWS system accesses only
    systemAccessSnapshot.docs.forEach((doc) => {
      const data = doc.data();
      if (data.roleName) {
        profile.permissions.push(data.roleName);
      }
      if (data.roleNames && Array.isArray(data.roleNames)) {
        profile.permissions.push(...data.roleNames);
      }
    });

    // Remove duplicates
    profile.permissions = Array.from(new Set(profile.permissions));

    return Response.json({ profile });
  } catch (error) {
    console.error('Error fetching user profile:', error);
    return Response.json({ error: 'Failed to fetch profile', details: String(error) }, { status: 500 });
  }
}
