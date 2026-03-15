/**
 * Asignación de Permisos por Nivel - Server Component
 * Carga datos de Firestore y pasa a componente cliente
 */

import { getPermissions, getSystems, getAllLevelPermissions } from '@/app/actions/access-control-actions';
import { LevelPermissionsClient } from './level-permissions-client';
import { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Asignación de Permisos por Nivel',
  description: 'Asignar permisos granulares a cada nivel de acceso (SA, A, RW, R, AU, X)',
};

export default async function LevelPermissionsPage() {
  const [permissionsResult, systemsResult, levelPermissionsResult] = await Promise.all([
    getPermissions(),
    getSystems(),
    getAllLevelPermissions('accessmatrix'),
  ]);

  const permissions = permissionsResult.success && permissionsResult.data ? permissionsResult.data : [];
  const systems = systemsResult.success && systemsResult.data ? systemsResult.data : [];
  const savedLevelPermissions = levelPermissionsResult.success && levelPermissionsResult.data ? levelPermissionsResult.data : {};

  return (
    <LevelPermissionsClient
      initialPermissions={permissions}
      initialSystems={systems}
      initialLevelPermissions={savedLevelPermissions}
    />
  );
}
