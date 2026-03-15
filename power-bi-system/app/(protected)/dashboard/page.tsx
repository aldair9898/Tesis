'use client';

import { useAuth } from '@/providers/auth-provider';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Lock, Mail, Shield, Eye, EyeOff, Check, X, BarChart3, PieChart, LineChart, TrendingUp } from 'lucide-react';
import { changePassword } from '@/lib/auth';
import type { Module, UserAccess } from '@/lib/auth';

// Map access level codes to descriptive Spanish names
function getAccessLevelName(accessLevel: string): string {
  const names: { [key: string]: string } = {
    'SA': 'SuperAdministrador',
    'A': 'Administrador',
    'RW': 'Lectura y Escritura',
    'R': 'Lectura',
    'AU': 'Auditoría',
    'X': 'Sin Acceso',
  };
  return names[accessLevel] || 'Usuario';
}

// Get CRUD operations allowed by access level
function getCrudOperations(
  accessLevel: string
): { label: string; icon: string; allowed: boolean }[] {
  const operations = [
    { label: 'CREAR', icon: 'C', allowed: ['SA', 'A', 'RW'].includes(accessLevel) },
    { label: 'LEER', icon: 'R', allowed: ['SA', 'A', 'RW', 'R', 'AU'].includes(accessLevel) },
    { label: 'ACTUALIZAR', icon: 'U', allowed: ['SA', 'A', 'RW'].includes(accessLevel) },
    { label: 'ELIMINAR', icon: 'D', allowed: ['SA', 'A'].includes(accessLevel) },
  ];
  return operations;
}

// Check if user can access a module based on their access level
function canAccessModule(
  userAccessLevel: string,
  moduleAccessLevel: string
): boolean {
  const accessHierarchy: { [key: string]: string[] } = {
    'SA': ['SA', 'A', 'RW', 'R', 'AU'],
    'A': ['A', 'RW', 'R', 'AU'],
    'RW': ['RW', 'R', 'AU'],
    'R': ['R', 'AU'],
    'AU': ['AU'],
    'X': [],
  };
  
  const allowedLevels = accessHierarchy[userAccessLevel] || [];
  return allowedLevels.includes(moduleAccessLevel);
}

