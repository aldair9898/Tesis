/**
 * API endpoint to mark a device as trusted after successful MFA verification
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase-admin';

export async function POST(request: NextRequest) {
  try {
    const { userId, deviceFingerprint, trustDevice } = await request.json();

    if (!userId || !deviceFingerprint) {
      return NextResponse.json(
        { error: 'userId and deviceFingerprint are required' },
        { status: 400 }
      );
    }

    // If user doesn't want to trust the device, just return success
    if (!trustDevice) {
      return NextResponse.json({ success: true, trusted: false });
    }

    // Get device info from headers
    const userAgent = request.headers.get('user-agent') || 'Unknown';
    const ipAddress = request.headers.get('x-forwarded-for')?.split(',')[0] || 
                      request.headers.get('x-real-ip') || 
                      'Unknown';

    // Parse user agent for browser and OS info
    const browserMatch = userAgent.match(/(Chrome|Firefox|Safari|Edge|Opera)\/[\d.]+/i);
    const browser = browserMatch ? browserMatch[1] : 'Unknown';
    
    let os = 'Unknown';
    if (userAgent.includes('Windows')) os = 'Windows';
    else if (userAgent.includes('Mac')) os = 'macOS';
    else if (userAgent.includes('Linux')) os = 'Linux';
    else if (userAgent.includes('Android')) os = 'Android';
    else if (userAgent.includes('iOS')) os = 'iOS';

    let deviceType = 'desktop';
    if (userAgent.includes('Mobile')) deviceType = 'mobile';
    else if (userAgent.includes('Tablet')) deviceType = 'tablet';

    const now = new Date().toISOString();
    
    // Use deviceFingerprint as document ID to avoid duplicates
    const deviceRef = db
      .collection('users')
      .doc(userId)
      .collection('trustedDevices')
      .doc(deviceFingerprint);
    
    const deviceDoc = await deviceRef.get();

    const deviceData = {
      deviceFingerprint: deviceFingerprint,
      deviceName: `${browser} en ${os}`,
      browser,
      os,
      deviceType,
      ipAddress,
      isTrusted: true,
      lastUsed: now,
      lastSeen: now,
      updatedAt: now,
    };

    if (deviceDoc.exists) {
      // Update existing device
      await deviceRef.update({
        ...deviceData,
      });
      console.log('✅ Dispositivo existente actualizado:', deviceFingerprint);
    } else {
      // Create new trusted device
      await deviceRef.set({
        ...deviceData,
        addedAt: now,
        firstSeen: now,
        createdAt: now,
      });
      console.log('✅ Nuevo dispositivo confiable creado:', deviceFingerprint);
    }

    return NextResponse.json({
      success: true,
      trusted: true,
      message: 'Dispositivo marcado como confiable',
    });
  } catch (error: any) {
    console.error('Error marking device as trusted:', error);
    return NextResponse.json(
      { error: 'Internal server error', success: false },
      { status: 500 }
    );
  }
}
