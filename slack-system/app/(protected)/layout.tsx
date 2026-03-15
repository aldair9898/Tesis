'use client';

import { useAuth } from '@/providers/auth-provider';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Header } from '@/components/layout/header';

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const router = useRouter();

  // Validar acceso cuando el usuario no está disponible
  useEffect(() => {
    // El middleware maneja la redirección con cookies
    // Solo validamos si localStorage está vacío (sesión perdida)
    if (typeof window !== 'undefined') {
      const userJson = localStorage.getItem('slackUser');
      if (!userJson && !user) {
        router.push('/login');
      }
    }
  }, [user, router]);

  // Renderizar igual en servidor y cliente (evitar hydration mismatch)
  return (
    <div className="flex flex-col h-screen bg-gray-100">
      <Header user={user} />
      <main className="flex-1 overflow-auto bg-gray-100">
        <div className="max-w-7xl mx-auto p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
