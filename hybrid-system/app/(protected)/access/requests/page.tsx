/**
 * Solicitudes de Acceso
 * Workflow de solicitud y aprobación de permisos
 */

import { Metadata } from 'next';
import { AccessRequestsClient } from './access-requests-client';
import { getAccessRequests, getAccessProfiles } from '@/app/actions/access-control-actions';
import { getServerSession } from 'next-auth';
import authOptions from '@/app/api/auth/[...nextauth]/auth-options';
import { db } from '@/lib/firebase-admin';

export const metadata: Metadata = {
  title: 'Solicitudes de Acceso',
  description: 'Gestión de solicitudes y aprobaciones de permisos',
};

export default async function AccessRequestsPage() {
  const session = await getServerSession(authOptions);
  const userEmail = session?.user?.email || '';
  const userRole = session?.user?.role || 'user';
  
  const [requestsResult, profilesResult] = await Promise.all([
    getAccessRequests(userEmail, userRole),
    getAccessProfiles(),
  ]);

  // Obtener lista de usuarios para el dropdown de beneficiario
  const usersSnapshot = await db.collection('users').get();
  const users = usersSnapshot.docs.map(doc => {
    const userData = doc.data();
    const email = userData.email || '';
    const name = userData.name || userData.displayName || email.split('@')[0];
    
    return {
      uid: doc.id,
      name,
      email,
      role: userData.role || 'user',
    };
  });

  const initialRequests = requestsResult.success ? requestsResult.data : [];
  const profiles = profilesResult.success ? profilesResult.data : [];

  return (
    <AccessRequestsClient 
      initialRequests={initialRequests} 
      profiles={profiles}
      users={users}
      currentUserRole={userRole}
      currentUserEmail={userEmail}
    />
  );
}
