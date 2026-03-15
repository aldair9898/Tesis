/**
 * TOTP (Time-based One-Time Password) library
 * Provides functions to generate and verify TOTP codes for MFA
 * Uses otpauth library for secure TOTP implementation
 */

import { TOTP, Secret } from 'otpauth';

/**
 * Generates a new TOTP secret for a user
 * This secret should be stored securely in Firestore and never exposed to the client
 * 
 * @param userEmail - Email of the user for labeling
 * @param issuer - Name of the application (defaults to "Access Matrix")
 * @returns Object containing the secret, otpauth URL, and TOTP instance
 */
export function generateTOTPSecret(userEmail: string, issuer: string = 'Access Matrix') {
  // Create a new TOTP instance with secure defaults
  const totp = new TOTP({
    issuer: issuer,
    label: userEmail,
    algorithm: 'SHA1',      // Most compatible with authenticator apps
    digits: 6,              // Standard 6-digit code
    period: 30,             // Code changes every 30 seconds
  });

  return {
    secret: totp.secret.base32,  // Base32 encoded secret for storage
    otpauthURL: totp.toString(), // otpauth:// URL for QR code generation
    totp: totp,
  };
}

/**
 * Verifies a TOTP code provided by the user
 * Allows a window of ±1 period (30 seconds) to account for clock drift
 * 
 * @param secret - The user's TOTP secret (base32 encoded) from Firestore
 * @param token - The 6-digit code provided by the user
 * @returns true if the token is valid, false otherwise
 */
export function verifyTOTPToken(secret: string, token: string): boolean {
  try {
    console.log('🔐 Verificando código TOTP...');
    console.log('Secret (primeros 8 chars):', secret.substring(0, 8) + '...');
    console.log('Token recibido:', token);
    
    // Recreate the TOTP instance from the stored secret
    const totp = new TOTP({
      secret: Secret.fromBase32(secret),
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
    });

    // Generar el código actual para comparación (solo para debug)
    const currentCode = totp.generate();
    console.log('Código esperado actualmente:', currentCode);

    // Verify the token with a window of ±1 period (±30 seconds)
    // This allows for slight time differences between server and client
    const delta = totp.validate({
      token: token,
      window: 1, // Accept tokens from previous/current/next period
    });

    console.log('Delta de validación:', delta);
    console.log('¿Es válido?:', delta !== null);

    // delta is null if invalid, or a number indicating time drift
    return delta !== null;
  } catch (error) {
    console.error('❌ Error verifying TOTP token:', error);
    return false;
  }
}

/**
 * Generates the current TOTP code for testing purposes
 * DO NOT expose this function to the client
 * 
 * @param secret - The TOTP secret (base32 encoded)
 * @returns The current 6-digit TOTP code
 */
export function generateCurrentTOTPCode(secret: string): string {
  const totp = new TOTP({
    secret: Secret.fromBase32(secret),
    algorithm: 'SHA1',
    digits: 6,
    period: 30,
  });

  return totp.generate();
}
