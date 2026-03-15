import { NextResponse } from 'next/server';
import { getCacheStats } from '@/app/lib/cache';

/**
 * GET /api/cache/stats
 * Retorna estadísticas del cache
 */
export async function GET() {
  try {
    const stats = getCacheStats();
    return NextResponse.json(stats);
  } catch (error) {
    console.error('Error getting cache stats:', error);
    return NextResponse.json(
      { error: 'Error al obtener estadísticas del cache' },
      { status: 500 }
    );
  }
}
