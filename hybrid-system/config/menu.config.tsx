import {
  Home,
  Users,
  Shield,
  Settings,
  FileText,
  Key,
  Smartphone,
  UserCog,
  Database,
  TestTube,
} from 'lucide-react';
import { type MenuConfig } from './types';

export const MENU_SIDEBAR: MenuConfig = [
  {
    title: 'Dashboard Principal',
    icon: Home,
    path: '/',
  },
  {
    title: 'Dashboard Integral',
    icon: Home,
    path: '/dashboard',
  },
  { heading: 'USUARIO' },
  {
    title: 'Gestión de Usuarios',
    icon: Users,
    path: '/users',
  },
  {
    title: 'Inventario de Accesos',
    icon: Database,
    path: '/inventory',
  },
  { heading: 'SEGURIDAD' },
  {
    title: 'Seguridad',
    icon: Shield,
    children: [
      { title: 'Actividad de Usuarios', path: '/security/activity' },
      { title: 'Intentos de Acceso', path: '/security/login-attempts' },
      { title: 'Cambios de Contraseña', path: '/security/password-resets' },
      { title: 'Verificación de Integridad', path: '/security/integrity' },
    ],
  },
  {
    title: 'MFA',
    title: 'MFA',
    icon: Smartphone,
    children: [
      { title: 'Configuración MFA', path: '/security/mfa' },
      { title: 'Dispositivos de Confianza', path: '/security/trusted-devices' },
    ],
  },
  { heading: 'GESTIÓN' },
  {
    title: 'Roles IAM',
    icon: UserCog,
    path: '/roles',
  },
  {
    title: 'Sistemas',
    icon: Settings,
    path: '/systems',
  },
  {
    title: 'Accesos',
    icon: Key,
    children: [
      { title: 'Panel de Control', path: '/access' },
      { title: 'Gestión de Accesos', path: '/access/management' },
      { title: 'Perfiles de Acceso', path: '/access/profiles' },
      { title: 'Matriz de Permisos', path: '/access/permissions/matrix' },
      { title: 'Permisos por Nivel', path: '/access/permissions/level-permissions' },
      { title: 'Asignar Permisos', path: '/access/users/assign' },
      { title: 'Accesos Temporales', path: '/access/temporary' },
      { title: 'Solicitudes de Acceso', path: '/access/requests' },
    ],
  },
  { heading: 'TEST' },
  {
    title: 'Centro de Pruebas',
    icon: TestTube,
    children: [
      { title: 'Crear Usuario de Prueba', path: '/test/create-user' },
      { title: 'Bloquear Sistemas', path: '/test/lock-systems' },
      { title: 'Depuración de Accesos', path: '/test/debug-access' },
    ],
  },
];

export const MENU_MEGA: MenuConfig = [
  {
    title: 'Dashboard',
    icon: Home,
    path: '/',
  },
  {
    title: 'Usuario',
    icon: Users,
    children: [
      { title: 'Gestión de Usuarios', path: '/users' },
      { title: 'Inventario de Accesos', path: '/inventory' },
    ],
  },
  {
    title: 'Seguridad',
    icon: Shield,
    children: [
      { title: 'Resumen', path: '/security' },
      { title: 'Configuración MFA', path: '/security/mfa' },
    ],
  },
  {
    title: 'Gestión',
    icon: Settings,
    children: [
      { title: 'Puestos', path: '/roles' },
      { title: 'Sistemas', path: '/systems' },
    ],
  },
  {
    title: 'Centro de Pruebas',
    icon: TestTube,
    children: [
      { title: 'Crear Usuario de Prueba', path: '/test/create-user' },
    ],
  },
];

export const MENU_MEGA_MOBILE: MenuConfig = [
  {
    title: 'Dashboard',
    icon: Home,
    path: '/',
  },
  {
    title: 'Usuario',
    icon: Users,
    children: [
      { title: 'Gestión de Usuarios', path: '/users' },
      { title: 'Inventario de Accesos', path: '/inventory' },
    ],
  },
  {
    title: 'Seguridad',
    icon: Shield,
    children: [
      { title: 'Resumen', path: '/security' },
      { title: 'Configuración MFA', path: '/security/mfa' },
    ],
  },
];
