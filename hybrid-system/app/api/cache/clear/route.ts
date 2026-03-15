import { NextResponse } from 'next/server';
import { clearCache } from '@/app/lib/cache';

/**
 * POST /api/cache/clear
 * Limpia todo el cache
 */
export async function POST() {
  try {
    clearCache();
    return NextResponse.json({ success: true, message: 'Cache limpiado exitosamente' });
  } catch (error) {
    console.error('Error clearing cache:', error);
    return NextResponse.json(
      { error: 'Error al limpiar el cache' },
      { status: 500 }
    );
  }
}
