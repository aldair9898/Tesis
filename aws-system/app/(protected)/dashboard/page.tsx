'use client';

import { useAuth } from '@/providers/auth-provider';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Lock, Mail, Shield, Eye, EyeOff, Check, X } from 'lucide-react';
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

      {/* Top Section: User Info + Access Level */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Email & Identity */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Mail className="w-5 h-5 text-blue-600" />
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
            <div className="border-t pt-3">
              <p className="text-xs text-gray-500 uppercase font-semibold">Módulos Disponibles</p>
              <p className="text-lg font-bold text-blue-600 mt-1">{accessibleModules.length}</p>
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
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Lock className="w-5 h-5 text-purple-600" />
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
                  <span className="text-xs font-bold px-2 py-1 rounded bg-blue-100 text-blue-700">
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
