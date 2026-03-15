/**
 * Página de Asignar Permisos
 * Gestión de asignación de perfiles y permisos a usuarios
 */

import { Metadata } from 'next';
import { AssignPermissionsClient } from './assign-permissions-client';
import { getUsersWithProfiles, getAccessProfiles } from '@/app/actions/access-control-actions';

export const metadata: Metadata = {
  title: 'Asignar Permisos',
  description: 'Gestión de permisos individuales por usuario',
};

export default async function AssignPermissionsPage() {
  // Obtener usuarios con sus perfiles asignados
  const usersResult = await getUsersWithProfiles();
  const profilesResult = await getAccessProfiles();

  const users = usersResult.success && usersResult.data ? usersResult.data : [];
  const profiles = profilesResult.success && profilesResult.data ? profilesResult.data : [];

  return <AssignPermissionsClient initialUsers={users} initialProfiles={profiles} />;
}

