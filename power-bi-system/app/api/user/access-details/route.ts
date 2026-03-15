/**
 * API Endpoint: Obtener Detalles de Acceso del Usuario en Power BI
 * POST /api/user/access-details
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
      return Response.json({ accessDetails: null });
    }

    const userId = userSnapshot.docs[0].id;

    // Get Power BI system access details for this user
    const systemAccessRef = adminDb.collection(`users/${userId}/systemAccess`);
    const systemAccessSnapshot = await systemAccessRef
      .where('categoryName', '==', 'Power BI')
      .limit(1)
      .get();

    if (systemAccessSnapshot.empty) {
      return Response.json({ accessDetails: null });
    }

    const accessData = systemAccessSnapshot.docs[0].data();

    // Format timestamps
    const formatDate = (timestamp: any) => {
      if (!timestamp) return null;
      try {
        let date;
        if (timestamp.toDate) {
          date = timestamp.toDate();
        } else if (typeof timestamp === 'string') {
          date = new Date(timestamp);
        } else {
          return null;
        }
        return date.toLocaleDateString('es-ES', {
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        });
      } catch (e) {
        return null;
      }
    };

    const accessDetails = {
      // IDs de acceso específicos
      accessIds: accessData.accessIds || [],
      
      // Fechas - NOMBRES CORRECTOS DE FIRESTORE
      grantedDate: formatDate(accessData.grantedAt || accessData.created),
      expiryDate: formatDate(accessData.expiresAt || accessData.expires) || null,
      
      // Último acceso
      lastLogin: formatDate(accessData.lastSuccessfulLoginTime),
      lastFailedLogin: formatDate(accessData.lastFailedLoginTime),
      failedAttempts: accessData.failedLoginAttempts || 0,
      
      // Estado
      isActive: accessData.isActive !== false,
      isLocked: accessData.isLocked === true,
      requiresPasswordChange: accessData.requiresPasswordChange === true,
      
      // Metadatos
      roleName: accessData.roleName,
      grantedBy: accessData.grantedBy || 'Sistema',
    };

    return Response.json({ accessDetails });
  } catch (error) {
    console.error('Error fetching access details:', error);
    return Response.json({ error: 'Failed to fetch access details' }, { status: 500 });
  }
}
