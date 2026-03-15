/**
 * Matriz de Permisos - Server Component
 * Carga datos de Firestore y pasa a componente cliente
 */

import { getPermissions, getResources, getSystems } from '@/app/actions/access-control-actions';
import { PermissionMatrixClient } from './permission-matrix-client';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Matriz de Permisos',
  description: 'Visualización matricial de permisos por recurso y acción',
};

export default async function PermissionMatrixPage() {
  const [permissionsResult, resourcesResult, systemsResult] = await Promise.all([
    getPermissions(),
    getResources(),
    getSystems(),
  ]);

  const permissions = permissionsResult.success && permissionsResult.data ? permissionsResult.data : [];
  const resources = resourcesResult.success && resourcesResult.data ? resourcesResult.data : [];
  const systems = systemsResult.success && systemsResult.data ? systemsResult.data : [];

  return (
    <PermissionMatrixClient
      initialPermissions={permissions}
      initialResources={resources}
      initialSystems={systems}
    />
  );
}
