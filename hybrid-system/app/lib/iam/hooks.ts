/**
 * React Hook para validar permisos en componentes del cliente
 * 
 * Uso en componentes:
 * ```tsx
 * const { hasPermission, isLoading } = usePermission('accessmatrix.usuarios.delete');
 * 
 * if (isLoading) return <Spinner />;
 * 
 * return (
 *   <button disabled={!hasPermission}>
 *     Eliminar Usuario
 *   </button>
 * );
 * ```
 */

'use client';

import { useEffect, useState } from 'react';

export interface UsePermissionResult {
  hasPermission: boolean;
  isLoading: boolean;
  error: Error | null;
  checkAgain: () => void;
}

export interface UsePermissionsResult {
  permissions: Record<string, boolean>;
  isLoading: boolean;
  error: Error | null;
  checkAgain: () => void;
}

/**
 * Hook para verificar un solo permiso
 * 
 * @param permissionCode - Código del permiso a verificar
 * @param userId - ID del usuario (opcional, se obtiene del contexto de auth)
 * @returns Objeto con hasPermission, isLoading, error
 * 
 * @example
 * ```tsx
 * function DeleteButton({ userId }: { userId: string }) {
 *   const { hasPermission, isLoading } = usePermission(
 *     'accessmatrix.usuarios.delete',
 *     userId
 *   );
 * 
 *   if (isLoading) return <Spinner />;
 *   if (!hasPermission) return null;
 * 
 *   return <button onClick={handleDelete}>Eliminar</button>;
 * }
 * ```
 */
export function usePermission(
  permissionCode: string,
  userId?: string
): UsePermissionResult {
  const [hasPermission, setHasPermission] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function checkPermission() {
      if (!userId) {
        // TODO: Obtener userId del contexto de auth
        console.warn('usePermission: userId no proporcionado');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(
          `/api/iam/check-permission?userId=${userId}&permissionCode=${permissionCode}`
        );

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();

        if (isMounted) {
          setHasPermission(data.allowed);
          setIsLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err : new Error('Unknown error'));
          setHasPermission(false);
          setIsLoading(false);
        }
      }
    }

    checkPermission();

    return () => {
      isMounted = false;
    };
  }, [permissionCode, userId, refreshKey]);

  const checkAgain = () => setRefreshKey((prev) => prev + 1);

  return { hasPermission, isLoading, error, checkAgain };
}

/**
 * Hook para verificar múltiples permisos a la vez
 * 
 * @param permissionCodes - Array de códigos de permisos
 * @param userId - ID del usuario
 * @returns Objeto con mapa de permisos, isLoading, error
 * 
 * @example
 * ```tsx
 * function UserActions({ userId }: { userId: string }) {
 *   const { permissions, isLoading } = usePermissions(
 *     ['accessmatrix.usuarios.update', 'accessmatrix.usuarios.delete'],
 *     userId
 *   );
 * 
 *   if (isLoading) return <Spinner />;
 * 
 *   return (
 *     <>
 *       {permissions['accessmatrix.usuarios.update'] && (
 *         <button>Editar</button>
 *       )}
 *       {permissions['accessmatrix.usuarios.delete'] && (
 *         <button>Eliminar</button>
 *       )}
 *     </>
 *   );
 * }
 * ```
 */
export function usePermissions(
  permissionCodes: string[],
  userId?: string
): UsePermissionsResult {
  const [permissions, setPermissions] = useState<Record<string, boolean>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function checkPermissions() {
      if (!userId) {
        console.warn('usePermissions: userId no proporcionado');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const checks = await Promise.all(
          permissionCodes.map(async (code) => {
            const response = await fetch(
              `/api/iam/check-permission?userId=${userId}&permissionCode=${code}`
            );

            if (!response.ok) {
              throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            return { code, allowed: data.allowed };
          })
        );

        if (isMounted) {
          const permissionsMap: Record<string, boolean> = {};
          checks.forEach(({ code, allowed }) => {
            permissionsMap[code] = allowed;
          });

          setPermissions(permissionsMap);
          setIsLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err : new Error('Unknown error'));
          setIsLoading(false);
        }
      }
    }

    checkPermissions();

    return () => {
      isMounted = false;
    };
  }, [permissionCodes.join(','), userId, refreshKey]);

  const checkAgain = () => setRefreshKey((prev) => prev + 1);

  return { permissions, isLoading, error, checkAgain };
}

/**
 * Hook para obtener todos los permisos efectivos de un usuario
 * 
 * @param userId - ID del usuario
 * @param systemId - ID del sistema (opcional)
 * @returns Objeto con lista de permisos, isLoading, error
 * 
 * @example
 * ```tsx
 * function PermissionsList({ userId }: { userId: string }) {
 *   const { permissions, isLoading } = useEffectivePermissions(userId, 'accessmatrix');
 * 
 *   if (isLoading) return <Spinner />;
 * 
 *   return (
 *     <ul>
 *       {permissions.map(p => (
 *         <li key={p.code}>{p.code}</li>
 *       ))}
 *     </ul>
 *   );
 * }
 * ```
 */
export function useEffectivePermissions(userId?: string, systemId?: string) {
  const [permissions, setPermissions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let isMounted = true;

    async function fetchPermissions() {
      if (!userId) {
        console.warn('useEffectivePermissions: userId no proporcionado');
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const url = systemId
          ? `/api/iam/effective-permissions?userId=${userId}&systemId=${systemId}`
          : `/api/iam/effective-permissions?userId=${userId}`;

        const response = await fetch(url);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();

        if (isMounted) {
          setPermissions(data.permissions || []);
          setIsLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err : new Error('Unknown error'));
          setIsLoading(false);
        }
      }
    }

    fetchPermissions();

    return () => {
      isMounted = false;
    };
  }, [userId, systemId, refreshKey]);

  const checkAgain = () => setRefreshKey((prev) => prev + 1);

  return { permissions, isLoading, error, checkAgain };
}
