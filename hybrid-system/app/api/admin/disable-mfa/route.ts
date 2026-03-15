import { NextRequest, NextResponse } from 'next/server';
import { getDb } from '@/src/firebase/init-server-stub';
import { getAuth } from 'firebase-admin/auth';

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
    const auth = getAuth();

    // Update user document to disable MFA
    await firestore.collection('users').doc(userId).update({
      mfaEnabled: false,
      mfaMethod: 'none',
      updatedAt: new Date().toISOString(),
    });

    // Try to update custom claims if possible
    try {
      const user = await auth.getUser(userId);
      const currentClaims = user.customClaims || {};
      
      // Remove MFA from claims
      const updatedClaims = { ...currentClaims };
      delete updatedClaims.mfaEnabled;
      delete updatedClaims.mfaMethod;
      
      await auth.setCustomUserClaims(userId, updatedClaims);
    } catch (error) {
      // If we can't update claims, continue anyway
      console.warn('Could not update auth claims for user:', userId, error);
    }

    return NextResponse.json({
      success: true,
      message: 'MFA disabled successfully',
    });
  } catch (error) {
    console.error('Error disabling MFA:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to disable MFA',
      },
      { status: 500 }
    );
  }
}
