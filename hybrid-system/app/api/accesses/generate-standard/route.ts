/**
 * API: Generar accesos estándar para todos los sistemas
 * 
 * POST /api/accesses/generate-standard
 * 
 * Body (JSON):
 * {
 *   "createdBy": "user@example.com"
 * }
 * 
 * Genera automáticamente 4 accesos (A, R, RW, X) para cada sistema existente
 */

import { NextRequest, NextResponse } from 'next/server';
import { generateStandardAccessesForAllSystems } from '@/app/actions/access-management-actions';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const { createdBy } = body;

    if (!createdBy) {
      return NextResponse.json({
        success: false,
        message: 'El parámetro "createdBy" es requerido',
      }, {
        status: 400,
      });
    }

    console.log(`🔧 Generando accesos estándar para usuario: ${createdBy}`);

    const result = await generateStandardAccessesForAllSystems(createdBy);

    return NextResponse.json({
      success: result.success,
      message: result.message,
      data: result.data || null,
      error: result.error || null,
    }, {
      status: result.success ? 200 : 400,
    });
  } catch (error) {
    console.error('❌ Error al generar accesos:', error);
    return NextResponse.json({
      success: false,
      message: 'Error al generar accesos estándar',
      error: error instanceof Error ? error.message : 'Error desconocido',
    }, {
      status: 500,
    });
  }
}
