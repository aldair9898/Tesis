/**
 * API: Crear accesos en bulk
 * 
 * POST /api/accesses/bulk-create
 * 
 * Body (JSON): Array de accesos
 */

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase-admin';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { accesses } = body;

    if (!accesses || !Array.isArray(accesses) || accesses.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'El body debe contener un array "accesses" con los accesos a crear',
      }, {
        status: 400,
      });
    }

    let created = 0;
    let skipped = 0;
    const errors: string[] = [];

    console.log(`🔧 Creando ${accesses.length} accesos en bulk...`);

    for (const access of accesses) {
      try {
        const { name, description, categoryId, createdBy } = access;

        if (!name || !categoryId || !createdBy) {
          errors.push(`Acceso inválido: falta name, categoryId o createdBy`);
          skipped++;
          continue;
        }

        // Verificar si existe
        const existing = await db
          .collection('accesses')
          .where('categoryId', '==', categoryId)
          .where('name', '==', name)
          .limit(1)
          .get();

        if (existing.empty) {
          await db.collection('accesses').add({
            name,
            description: description || '',
            categoryId,
            createdAt: new Date().toISOString(),
            createdBy,
          });
          created++;
          console.log(`✅ Creado: ${name}`);
        } else {
          skipped++;
          console.log(`⏭️ Ya existe: ${name}`);
        }
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Error desconocido';
        errors.push(`Error al crear acceso: ${msg}`);
        skipped++;
      }
    }

    return NextResponse.json({
      success: true,
      message: `Se crearon ${created} accesos. ${skipped} fueron saltados.`,
      data: {
        created,
        skipped,
        total: accesses.length,
        errors: errors.length > 0 ? errors : null,
      },
    }, {
      status: 200,
    });
  } catch (error) {
    console.error('❌ Error en bulk create:', error);
    return NextResponse.json({
      success: false,
      message: 'Error al crear accesos en bulk',
      error: error instanceof Error ? error.message : 'Error desconocido',
    }, {
      status: 500,
    });
  }
}
