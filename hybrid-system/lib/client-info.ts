/**
 * Client-side utilities to get user information
 * IP address, user agent, device fingerprint, etc.
 */

/**
 * Get client IP address
 * Note: This won't work in dev mode (localhost), returns a placeholder
 * In production, you'll need to use headers or a service like ipify
 */
export async function getClientIP(): Promise<string> {
  try {
    // Try to get from ipify API
    const response = await fetch('https://api.ipify.org?format=json');
    const data = await response.json();
    return data.ip || '127.0.0.1';
  } catch (error) {
    // Fallback to localhost in dev
    return '127.0.0.1';
  }
}

/**
 * Get user agent string
 */
export function getUserAgent(): string {
  return typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';
}

/**
 * Get device type
 */
export function getDeviceType(): 'desktop' | 'mobile' | 'tablet' {
  if (typeof navigator === 'undefined') return 'desktop';
  
  const ua = navigator.userAgent.toLowerCase();
  
  if (ua.includes('mobile') || ua.includes('android') || ua.includes('iphone')) {
    return 'mobile';
  } else if (ua.includes('tablet') || ua.includes('ipad')) {
    return 'tablet';
  }
  
  return 'desktop';
}

/**
 * Get browser name
 */
export function getBrowserName(): string {
  if (typeof navigator === 'undefined') return 'Unknown';
  
  const ua = navigator.userAgent.toLowerCase();
  
  if (ua.includes('chrome')) return 'Chrome';
  if (ua.includes('firefox')) return 'Firefox';
  if (ua.includes('safari')) return 'Safari';
  if (ua.includes('edge')) return 'Edge';
  if (ua.includes('opera')) return 'Opera';
  
  return 'Unknown';
}

/**
 * Get OS name
 */
export function getOSName(): string {
  if (typeof navigator === 'undefined') return 'Unknown';
  
  const ua = navigator.userAgent.toLowerCase();
  
  if (ua.includes('windows')) return 'Windows';
  if (ua.includes('mac')) return 'macOS';
  if (ua.includes('linux')) return 'Linux';
  if (ua.includes('android')) return 'Android';
  if (ua.includes('ios') || ua.includes('iphone') || ua.includes('ipad')) return 'iOS';
  
  return 'Unknown';
}

/**
 * Get comprehensive client info
 */
export async function getClientInfo() {
  const [ipAddress] = await Promise.all([getClientIP()]);
  
  return {
    ipAddress,
    userAgent: getUserAgent(),
    deviceType: getDeviceType(),
    browser: getBrowserName(),
    os: getOSName(),
  };
}