// Password change modal
function PasswordChangeModal({
  isOpen,
  onClose,
  userEmail,
  onPasswordChanged,
}: {
  isOpen: boolean;
  onClose: () => void;
  userEmail: string;
  onPasswordChanged: (updatedUser: UserAccess) => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPasswords, setShowPasswords] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!currentPassword) {
      setError('La contraseña actual es requerida');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (newPassword.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    if (newPassword === currentPassword) {
      setError('La nueva contraseña debe ser diferente a la actual');
      return;
    }

    setIsSubmitting(true);

    try {
      console.log('[MODAL] Changing password...');
      const result = await changePassword(userEmail, currentPassword, newPassword);

      if (result.success) {
        // Use revalidated user if available, otherwise use localStorage
        let userToPass: UserAccess | null = null;
        
        if (result.user) {
          console.log('[MODAL] Using revalidated user from server');
          userToPass = result.user;
        } else {
          // Fallback: update localStorage with fresh data
          const userJson = localStorage.getItem('awsUser');
          if (userJson) {
            try {
              const parsed = JSON.parse(userJson);
              parsed.requiresPasswordChange = false;
              localStorage.setItem('awsUser', JSON.stringify(parsed));
              userToPass = parsed;
              console.log('[MODAL] Updated user in localStorage (fallback)');
            } catch (e) {
              console.error('[MODAL] Failed to parse user from localStorage:', e);
            }
          }
        }

        // Call callback immediately (no delay)
        if (userToPass) {
          console.log('[MODAL] Calling onPasswordChanged with updated user, requiresPasswordChange:', userToPass.requiresPasswordChange);
          onPasswordChanged(userToPass);
        }
        
        // Close modal immediately
        setSuccess('¡Contraseña actualizada exitosamente!');
        setTimeout(() => {
          onClose();
        }, 300); // Just enough time to show the success message
      } else {
        setError(result.error || 'Error al cambiar contraseña');
      }
    } catch (err) {
      console.error('[MODAL] Error:', err);
      setError('Error changing password');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
        <div className="bg-gradient-to-r from-orange-500 to-orange-600 text-white p-6">
          <h2 className="text-2xl font-bold">Cambiar Contraseña</h2>
          <p className="text-orange-100 text-sm mt-1">Requerido: Actualiza tu contraseña temporal</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded p-3 text-red-700 text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 rounded p-3 text-green-700 text-sm">
              {success}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Contraseña Actual
            </label>
            <div className="relative">
              <input
                type={showPasswords ? 'text' : 'password'}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="••••••••"
                disabled={isSubmitting}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100"
              />
              <button
                type="button"
                onClick={() => setShowPasswords(!showPasswords)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
              >
                {showPasswords ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Nueva Contraseña</label>
            <input
              type={showPasswords ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="••••••••"
              disabled={isSubmitting}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Confirma Contraseña
            </label>
            <input
              type={showPasswords ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••"
              disabled={isSubmitting}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent outline-none disabled:bg-gray-100"
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-gray-700 font-medium hover:bg-gray-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg font-medium hover:opacity-90 disabled:opacity-50"
            >
              {isSubmitting ? 'Actualizando...' : 'Actualizar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { user, login } = useAuth();
  const router = useRouter();
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [userState, setUserState] = useState<typeof user>(user);
  const [passwordChanged, setPasswordChanged] = useState(false);
  const [accessDetails, setAccessDetails] = useState<any>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);

  useEffect(() => {
    setUserState(user);
    // Force password change only if:
    // 1. User requires password change
    // 2. We haven't already run through password change once
    if (user && user.requiresPasswordChange && !passwordChanged) {
      setShowPasswordModal(true);
    }

    // Fetch access details
    if (user?.email) {
      setLoadingDetails(true);
      fetch('/api/user/access-details', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: user.email }),
      })
        .then((res) => res.json())
        .then((data) => {
          setAccessDetails(data.accessDetails);
          setLoadingDetails(false);
        })
        .catch((err) => {
          console.error('Error fetching access details:', err);
          setLoadingDetails(false);
        });
    }
  }, [user, passwordChanged]);

  const handlePasswordChanged = (updatedUser: UserAccess) => {
    console.log('[DASHBOARD] Password changed, updating context and closing modal');
    
    // Close modal IMMEDIATELY (this prevents the useEffect from reopening it)
    setShowPasswordModal(false);
    
    // Mark that we've completed password change (prevents modal from reopening)
    setPasswordChanged(true);
    
    // Update context to sync with localStorage
    login(updatedUser);
    setUserState(updatedUser);
  };

  if (!userState) {
    return null;
  }

  // Filter modules based on user's access level
  const accessibleModules = (userState.modules || []).filter((module) =>
    canAccessModule(userState.accessLevel, module.accessLevel)
  );

  const modules = accessibleModules.map((module) => ({
    ...module,
  }));

  const crudOps = getCrudOperations(userState.accessLevel);

  return (
    <div className="space-y-6">
      {/* Password Change Modal */}
      <PasswordChangeModal 
        isOpen={showPasswordModal} 
        onClose={() => setShowPasswordModal(false)}
        userEmail={userState.email}
        onPasswordChanged={handlePasswordChanged}
      />

      {/* POWER BI VISUAL DASHBOARD */}
      {/* Analytics Cards Section */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Total Reportes */}
        <div className="bg-gradient-to-br from-orange-400 to-orange-600 rounded-lg p-6 text-white shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium opacity-90">Reportes Activos</p>
              <p className="text-3xl font-bold mt-2">24</p>
              <p className="text-xs opacity-75 mt-1">Últimos 30 días</p>
            </div>
            <BarChart3 className="w-12 h-12 opacity-80" />
          </div>
        </div>

        {/* Dashboards */}
        <div className="bg-gradient-to-br from-amber-400 to-amber-600 rounded-lg p-6 text-white shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium opacity-90">Dashboards</p>
              <p className="text-3xl font-bold mt-2">12</p>
              <p className="text-xs opacity-75 mt-1">Compartidos: 8</p>
            </div>
            <PieChart className="w-12 h-12 opacity-80" />
          </div>
        </div>

        {/* Análisis */}
        <div className="bg-gradient-to-br from-orange-500 to-red-600 rounded-lg p-6 text-white shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium opacity-90">Análisis en Curso</p>
              <p className="text-3xl font-bold mt-2">8</p>
              <p className="text-xs opacity-75 mt-1">Completitud: 85%</p>
            </div>
            <LineChart className="w-12 h-12 opacity-80" />
          </div>
        </div>

        {/* Crecimiento */}
        <div className="bg-gradient-to-br from-yellow-400 to-orange-600 rounded-lg p-6 text-white shadow-lg hover:shadow-xl transition-shadow">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium opacity-90">Crecimiento MoM</p>
              <p className="text-3xl font-bold mt-2">+24%</p>
              <p className="text-xs opacity-75 mt-1">Datasets utilizados</p>
            </div>
            <TrendingUp className="w-12 h-12 opacity-80" />
          </div>
        </div>
      </div>

      {/* Visualization Area - Power BI Style */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Uso de Reportes */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-orange-600" />
            Uso de Reportes por Mes
          </h3>
          <div className="h-64 bg-gradient-to-b from-orange-50 to-amber-50 rounded-lg flex items-center justify-center relative">
            <svg className="w-full h-full p-4" viewBox="0 0 400 200" xmlns="http://www.w3.org/2000/svg">
              {/* Y axis */}
              <line x1="40" y1="20" x2="40" y2="160" stroke="#ccc" strokeWidth="1"/>
              {/* X axis */}
              <line x1="40" y1="160" x2="380" y2="160" stroke="#ccc" strokeWidth="1"/>
              
              {/* Bars */}
              <rect x="60" y="100" width="35" height="60" fill="#FF9800" opacity="0.9"/>
              <rect x="110" y="70" width="35" height="90" fill="#FFA500" opacity="0.9"/>
              <rect x="160" y="40" width="35" height="120" fill="#FF9800" opacity="0.9"/>
              <rect x="210" y="50" width="35" height="110" fill="#FFB74D" opacity="0.9"/>
              <rect x="260" y="20" width="35" height="140" fill="#FF9800" opacity="0.9"/>
              <rect x="310" y="80" width="35" height="80" fill="#FFA500" opacity="0.9"/>
              
              {/* Labels */}
              <text x="77" y="175" textAnchor="middle" fontSize="12" fill="#666">Ene</text>
              <text x="127" y="175" textAnchor="middle" fontSize="12" fill="#666">Feb</text>
              <text x="177" y="175" textAnchor="middle" fontSize="12" fill="#666">Mar</text>
              <text x="227" y="175" textAnchor="middle" fontSize="12" fill="#666">Abr</text>
              <text x="277" y="175" textAnchor="middle" fontSize="12" fill="#666">May</text>
              <text x="327" y="175" textAnchor="middle" fontSize="12" fill="#666">Jun</text>
            </svg>
          </div>
        </div>

        {/* Chart 2: Distribución de Datasets */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <PieChart className="w-5 h-5 text-amber-600" />
            Distribución de Datasets
          </h3>
          <div className="h-64 bg-gradient-to-b from-amber-50 to-orange-50 rounded-lg flex items-center justify-center">
            <svg className="w-40 h-40" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
              <circle cx="60" cy="60" r="45" fill="none" stroke="#FF9800" strokeWidth="18" strokeDasharray="84.78 282.6"/>
              <circle cx="60" cy="60" r="45" fill="none" stroke="#FFB74D" strokeWidth="18" strokeDasharray="197.82 282.6" strokeDashoffset="-84.78"/>
              <circle cx="60" cy="60" r="28" fill="white"/>
              <text x="60" y="65" textAnchor="middle" fontSize="18" fontWeight="bold" fill="#333">60%</text>
            </svg>
          </div>
          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-orange-600"></span>Ventas</span>
              <span className="font-semibold text-gray-900">60%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-2"><span className="w-3 h-3 rounded bg-amber-600"></span>Marketing</span>
              <span className="font-semibold text-gray-900">40%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Additional Analytics Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Chart */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm lg:col-span-2">
          <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
            <LineChart className="w-5 h-5 text-orange-600" />
            Tendencia de Usuarios Activos
          </h3>
          <div className="h-48 bg-gradient-to-b from-orange-50 to-transparent rounded-lg flex items-end justify-around p-4">
            <svg className="w-full h-full" viewBox="0 0 400 160" xmlns="http://www.w3.org/2000/svg">
              <polyline points="30,120 60,90 90,100 120,70 150,80 180,50 210,55 240,40 270,35 300,45 330,25 360,30" 
                        fill="none" stroke="#FF9800" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
              <polyline points="30,120 60,90 90,100 120,70 150,80 180,50 210,55 240,40 270,35 300,45 330,25 360,30" 
                        fill="url(#gradient)" opacity="0.2"/>
              <defs>
                <linearGradient id="gradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" style={{stopColor: '#FF9800', stopOpacity: 0.3}}/>
                  <stop offset="100%" style={{stopColor: '#FF9800', stopOpacity: 0}}/>
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>

        {/* Metrics */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <h3 className="font-bold text-gray-900 mb-4">Métricas Clave</h3>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm text-gray-600">Tasa de Uso</span>
                <span className="text-lg font-bold text-orange-600">92%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-orange-500 h-2 rounded-full" style={{width: '92%'}}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm text-gray-600">Disponibilidad</span>
                <span className="text-lg font-bold text-amber-600">99.8%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-amber-500 h-2 rounded-full" style={{width: '99.8%'}}></div>
              </div>
            </div>
            <div>
              <div className="flex justify-between items-center mb-1">
                <span className="text-sm text-gray-600">Rendimiento</span>
                <span className="text-lg font-bold text-orange-600">88%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-orange-600 h-2 rounded-full" style={{width: '88%'}}></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* User Access Information - SAME AS AWS */}
      <div className="border-t pt-8 mt-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Control de Accesos</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Email & Identity */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Mail className="w-5 h-5 text-orange-600" />
              </div>
              <h3 className="font-bold text-gray-900">Correo e Identidad</h3>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">Correo Electrónico</p>
                <p className="text-sm font-medium text-gray-900 break-all">{userState.email}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">Nombre Completo</p>
                <p className="text-sm font-medium text-gray-900">
                  {userState.firstName} {userState.lastName}
                </p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">Rol</p>
                <p className="text-sm font-medium text-gray-900">{getAccessLevelName(userState.accessLevel)}</p>
              </div>
              <div className="border-t pt-3">
                <p className="text-xs text-gray-500 uppercase font-semibold mb-2">Código de Acceso</p>
                <p className="text-sm font-mono bg-gray-50 px-2 py-1 rounded text-gray-700">{userState.roleName}</p>
              </div>
            </div>
          </div>

          {/* Access Level & Permissions */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Shield className="w-5 h-5 text-orange-600" />
              </div>
              <h3 className="font-bold text-gray-900">Nivel de Acceso</h3>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold">Nivel Actual</p>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{getAccessLevelName(userState.accessLevel)}</p>
                  <p className="text-xs text-gray-500 mt-1">Código: {userState.roleName}</p>
                </div>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold mb-2">Detalles de Acceso</p>
                {loadingDetails ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-orange-600"></div>
                    <span className="text-sm text-gray-500">Cargando...</span>
                  </div>
                ) : accessDetails ? (
                  <div className="space-y-2 text-sm">
                    {accessDetails.grantedDate && (
                      <div>
                        <span className="text-gray-600">Fecha de Asignación: </span>
                        <span className="font-semibold text-gray-900">{accessDetails.grantedDate}</span>
                      </div>
                    )}
                    {accessDetails.expiryDate && (
                      <div>
                        <span className="text-gray-600">Fecha de Vencimiento: </span>
                        <span className="font-semibold text-red-600">{accessDetails.expiryDate}</span>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Sin detalles disponibles</p>
                )}
              </div>
              <div className="border-t pt-3">
                <p className="text-xs text-gray-500 uppercase font-semibold mb-2">IDs de Acceso Asignados</p>
                {accessDetails?.accessIds && accessDetails.accessIds.length > 0 ? (
                  <div className="flex flex-wrap gap-1">
                    {accessDetails.accessIds.slice(0, 5).map((id: string, idx: number) => (
                      <span key={idx} className="text-xs px-2 py-1 rounded bg-orange-100 text-orange-700">
                        {id}
                      </span>
                    ))}
                    {accessDetails.accessIds.length > 5 && (
                      <span className="text-xs px-2 py-1 rounded bg-gray-100 text-gray-700">
                        +{accessDetails.accessIds.length - 5} más
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-gray-500">Sin accesos específicos</p>
                )}
              </div>
            </div>
          </div>

          {/* Account Status */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                <Lock className="w-5 h-5 text-orange-600" />
              </div>
              <h3 className="font-bold text-gray-900">Estado de Cuenta</h3>
            </div>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Usuario Activo</span>
                <span
                  className={`text-xs font-bold px-2 py-1 rounded ${
                    userState.isActive
                      ? 'bg-green-100 text-green-700'
                      : 'bg-red-100 text-red-700'
                  }`}
                >
                  {userState.isActive ? 'SÍ' : 'NO'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600">Cuenta Bloqueada</span>
                <span
                  className={`text-xs font-bold px-2 py-1 rounded ${
                    userState.isLocked ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
                  }`}
                >
                  {userState.isLocked ? 'BLOQUEADA' : 'DESBLOQUEADA'}
                </span>
              </div>
              <div className="border-t pt-3">
                <span className="text-sm text-gray-600 flex items-center justify-between">
                  <span>Contraseña</span>
                  {userState.requiresPasswordChange && (
                    <button
                      onClick={() => setShowPasswordModal(true)}
                      className="text-xs font-bold px-2 py-1 rounded bg-orange-100 text-orange-700 hover:bg-orange-200"
                    >
                      CAMBIAR AHORA
                    </button>
                  )}
                  {!userState.requiresPasswordChange && (
                    <span className="text-xs font-bold px-2 py-1 rounded bg-green-100 text-green-700">
                      OK
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modules Section */}
      {modules.length > 0 && (
        <div>
          <h2 className="text-xl font-bold text-gray-900 mb-4">
            Módulos Disponibles ({modules.length})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {modules.map((module) => (
              <div
                key={module.id}
                className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-bold text-gray-900">{module.name}</h3>
                    <p className="text-xs text-gray-600 mt-1">{module.description}</p>
                  </div>
                  <span className="text-xs font-bold px-2 py-1 rounded bg-orange-100 text-orange-700">
                    {module.accessLevel}
                  </span>
                </div>
                {module.features && module.features.length > 0 && (
                  <div className="text-xs text-gray-600 space-y-1 pt-3 border-t">
                    {module.features.map((feature, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Check className="w-3 h-3 text-green-600" />
                        {feature}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
