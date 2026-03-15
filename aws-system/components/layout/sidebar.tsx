'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  LayoutDashboard,
  Database,
  Users,
  Activity,
  Settings,
  ChevronDown,
  X,
  Menu,
} from 'lucide-react';
import type { UserAccess } from '@/lib/auth';

interface SidebarItem {
  icon: React.ReactNode;
  label: string;
  href: string;
}

export function Sidebar({ user }: { user: UserAccess | null }) {
  const [isOpen, setIsOpen] = useState(true);
  const [isCollapsed, setIsCollapsed] = useState(false);

  const menuItems: SidebarItem[] = [
    {
      icon: <LayoutDashboard className="w-5 h-5" />,
      label: 'Dashboard',
      href: '/dashboard',
    },
    {
      icon: <Database className="w-5 h-5" />,
      label: 'EC2 Instances',
      href: '/modules/ec2',
    },
    {
      icon: <Database className="w-5 h-5" />,
      label: 'S3 Buckets',
      href: '/modules/s3',
    },
    {
      icon: <Users className="w-5 h-5" />,
      label: 'IAM Users',
      href: '/modules/iam',
    },
    {
      icon: <Activity className="w-5 h-5" />,
      label: 'CloudWatch',
      href: '/modules/cloudwatch',
    },
    {
      icon: <Settings className="w-5 h-5" />,
      label: 'Configuration',
      href: '/settings',
    },
  ];

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`
          hidden md:flex flex-col bg-gray-900 text-white transition-all duration-300 border-r border-gray-800
          ${isCollapsed ? 'w-20' : 'w-64'}
        `}
      >
        {/* Sidebar Header */}
        <div className={`flex items-center justify-between h-16 px-4 border-b border-gray-800 ${isCollapsed && 'justify-center'}`}>
          {!isCollapsed && (
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center font-bold text-sm">
                AWS
              </div>
              <span className="font-bold">System</span>
            </div>
          )}
          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="p-1 hover:bg-gray-800 rounded-lg transition-colors"
          >
            <ChevronDown className={`w-4 h-4 transition-transform ${isCollapsed ?  'rotate-90' : ''}`} />
          </button>
        </div>

        {/* Menu Items */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-2">
          {menuItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`
                flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium
                hover:bg-gray-800 transition-colors text-sm
                ${isCollapsed && 'justify-center'}
              `}
              title={isCollapsed ? item.label : undefined}
            >
              {item.icon}
              {!isCollapsed && <span>{item.label}</span>}
            </Link>
          ))}
        </nav>

        {/* Sidebar Footer */}
        {user && !isCollapsed && (
          <div className="px-3 py-4 border-t border-gray-800">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                {user.firstName.charAt(0)}
              </div>
              <div className="text-xs truncate">
                <p className="font-medium text-gray-200">{user.firstName}</p>
                <p className="text-gray-400">{user.roleName}</p>
              </div>
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Menu Button - Integrated into Header */}
    </>
  );
}
