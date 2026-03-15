/**
 * API endpoint to check if a user has MFA enabled
 * This is called during login to determine if MFA verification is needed
 * Also checks if the current device is trusted to skip MFA verification
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase-admin';
import crypto from 'crypto';

/**
 * Generate a device fingerprint based on headers
 */
function generateDeviceFingerprint(request: NextRequest): string {
  const userAgent = request.headers.get('user-agent') || '';
  const acceptLanguage = request.headers.get('accept-language') || '';
  const acceptEncoding = request.headers.get('accept-encoding') || '';
  
  // Create a hash from device characteristics
  const fingerprint = crypto
    .createHash('sha256')
    .update(userAgent + acceptLanguage + acceptEncoding)
    .digest('hex');
  
  return fingerprint;
}

export async function POST(request: NextRequest) {
  try {
    const { userId } = await request.json();

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    // Get user document from Firestore
    const userDoc = await db.collection('users').doc(userId).get();

    if (!userDoc.exists) {
      return NextResponse.json(
        { mfaEnabled: false, requireMFA: false },
        { status: 200 }
      );
    }

    const userData = userDoc.data();
    const mfaEnabled = userData?.mfaEnabled === true;

    // If MFA is not enabled, no need to check trusted devices
    if (!mfaEnabled) {
      return NextResponse.json({
        mfaEnabled: false,
        requireMFA: false,
      });
    }

    // Generate device fingerprint
    const deviceFingerprint = generateDeviceFingerprint(request);
    console.log('🔍 Verificando dispositivo:', deviceFingerprint.substring(0, 16) + '...');

    // Check if this device is already trusted using document ID
    const trustedDeviceDoc = await db
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .doc(deviceFingerprint)
      .get();

    const isDeviceTrusted = trustedDeviceDoc.exists && trustedDeviceDoc.data()?.isTrusted === true;
    
    if (isDeviceTrusted) {
      console.log('✅ Dispositivo es confiable, saltando MFA');
    } else {
      console.log('❌ Dispositivo NO es confiable, requiere MFA');
    }

    return NextResponse.json({
      mfaEnabled: true,
      requireMFA: !isDeviceTrusted, // Only require MFA if device is not trusted
      deviceFingerprint, // Return fingerprint to use when marking as trusted
    });
  } catch (error: any) {
    console.error('Error checking MFA status:', error);
    return NextResponse.json(
      { error: 'Internal server error', mfaEnabled: false, requireMFA: true },
      { status: 500 }
    );
  }
}
