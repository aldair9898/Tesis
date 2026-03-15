/**
 * Gestión de Perfiles de Acceso
 * Permite crear y editar grupos de permisos (AccessProfiles)
 */

import { Metadata } from 'next';
import { getAccessProfiles } from '@/app/actions/access-control-actions';
import { AccessProfilesClient } from './access-profiles-client';

export const metadata: Metadata = {
  title: 'Perfiles de Acceso',
  description: 'Gestión de perfiles y grupos de permisos',
};

export default async function AccessProfilesPage() {
  const result = await getAccessProfiles();
  const profiles = result.success && result.data ? result.data : [];

  return <AccessProfilesClient initialProfiles={profiles} />;
}
