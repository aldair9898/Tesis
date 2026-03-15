import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/src/firebase/init-server-stub';

export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    const { firestore } = await getDb();

    // Get all devices for this user
    const devicesSnapshot = await firestore
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .get();

    // Delete all devices in a batch
    const batch = firestore.batch();
    devicesSnapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    await batch.commit();

    // Update user document to reflect no trusted devices
    await firestore.collection('users').doc(userId).update({
      trustedDevicesCount: 0,
      updatedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      message: 'All devices deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting all devices:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to delete all devices',
      },
      { status: 500 }
    );
  }
}
