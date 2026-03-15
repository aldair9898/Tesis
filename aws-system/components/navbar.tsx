'use client';

import { useAuth } from '@/providers/auth-provider';
import { LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import type { UserAccess } from '@/lib/auth';

export default function Navbar({ user: initialUser }: { user: UserAccess | null }) {
  const { logout, user: contextUser } = useAuth();
  const router = useRouter();
  const user = contextUser || initialUser;

  if (!user) {
    return (
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <p className="text-gray-500 text-sm">Cargando...</p>
      </div>
    );
  }

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <div className="bg-white border-b border-gray-200 px-6 py-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center text-white font-bold">
            {user.firstName.charAt(0)}
          </div>
          <div>
            <p className="font-medium text-gray-900">
              {user.firstName} {user.lastName}
            </p>
            <p className="text-xs text-gray-500">{user.roleName}</p>
          </div>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span>Salir</span>
        </button>
      </div>
    </div>
  );
}
