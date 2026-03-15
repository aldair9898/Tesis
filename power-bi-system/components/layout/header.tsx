'use client';

import { useState } from 'react';
import { LogOut, Menu, X, Settings, Bell } from 'lucide-react';
import { useAuth } from '@/providers/auth-provider';
import { useRouter } from 'next/navigation';
import type { UserAccess } from '@/lib/auth';

export function Header({ user }: { user: UserAccess | null }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { logout } = useAuth();
  const router = useRouter();

  const handleLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <header className="bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-amber-600 rounded-lg flex items-center justify-center text-white font-bold text-sm">
              PBI
            </div>
            <span className="text-xl font-bold text-gray-900 hidden sm:inline">Power BI System</span>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex  items-center gap-8">
            <nav className="flex items-center gap-6">
              <a href="/dashboard" className="text-sm font-medium text-gray-700 hover:text-gray-900">
                Dashboard
              </a>
              <a href="#" className="text-sm font-medium text-gray-700 hover:text-gray-900">
                Modules
              </a>
              <a href="#" className="text-sm font-medium text-gray-700 hover:text-gray-900">
                Settings
              </a>
            </nav>

            {/* User Menu */}
            <div className="flex items-center gap-4 pl-6 border-l border-gray-200">
              <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <Bell className="w-5 h-5 text-gray-600" />
              </button>
              
              {user && (
                <div className="flex items-center gap-3">
                  <div className="text-right hidden sm:block">
                    <p className="text-sm font-medium text-gray-900">{user.firstName}</p>
                    <p className="text-xs text-gray-500">{user.roleName}</p>
                  </div>
                  <div className="w-9 h-9 bg-gradient-to-br from-orange-500 to-amber-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                    {user.firstName.charAt(0)}
                  </div>
                </div>
              )}

              <button
                onClick={handleLogout}
                className="p-2 hover:bg-red-50 rounded-lg transition-colors text-red-600 hover:text-red-700"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 hover:bg-gray-100 rounded-lg"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-gray-200 py-4 space-y-4">
            <a href="/dashboard" className="block text-sm font-medium text-gray-700 hover:text-gray-900">
              Dashboard
            </a>
            <a href="#" className="block text-sm font-medium text-gray-700 hover:text-gray-900">
              Modules
            </a>
            <a href="#" className="block text-sm font-medium text-gray-700 hover:text-gray-900">
              Settings
            </a>
            <button
              onClick={handleLogout}
              className="block w-full text-left text-sm font-medium text-red-600 hover:text-red-700"
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
