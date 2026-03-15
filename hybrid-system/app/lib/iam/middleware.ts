/**
 * Middleware para proteger rutas API con validación de permisos
 * 
 * Uso en API routes:
 * ```typescript
 * export async function DELETE(request: NextRequest) {
 *   const userId = await getUserIdFromSession(request);
 *   await requirePermission(userId, 'accessmatrix.usuarios.delete');
 *   
 *   // Si llega aquí, el usuario tiene el permiso
 *   // ... lógica del endpoint
 * }
 * ```
 */

import { NextRequest, NextResponse } from 'next/server';
import { checkPermission, checkPermissionDetailed } from './check-permission';

export class PermissionDeniedError extends Error {
  public statusCode = 403;
  public permissionCode: string;

  constructor(permissionCode: string, message?: string) {
    super(message || `Permission denied: ${permissionCode}`);
    this.name = 'PermissionDeniedError';
    this.permissionCode = permissionCode;
  }
}

/**
 * Middleware que lanza error si el usuario no tiene el permiso
 * 
 * @param userId - ID del usuario
 * @param permissionCode - Código del permiso requerido
 * @throws PermissionDeniedError si el usuario no tiene el permiso
 * 
 * @example
 * ```typescript
 * export async function DELETE(request: NextRequest) {
 *   const userId = await getUserIdFromSession(request);
 *   await requirePermission(userId, 'accessmatrix.usuarios.delete');
 *   
 *   // Código protegido - solo se ejecuta si tiene permiso
 *   const result = await deleteUser(userId);
 *   return NextResponse.json(result);
 * }
 * ```
 */
export async function requirePermission(
  userId: string,
  permissionCode: string
): Promise<void> {
  const allowed = await checkPermission(userId, permissionCode);

  if (!allowed) {
    throw new PermissionDeniedError(
      permissionCode,
      `No tiene permiso para realizar esta acción: ${permissionCode}`
    );
  }
}

/**
 * Middleware que lanza error si el usuario no tiene al menos uno de los permisos
 * 
 * @param userId - ID del usuario
 * @param permissionCodes - Array de códigos de permisos (OR lógico)
 * @throws PermissionDeniedError si el usuario no tiene ninguno de los permisos
 */
export async function requireAnyPermission(
  userId: string,
  permissionCodes: string[]
): Promise<void> {
  const checks = await Promise.all(
    permissionCodes.map((code) => checkPermission(userId, code))
  );

  const hasAnyPermission = checks.some((allowed) => allowed);

  if (!hasAnyPermission) {
    throw new PermissionDeniedError(
      permissionCodes.join(' | '),
      `No tiene ninguno de los permisos requeridos: ${permissionCodes.join(', ')}`
    );
  }
}

/**
 * Middleware que lanza error si el usuario no tiene todos los permisos
 * 
 * @param userId - ID del usuario
 * @param permissionCodes - Array de códigos de permisos (AND lógico)
 * @throws PermissionDeniedError si el usuario no tiene todos los permisos
 */
export async function requireAllPermissions(
  userId: string,
  permissionCodes: string[]
): Promise<void> {
  const checks = await Promise.all(
    permissionCodes.map((code) => checkPermission(userId, code))
  );

  const missingPermissions = permissionCodes.filter((_, index) => !checks[index]);

  if (missingPermissions.length > 0) {
    throw new PermissionDeniedError(
      missingPermissions.join(' & '),
      `Faltan permisos requeridos: ${missingPermissions.join(', ')}`
    );
  }
}

/**
 * Helper para manejar errores de permisos en API routes
 * Convierte PermissionDeniedError en respuestas HTTP apropiadas
 * 
 * @example
 * ```typescript
 * export async function DELETE(request: NextRequest) {
 *   try {
 *     const userId = await getUserIdFromSession(request);
 *     await requirePermission(userId, 'accessmatrix.usuarios.delete');
 *     
 *     const result = await deleteUser(userId);
 *     return NextResponse.json(result);
 *   } catch (error) {
 *     return handlePermissionError(error);
 *   }
 * }
 * ```
 */
export function handlePermissionError(error: unknown): NextResponse {
  if (error instanceof PermissionDeniedError) {
    return NextResponse.json(
      {
        error: 'Permission denied',
        message: error.message,
        permissionCode: error.permissionCode,
      },
      { status: 403 }
    );
  }

  // Re-lanzar otros errores
  throw error;
}

/**
 * Wrapper de alto orden para proteger API routes completas
 * 
 * @example
 * ```typescript
 * export const DELETE = withPermission(
 *   'accessmatrix.usuarios.delete',
 *   async (request: NextRequest, userId: string) => {
 *     const result = await deleteUser(userId);
 *     return NextResponse.json(result);
 *   }
 * );
 * ```
 */
export function withPermission(
  permissionCode: string,
  handler: (request: NextRequest, userId: string) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    try {
      // TODO: Extraer userId de la sesión (implementar según tu auth)
      const userId = request.headers.get('x-user-id') || 'anonymous';

      await requirePermission(userId, permissionCode);

      return await handler(request, userId);
    } catch (error) {
      return handlePermissionError(error);
    }
  };
}

/**
 * Wrapper para múltiples permisos (OR)
 */
export function withAnyPermission(
  permissionCodes: string[],
  handler: (request: NextRequest, userId: string) => Promise<NextResponse>
) {
  return async (request: NextRequest): Promise<NextResponse> => {
    try {
      const userId = request.headers.get('x-user-id') || 'anonymous';

      await requireAnyPermission(userId, permissionCodes);

      return await handler(request, userId);
    } catch (error) {
      return handlePermissionError(error);
    }
  };
}
