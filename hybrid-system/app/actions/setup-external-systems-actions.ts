'use client';

/**
 * Client-side functions that call the API endpoint
 * The actual Firestore operations are handled by the server API route with Admin SDK
 */

export async function setupFirestoreForExternalSystems() {
  try {
    const response = await fetch('/api/setup-systems', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'setup' }),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        message: error.message || 'Error configurando Firestore',
      };
    }

    return await response.json();
  } catch (error) {
    console.error('Error setting up Firestore:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Error configurando Firestore',
    };
  }
}

export async function getUserAccess(email: string) {
  try {
    const response = await fetch('/api/setup-systems', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'getUserAccess', email }),
    });

    if (!response.ok) {
      const error = await response.json();
      return {
        success: false,
        message: error.message || 'Error obteniendo accesos',
      };
    }

    return await response.json();
  } catch (error) {
    console.error('Error getting user access:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Error obteniendo accesos',
    };
  }
}
