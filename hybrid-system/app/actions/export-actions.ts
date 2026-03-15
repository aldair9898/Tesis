"use server";

import { logExport } from './security-logging-actions';
import { getClientIP, getClientUserAgent } from './security-logging-actions';

/**
 * Server action to log export activities
 * Should be called when data is being exported
 * @param userId - Firebase UID of the user performing export
 * @param userEmail - Email of the user
 * @param userName - Full name of the user
 * @param exportType - Type of export (Excel, CSV, PDF)
 * @param moduleName - Module being exported from
 * @param recordCount - Number of records exported
 */
export async function recordExport(
  userId: string,
  userEmail: string,
  userName: string,
  exportType: string,
  moduleName: string,
  recordCount: number
) {
  try {
    console.log(`[recordExport] Server action called for:`, { userId, userEmail, userName, exportType, moduleName, recordCount });
    
    const ipAddress = await getClientIP();
    const userAgent = await getClientUserAgent();

    console.log(`[recordExport] 📍 IP: ${ipAddress}`);
    console.log(`[recordExport] 🌐 UserAgent: ${userAgent?.substring(0, 80)}...`);

    const result = await logExport(
      userId,
      userEmail,
      userName,
      exportType,
      moduleName,
      recordCount,
      ipAddress,
      userAgent
    );

    console.log(`[recordExport] ✅ Export logged successfully`);
    return { success: true };
  } catch (error) {
    console.error('[recordExport] ❌ Error recording export:', error);
    return { success: false, error: String(error) };
  }
}
