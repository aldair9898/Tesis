import { NextRequest, NextResponse } from 'next/server';

/**
 * Debug endpoint to test connectivity and data
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, password } = body;

    console.log('[DEBUG] Calling hybrid-system verify endpoint...');
    console.log('[DEBUG] Email:', email);
    console.log('[DEBUG] Password length:', password?.length);

    // Call verify endpoint
    const response = await fetch('http://localhost:3000/api/verify-system-access', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: email.toLowerCase(),
        password,
        systemName: 'AWS',
      }),
    });

    const data = await response.json();
    
    console.log('[DEBUG] Response status:', response.status);
    console.log('[DEBUG] Response data:', JSON.stringify(data, null, 2));

    return NextResponse.json({
      success: true,
      status: response.status,
      data: data,
    });
  } catch (error) {
    console.error('[DEBUG] Error:', error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}
