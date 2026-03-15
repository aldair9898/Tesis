/**
 * Ejemplo de API route protegida con middleware de permisos
 * 
 * Endpoints:
 * - GET /api/demo/users - Requiere: accessmatrix.usuarios.read_list
 * - POST /api/demo/users - Requiere: accessmatrix.usuarios.create
 * - DELETE /api/demo/users/[id] - Requiere: accessmatrix.usuarios.delete
 */

import { NextRequest, NextResponse } from 'next/server';
import { requirePermission, handlePermissionError } from '@/app/lib/iam/middleware';

/**
 * GET - Listar usuarios (requiere permiso de lectura)
 */
export async function GET(request: NextRequest) {
  try {
    // TODO: Obtener userId de la sesión real
    const userId = request.nextUrl.searchParams.get('userId') || 'anonymous';

    // Validar permiso
    await requirePermission(userId, 'accessmatrix.usuarios.read_list');

    // Si pasa la validación, ejecutar lógica del endpoint
    const users = [
      { id: '1', name: 'Juan Pérez', role: 'Analista' },
      { id: '2', name: 'María García', role: 'Admin' },
    ];

    return NextResponse.json({
      success: true,
      data: users,
      message: 'Usuarios obtenidos exitosamente',
    });
  } catch (error) {
    return handlePermissionError(error);
  }
}

/**
 * POST - Crear usuario (requiere permiso de escritura)
 */
export async function POST(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId') || 'anonymous';

    // Validar permiso
    await requirePermission(userId, 'accessmatrix.usuarios.create');

    const body = await request.json();

    // Lógica de creación (simulada)
    const newUser = {
      id: Date.now().toString(),
      name: body.name,
      role: body.role,
    };

    return NextResponse.json({
      success: true,
      data: newUser,
      message: 'Usuario creado exitosamente',
    }, { status: 201 });
  } catch (error) {
    return handlePermissionError(error);
  }
}

/**
 * DELETE - Eliminar usuario (requiere permiso de eliminación)
 */
export async function DELETE(request: NextRequest) {
  try {
    const userId = request.nextUrl.searchParams.get('userId') || 'anonymous';
    const targetUserId = request.nextUrl.searchParams.get('targetUserId');

    if (!targetUserId) {
      return NextResponse.json(
        { error: 'targetUserId is required' },
        { status: 400 }
      );
    }

    // Validar permiso
    await requirePermission(userId, 'accessmatrix.usuarios.delete');

    // Lógica de eliminación (simulada)
    return NextResponse.json({
      success: true,
      message: `Usuario ${targetUserId} eliminado exitosamente`,
    });
  } catch (error) {
    return handlePermissionError(error);
  }
}
