import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/src/firebase/init-server-stub';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');

    if (!userId) {
      return NextResponse.json(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    const { firestore } = await getDb();

    // Get user devices from Firestore
    const devicesSnapshot = await firestore
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .get();

    const devices = devicesSnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        deviceFingerprint: data.deviceFingerprint || doc.id,
        deviceName: data.deviceName || 'Unknown Device',
        browser: data.browser || data.browserInfo || 'Unknown',
        os: data.os || 'Unknown',
        deviceType: data.deviceType || 'unknown',
        addedAt: data.addedAt || data.trustedAt || new Date().toISOString(),
        lastUsed: data.lastUsed || new Date().toISOString(),
        ipAddress: data.ipAddress,
        location: data.location,
      };
    });

    return NextResponse.json({
      success: true,
      devices,
    });
  } catch (error) {
    console.error('Error fetching user devices:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch user devices',
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId, deviceId } = await request.json();

    if (!userId || !deviceId) {
      return NextResponse.json(
        { success: false, error: 'User ID and Device ID are required' },
        { status: 400 }
      );
    }

    const { firestore } = await getDb();

    // Delete specific device
    await firestore
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .doc(deviceId)
      .delete();

    return NextResponse.json({
      success: true,
      message: 'Device deleted successfully',
    });
  } catch (error) {
    console.error('Error deleting device:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to delete device',
      },
      { status: 500 }
    );
  }
}
