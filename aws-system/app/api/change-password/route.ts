import { NextRequest, NextResponse } from 'next/server';

/**
 * POST /api/change-password
 * Changes user password by calling hybrid-system API
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, currentPassword, newPassword } = body;

    if (!email || !currentPassword || !newPassword) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields' },
        { status: 400 }
      );
    }

    console.log('[CHANGE_PASSWORD] Changing password for:', email);

    // Call hybrid-system API to change password
    const response = await fetch('http://localhost:3000/api/change-password', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email.toLowerCase(),
        currentPassword,
        newPassword,
        systemName: 'AWS',
      }),
    });

    console.log('[CHANGE_PASSWORD] Response status:', response.status);

    if (!response.ok) {
      const errorData = await response.json();
      console.error('[CHANGE_PASSWORD] Error:', errorData);
      return NextResponse.json(
        { success: false, error: errorData.error || 'Failed to change password' },
        { status: response.status }
      );
    }

    const data = await response.json();
    console.log('[CHANGE_PASSWORD] ✓ Password changed successfully');

    return NextResponse.json(
      { success: true, message: 'Password changed successfully' },
      { status: 200 }
    );
  } catch (error) {
    console.error('[CHANGE_PASSWORD] Error:', error);
    return NextResponse.json(
      { success: false, error: 'Error changing password' },
      { status: 500 }
    );
  }
}
