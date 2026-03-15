'use client';

import { Box, Settings, AlertCircle, Menu, X } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { UserAccess } from '@/lib/auth';

export default function Sidebar({ user: initialUser }: { user: UserAccess | null }) {
  const [isOpen, setIsOpen] = useState(false);
  
  // Por ahora solo mostramos menu básico, user se cargará desde context en el cliente
  const menuItems = [
    { icon: Box, label: 'Dashboard', href: '/dashboard' },
    { icon: Settings, label: 'Configuración', href: '/settings' },
    { icon: AlertCircle, label: 'Soporte', href: '/support' },
  ];

  return (
    <>
      {/* Mobile Toggle */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="md:hidden fixed top-4 left-4 z-50 p-2 hover:bg-gray-100 rounded-lg"
      >
        {isOpen ? (
          <X className="w-6 h-6" />
        ) : (
          <Menu className="w-6 h-6" />
        )}
      </button>

      {/* Sidebar */}
      <div
        className={`${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        } md:translate-x-0 fixed md:static left-0 top-0 h-screen w-64 bg-gray-900 text-white transition-transform duration-300 z-40 flex flex-col`}
      >
        {/* Logo */}
        <div className="p-6 border-b border-gray-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center font-bold">
              AWS
            </div>
            <h1 className="text-xl font-bold">AWS System</h1>
          </div>
        </div>

        {/* Menu */}
        <nav className="flex-1 p-6 space-y-2">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setIsOpen(false)}
              className="flex items-center gap-3 px-4 py-3 rounded-lg hover:bg-gray-800 transition-colors"
            >
              <item.icon className="w-5 h-5" />
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Footer Info */}
        <div className="p-6 border-t border-gray-800 text-xs text-gray-400">
          <p>© 2025 AWS System</p>
          <p>Access Control & Validation</p>
        </div>
      </div>

      {/* Mobile Overlay */}
      {isOpen && (
        <div
          onClick={() => setIsOpen(false)}
          className="md:hidden fixed inset-0 bg-black bg-opacity-50 z-30"
        />
      )}
    </>
  );
}
