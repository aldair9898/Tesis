/**
 * Página de Gestión de Accesos
 * Administración de Categorías (Sistemas Externos) y Accesos Individuales
 */

import { Metadata } from 'next';
import { getCategories, getAccesses, getAccessManagementStats } from '@/app/actions/access-management-actions';
import { AccessManagementClient } from './access-management-client';

export const metadata: Metadata = {
  title: 'Gestión de Accesos - Sistemas y Permisos',
  description: 'Administración de sistemas externos y sus accesos individuales',
};

export default async function AccessManagementPage() {
  // Inicializar con datos vacíos para evitar consultas automáticas
  const categories: any[] = [];
  const accesses: any[] = [];
  
  const stats = {
    totalCategories: 0,
    totalAccesses: 0,
    accessesByCategory: {},
  };

  // Los permisos se cargarán en el cliente basándose en la autenticación del usuario
  const initialPermissions: string[] = [];

  return (
    <AccessManagementClient
      initialCategories={categories}
      initialAccesses={accesses}
      stats={stats}
      initialPermissions={initialPermissions}
    />
  );
}
