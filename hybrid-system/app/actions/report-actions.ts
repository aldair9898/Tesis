"use server";

import { getDb } from '@/src/firebase/init-server-stub';
import type { AuditLog } from '@/app/lib/definitions';

function escapeCsvField(field: any): string {
    if (field === null || field === undefined) {
        return '';
    }
    const stringField = typeof field === 'object' ? JSON.stringify(field) : String(field);
    // If the field contains a comma, a quote, or a newline, wrap it in double quotes.
    if (/[",\r\n]/.test(stringField)) {
        // Within a double-quoted field, double up any existing double quotes.
        return `"${stringField.replace(/"/g, '""')}"`;
    }
    return stringField;
}

export async function generateAuditReportCsv(dateRange?: { from: Date, to: Date }): Promise<{ csv: string | null, error?: string }> {
    
    try {
        const { firestore } = await getDb();
        let query: FirebaseFirestore.Query<FirebaseFirestore.DocumentData> = firestore.collection('auditLogs').orderBy('timestamp', 'desc');

        if (dateRange && dateRange.from) {
            // Firestore timestamps can be ISO strings or Timestamps. Handle both.
            const startDate = new Date(dateRange.from);
            // The 'to' date should be inclusive of the entire day.
            const endDate = dateRange.to ? new Date(dateRange.to) : new Date();
            endDate.setHours(23, 59, 59, 999);

             query = query.where('timestamp', '>=', startDate.toISOString()).where('timestamp', '<=', endDate.toISOString());
        }

        const snapshot = await query.get();
        if (snapshot.empty) {
            return { csv: null, error: "No hay datos para exportar en el rango seleccionado." };
        }

        const logs = snapshot.docs.map(doc => doc.data() as AuditLog);

        const headers = ['ID', 'Timestamp', 'Actor ID', 'Actor Email', 'Action', 'Target Type', 'Target ID', 'Details'];
        const csvRows = [headers.join(',')];

        logs.forEach(log => {
            const row = [
                log.id,
                log.timestamp,
                log.actorId,
                log.actorEmail,
                log.action,
                log.targetType,
                log.targetId,
                escapeCsvField(log.details)
            ];
            csvRows.push(row.join(','));
        });

        return { csv: csvRows.join('\n') };

    } catch (error: any) {
        console.error("Error generating audit report:", error);
        return { csv: null, error: error.message || "Un error desconocido ocurrió al generar el reporte." };
    }
}
