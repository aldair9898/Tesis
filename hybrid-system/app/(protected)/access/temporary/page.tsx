/**
 * Página de Accesos Temporales
 * Gestión de permisos con fecha de expiración
 */

import { Metadata } from 'next';
import { TemporaryAccessClient } from './temporary-access-client';
import { getTemporaryAccesses, getUsersWithProfiles, getAccessProfiles } from '@/app/actions/access-control-actions';

export const metadata: Metadata = {
  title: 'Accesos Temporales',
  description: 'Gestión de permisos con fecha de expiración',
};

export default async function TemporaryAccessPage() {
  const accessesResult = await getTemporaryAccesses();
  const usersResult = await getUsersWithProfiles();
  const profilesResult = await getAccessProfiles();

  const accesses = accessesResult.success && accessesResult.data ? accessesResult.data : [];
  const users = usersResult.success && usersResult.data ? usersResult.data : [];
  const profiles = profilesResult.success && profilesResult.data ? profilesResult.data : [];

  return <TemporaryAccessClient initialAccesses={accesses} users={users} profiles={profiles} />;
}
