/**
 * QR Code generator for TOTP setup
 * Generates QR codes that can be scanned by authenticator apps
 */

import QRCode from 'qrcode';

/**
 * Generates a QR code as a data URL for the TOTP otpauth URL
 * This can be displayed directly in an <img> tag
 * 
 * @param otpauthURL - The otpauth:// URL from TOTP generation
 * @returns Promise<string> - Data URL of the QR code image
 */
export async function generateQRCode(otpauthURL: string): Promise<string> {
  try {
    // Generate QR code as data URL with optimal settings
    const qrCodeDataURL = await QRCode.toDataURL(otpauthURL, {
      errorCorrectionLevel: 'M', // Medium error correction
      margin: 1,
      width: 300, // 300x300 pixels - good size for display
      color: {
        dark: '#000000',  // Black dots
        light: '#FFFFFF', // White background
      },
    });

    return qrCodeDataURL;
  } catch (error) {
    console.error('Error generating QR code:', error);
    throw new Error('Failed to generate QR code');
  }
}

/**
 * Generates a QR code as a buffer (for server-side processing)
 * Useful if you need to save the QR code to a file
 * 
 * @param otpauthURL - The otpauth:// URL from TOTP generation
 * @returns Promise<Buffer> - PNG image buffer
 */
export async function generateQRCodeBuffer(otpauthURL: string): Promise<Buffer> {
  try {
    const buffer = await QRCode.toBuffer(otpauthURL, {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 300,
    });

    return buffer;
  } catch (error) {
    console.error('Error generating QR code buffer:', error);
    throw new Error('Failed to generate QR code buffer');
  }
}
