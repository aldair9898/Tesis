'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  Users, ShieldCheck, Briefcase, Settings, PanelLeft, LayoutGrid, History, Scale, Workflow, Home, ChevronDown, Shield, Smartphone, Zap
} from 'lucide-react';
import { useAuthContext } from '@/src/context/auth-context';
import { UserNav } from './user-nav';
import { cn } from '@/lib/utils';
import { useState, useEffect } from 'react';

// ============================
// TYPES
// ============================
type MenuItemDef = {
  href?: string;
  label: string;
  icon: React.ElementType;
  requiredRole: (canSee: Function) => boolean;
  disabled?: boolean;
  submenu?: MenuItemDef[];
};

// ============================
// MENU CONFIG
// ============================
const menuConfig: { label: string; items: MenuItemDef[] }[] = [
  {
    label: 'OVERVIEW',
    items: [
      { href: '/', label: 'App', icon: Home, requiredRole: (canSee) => true },
    ],
  },
  {
    label: 'USUARIO',
    items: [
      { href: '/users', label: 'Gestión de Usuarios', icon: Users, requiredRole: (canSee) => canSee('users') },
      { href: '/inventory', label: 'Inventario de Accesos', icon: ShieldCheck, requiredRole: (canSee) => canSee('inventory') },
    ],
  },
  {
    label: 'SEGURIDAD',
    items: [
      { href: '/security', label: 'Resumen', icon: Shield, requiredRole: (canSee) => canSee('users') },
      {
        label: 'MFA',
        icon: ShieldCheck,
        requiredRole: (canSee) => canSee('users'),
        submenu: [
          { href: '/security/mfa/remove', label: 'Gestión de MFA', icon: ShieldCheck, requiredRole: (canSee) => canSee('users') },
          { href: '/security/devices/view', label: 'Dispositivos de Confianza', icon: Smartphone, requiredRole: (canSee) => canSee('users') },
        ],
      },
    ],
  },

  {
    label: 'MANAGEMENT',
      items: [
        { href: '/roles', label: 'Roles', icon: Briefcase, requiredRole: (canSee) => canSee('roles') },
        { href: '/systems', label: 'Sistemas', icon: LayoutGrid, requiredRole: (canSee) => canSee('systems') },
        {
          label: 'Accesos',
          icon: Settings,
          requiredRole: (canSee) => canSee('settings'),
          submenu: [
            { href: '/settings', label: 'Gestión de Accesos', icon: Workflow, requiredRole: (canSee) => canSee('settings') },
            { href: '#', label: 'Asignación de Reglas', icon: Scale, requiredRole: (canSee) => canSee('settings'), disabled: true },
          ],
        },
      ],
  },
  {
    label: 'AUDITORIA',
    items: [
      { href: '/audit', label: 'Auditoría', icon: History, requiredRole: (canSee) => canSee('audit') },
    ],
  },
  {
    label: 'TEST',
      items: [
        {
          label: 'Centro de Pruebas',
          icon: Zap,
          requiredRole: (canSee) => true,
          submenu: [
            { href: '/test/generate-sistemas', label: 'Generar Sistemas de Prueba', icon: Zap, requiredRole: (canSee) => true },
            { href: '/test/inicializar-bd', label: 'Inicializar Base de Datos', icon: ShieldCheck, requiredRole: (canSee) => true },
            { href: '/test/configurar-externos', label: 'Configurar Sistemas Externos', icon: Settings, requiredRole: (canSee) => true },
            { href: '/test/verificar-acceso', label: 'Verificar Acceso de Usuario', icon: Users, requiredRole: (canSee) => true },
          ],
        },
      ],
  },
];

// ============================
// SIDEBAR COMPONENT
// ============================
export function AppSidebar() {
  const pathname = usePathname();
  const { canSeeModule } = useAuthContext();
  const [openSubmenus, setOpenSubmenus] = useState<{ [key: string]: boolean }>({});
  const [isMinimized, setIsMinimized] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const isLinkActive = (href?: string) => href ? pathname === href : false;
  const toggleSubmenu = (label: string) => setOpenSubmenus(prev => ({ ...prev, [label]: !prev[label] }));

  // Update body class when sidebar is minimized
  useEffect(() => {
    if (isMinimized) {
      document.body.classList.add('sidebar-minimized');
    } else {
      document.body.classList.remove('sidebar-minimized');
    }
  }, [isMinimized]);

  return (
    <>
      {/* Mobile Toggle Button */}
      <button
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-md bg-white shadow-md"
        onClick={() => setIsMobileOpen(!isMobileOpen)}
      >
        <PanelLeft className="h-5 w-5" />
      </button>

      {/* Sidebar */}
      <aside 
        className="app-sidebar"
        data-minimized={isMinimized}
        data-state={isMobileOpen ? "open" : "closed"}
      >
        {/* HEADER */}
        <div data-sidebar="header">
          <span className="text-lg font-semibold">AccessMatrix</span>
          <button
            className="hidden lg:block p-1 rounded hover:bg-gray-100"
            onClick={() => setIsMinimized(!isMinimized)}
          >
            <PanelLeft className="h-5 w-5" />
          </button>
        </div>

        {/* CONTENT */}
        <div data-sidebar="menu">
          {menuConfig.map(group => (
            group.items.some(item => item.requiredRole(canSeeModule)) && (
              <div key={group.label}>
                <div data-sidebar="menu-label">{group.label}</div>
                {group.items.map(item => {
                  if (!item.requiredRole(canSeeModule)) return null;

                  const hasSubmenu = item.submenu && item.submenu.length > 0;
                  const isSubActive = hasSubmenu && item.submenu!.some(sub => isLinkActive(sub.href));
                  const isOpen = openSubmenus[item.label] ?? isSubActive;

                  return (
                    <div data-sidebar="menu-item" key={item.label}>
                      {hasSubmenu ? (
                        <>
                          <button
                            data-sidebar="menu-button"
                            data-active={isSubActive}
                            data-state={isOpen ? "open" : "closed"}
                            onClick={() => toggleSubmenu(item.label)}
                            disabled={item.disabled}
                          >
                            <item.icon />
                            <span>{item.label}</span>
                            <ChevronDown data-chevron className="h-4 w-4" />
                          </button>
                          <div data-sidebar="menu-sub" data-state={isOpen ? "open" : "closed"}>
                            {item.submenu?.map(subItem =>
                              subItem.requiredRole(canSeeModule) && (
                                <Link
                                  key={subItem.label}
                                  href={subItem.href || '#'}
                                  onClick={subItem.disabled ? (e) => e.preventDefault() : undefined}
                                >
                                  <button
                                    data-sidebar="menu-button"
                                    data-active={isLinkActive(subItem.href)}
                                    disabled={subItem.disabled}
                                  >
                                    <subItem.icon />
                                    <span>{subItem.label}</span>
                                  </button>
                                </Link>
                              )
                            )}
                          </div>
                        </>
                      ) : (
                        <Link href={item.href || '#'}>
                          <button
                            data-sidebar="menu-button"
                            data-active={isLinkActive(item.href)}
                            disabled={item.disabled}
                          >
                            <item.icon />
                            <span>{item.label}</span>
                          </button>
                        </Link>
                      )}
                    </div>
                  );
                })}
              </div>
            )
          ))}
        </div>

        {/* FOOTER */}
        <div data-sidebar="footer">
          <UserNav />
        </div>
      </aside>
    </>
  );
}
