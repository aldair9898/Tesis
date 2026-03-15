/**
 * Device fingerprinting utility
 * Generates unique device identifiers for trusted device tracking
 */

import FingerprintJS from '@fingerprintjs/fingerprintjs';

let fpPromise: Promise<any> | null = null;

/**
 * Initializes the fingerprint library
 * Should be called once when the app loads
 */
export async function initFingerprint() {
  if (!fpPromise) {
    fpPromise = FingerprintJS.load();
  }
  return fpPromise;
}

/**
 * Generates a unique device fingerprint
 * This fingerprint remains consistent across sessions on the same device
 * 
 * @returns Promise<string> - Unique device identifier
 */
export async function getDeviceFingerprint(): Promise<string> {
  try {
    const fp = await initFingerprint();
    const result = await fp.get();
    return result.visitorId;
  } catch (error) {
    console.error('Error generating device fingerprint:', error);
    // Fallback to a simple identifier if fingerprinting fails
    return generateFallbackFingerprint();
  }
}

/**
 * Generates device information for display purposes
 * Shows browser, OS, and other details
 * 
 * @returns Promise<object> - Device information
 */
export async function getDeviceInfo(): Promise<{
  fingerprint: string;
  browser: string;
  os: string;
  device: string;
  lastSeen: string;
}> {
  try {
    const fp = await initFingerprint();
    const result = await fp.get();
    
    // Extract useful information
    const components = result.components;
    
    return {
      fingerprint: result.visitorId,
      browser: getBrowserInfo(components),
      os: getOSInfo(components),
      device: getDeviceType(),
      lastSeen: new Date().toISOString(),
    };
  } catch (error) {
    console.error('Error getting device info:', error);
    return {
      fingerprint: generateFallbackFingerprint(),
      browser: 'Unknown',
      os: 'Unknown',
      device: 'Unknown',
      lastSeen: new Date().toISOString(),
    };
  }
}

/**
 * Extracts browser information from fingerprint components
 */
function getBrowserInfo(components: any): string {
  try {
    const userAgent = navigator.userAgent;
    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Edge';
    return 'Unknown Browser';
  } catch {
    return 'Unknown Browser';
  }
}

/**
 * Extracts OS information from fingerprint components
 */
function getOSInfo(components: any): string {
  try {
    const userAgent = navigator.userAgent;
    if (userAgent.includes('Windows')) return 'Windows';
    if (userAgent.includes('Mac')) return 'macOS';
    if (userAgent.includes('Linux')) return 'Linux';
    if (userAgent.includes('Android')) return 'Android';
    if (userAgent.includes('iOS')) return 'iOS';
    return 'Unknown OS';
  } catch {
    return 'Unknown OS';
  }
}

/**
 * Determines device type (Desktop, Mobile, Tablet)
 */
function getDeviceType(): string {
  try {
    const userAgent = navigator.userAgent;
    if (/Mobile|Android|iPhone/i.test(userAgent)) return 'Mobile';
    if (/iPad|Tablet/i.test(userAgent)) return 'Tablet';
    return 'Desktop';
  } catch {
    return 'Desktop';
  }
}

/**
 * Generates a fallback fingerprint if FingerprintJS fails
 * Uses a combination of browser properties
 */
function generateFallbackFingerprint(): string {
  try {
    const nav = navigator;
    const screen = window.screen;
    
    const data = [
      nav.userAgent,
      nav.language,
      screen.width,
      screen.height,
      screen.colorDepth,
      new Date().getTimezoneOffset(),
    ].join('|');
    
    // Simple hash function
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }
    
    return Math.abs(hash).toString(36);
  } catch {
    // Ultimate fallback - random ID (not ideal but prevents crashes)
    return 'fallback-' + Math.random().toString(36).substring(2);
  }
}
