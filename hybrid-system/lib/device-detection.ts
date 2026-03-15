/**
 * Device Detection Utility
 * Detects device type, browser, OS from user agent
 */

export interface DeviceInfo {
  deviceName: string;
  browser: string;
  browserVersion: string;
  os: string;
  osVersion: string;
  deviceType: 'mobile' | 'tablet' | 'desktop';
  userAgent: string;
}

export function detectDevice(userAgent?: string): DeviceInfo {
  const ua = userAgent || (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  
  // Detect Browser
  let browser = 'Unknown';
  let browserVersion = '';
  
  if (ua.match(/edg/i)) {
    browser = 'Edge';
    const match = ua.match(/edg\/(\d+)/i);
    browserVersion = match ? match[1] : '';
  } else if (ua.match(/chrome|chromium|crios/i)) {
    browser = 'Chrome';
    const match = ua.match(/chrome\/(\d+)/i);
    browserVersion = match ? match[1] : '';
  } else if (ua.match(/firefox|fxios/i)) {
    browser = 'Firefox';
    const match = ua.match(/firefox\/(\d+)/i);
    browserVersion = match ? match[1] : '';
  } else if (ua.match(/safari/i) && !ua.match(/chrome/i)) {
    browser = 'Safari';
    const match = ua.match(/version\/(\d+)/i);
    browserVersion = match ? match[1] : '';
  } else if (ua.match(/opr\//i)) {
    browser = 'Opera';
    const match = ua.match(/opr\/(\d+)/i);
    browserVersion = match ? match[1] : '';
  } else if (ua.match(/trident/i)) {
    browser = 'Internet Explorer';
    const match = ua.match(/rv:(\d+)/i);
    browserVersion = match ? match[1] : '';
  }

  // Detect OS
  let os = 'Unknown';
  let osVersion = '';
  
  if (ua.match(/windows nt 10/i)) {
    os = 'Windows';
    osVersion = '10/11';
  } else if (ua.match(/windows nt 6.3/i)) {
    os = 'Windows';
    osVersion = '8.1';
  } else if (ua.match(/windows nt 6.2/i)) {
    os = 'Windows';
    osVersion = '8';
  } else if (ua.match(/windows nt 6.1/i)) {
    os = 'Windows';
    osVersion = '7';
  } else if (ua.match(/windows/i)) {
    os = 'Windows';
  } else if (ua.match(/macintosh|mac os x/i)) {
    os = 'macOS';
    const match = ua.match(/mac os x (\d+[._]\d+)/i);
    if (match) {
      osVersion = match[1].replace('_', '.');
    }
  } else if (ua.match(/iphone/i)) {
    os = 'iOS';
    const match = ua.match(/iphone os (\d+[._]\d+)/i);
    if (match) {
      osVersion = match[1].replace('_', '.');
    }
  } else if (ua.match(/ipad/i)) {
    os = 'iPadOS';
    const match = ua.match(/os (\d+[._]\d+)/i);
    if (match) {
      osVersion = match[1].replace('_', '.');
    }
  } else if (ua.match(/android/i)) {
    os = 'Android';
    const match = ua.match(/android (\d+\.?\d*)/i);
    osVersion = match ? match[1] : '';
  } else if (ua.match(/linux/i)) {
    os = 'Linux';
  }

  // Detect Device Type
  let deviceType: 'mobile' | 'tablet' | 'desktop' = 'desktop';
  let deviceName = '';
  
  if (ua.match(/iphone/i)) {
    deviceType = 'mobile';
    // Try to detect iPhone model
    if (ua.match(/iphone\s*(1[2-9]|[2-9]\d)/i)) {
      const match = ua.match(/iphone\s*(\d+)/i);
      deviceName = `iPhone ${match ? match[1] : ''}`;
    } else {
      deviceName = 'iPhone';
    }
  } else if (ua.match(/ipad/i)) {
    deviceType = 'tablet';
    deviceName = 'iPad';
  } else if (ua.match(/android/i)) {
    deviceType = ua.match(/mobile/i) ? 'mobile' : 'tablet';
    
    // Try to detect Android device brand
    if (ua.match(/samsung/i)) {
      if (ua.match(/galaxy\s*s(\d+)/i)) {
        const match = ua.match(/galaxy\s*s(\d+)/i);
        deviceName = `Samsung Galaxy S${match ? match[1] : ''}`;
      } else if (ua.match(/galaxy/i)) {
        deviceName = 'Samsung Galaxy';
      } else {
        deviceName = 'Samsung';
      }
    } else if (ua.match(/pixel/i)) {
      const match = ua.match(/pixel\s*(\d+)/i);
      deviceName = `Google Pixel${match ? ' ' + match[1] : ''}`;
    } else if (ua.match(/huawei/i)) {
      deviceName = 'Huawei';
    } else if (ua.match(/xiaomi/i)) {
      deviceName = 'Xiaomi';
    } else if (ua.match(/oneplus/i)) {
      deviceName = 'OnePlus';
    } else {
      deviceName = 'Android Device';
    }
  } else {
    deviceType = 'desktop';
    
    // Desktop device detection
    if (ua.match(/macintosh/i)) {
      if (ua.match(/macbook\s*air/i)) {
        deviceName = 'MacBook Air';
      } else if (ua.match(/macbook\s*pro/i)) {
        deviceName = 'MacBook Pro';
      } else if (ua.match(/macbook/i)) {
        deviceName = 'MacBook';
      } else if (ua.match(/imac/i)) {
        deviceName = 'iMac';
      } else if (ua.match(/mac\s*mini/i)) {
        deviceName = 'Mac Mini';
      } else {
        deviceName = 'Mac';
      }
    } else if (ua.match(/windows/i)) {
      if (ua.match(/surface/i)) {
        deviceName = 'Microsoft Surface';
      } else {
        deviceName = 'Windows PC';
      }
    } else if (ua.match(/linux/i)) {
      deviceName = 'Linux PC';
    } else {
      deviceName = 'Desktop';
    }
  }

  // Build full device name
  if (!deviceName) {
    deviceName = `${os} ${deviceType}`;
  }

  return {
    deviceName,
    browser,
    browserVersion,
    os,
    osVersion,
    deviceType,
    userAgent: ua,
  };
}

export function getDeviceDisplayName(info: DeviceInfo): string {
  let name = info.deviceName;
  
  if (info.browser && info.browser !== 'Unknown') {
    name += ` • ${info.browser}`;
    if (info.browserVersion) {
      name += ` ${info.browserVersion}`;
    }
  }
  
  if (info.os && info.os !== 'Unknown') {
    name += ` • ${info.os}`;
    if (info.osVersion) {
      name += ` ${info.osVersion}`;
    }
  }
  
  return name;
}
