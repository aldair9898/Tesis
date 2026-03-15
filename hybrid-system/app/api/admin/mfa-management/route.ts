import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/src/firebase/init-server-stub';

export async function GET(request: NextRequest) {
  try {
    const { firestore } = await getDb();

    // Get all users from Firestore
    const usersSnapshot = await firestore.collection('users').get();
    
    const users = await Promise.all(
      usersSnapshot.docs.map(async (doc) => {
        const data = doc.data();
        
        // Count trusted devices for this user
        const devicesSnapshot = await doc.ref.collection('trustedDevices').get();
        const trustedDevicesCount = devicesSnapshot.size;
        
        return {
          userId: doc.id,
          email: data.email,
          firstName: data.firstName,
          lastName: data.lastName,
          mfaEnabled: !!data.mfaEnabled,
          mfaEnabledAt: data.mfaEnabledAt || null,
          trustedDevicesCount,
          lastSignIn: data.lastSignIn || null,
        };
      })
    );

    return NextResponse.json({
      success: true,
      users,
    });
  } catch (error) {
    console.error('Error fetching MFA management data:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch MFA management data',
      },
      { status: 500 }
    );
  }
}
