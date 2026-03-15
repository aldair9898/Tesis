'use client';

import { useAuth } from '@/providers/auth-provider';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Mail, Lock, Shield, Eye, EyeOff, Check, X, Hash, Users, Send, Settings } from 'lucide-react';
import { changePassword } from '@/lib/auth';
import type { Module, UserAccess } from '@/lib/auth';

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

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    if (newPassword.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await changePassword(userEmail, '', newPassword);

      if (result.success) {
        let userToPass: UserAccess | null = null;
        
        if (result.user) {
          userToPass = result.user;
        } else {
          const userJson = localStorage.getItem('slackUser');
          if (userJson) {
            try {
              const parsed = JSON.parse(userJson);
              parsed.requiresPasswordChange = false;
              localStorage.setItem('slackUser', JSON.stringify(parsed));
              userToPass = parsed;
            } catch (e) {
              console.error('[MODAL] Failed to parse user:', e);
            }
          }
        }

        if (userToPass) {
          onPasswordChanged(userToPass);
        }
        
        setSuccess('¡Contraseña actualizada exitosamente!');
        setTimeout(() => {
          onClose();
        }, 300);
      } else {
        setError(result.error || 'Error al cambiar contraseña');
      }
    } catch (err) {
      setError('Error al cambiar contraseña');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-4 text-white">
          <h2 className="text-xl font-bold">Change Password</h2>
          <p className="text-purple-100 text-sm">Update your temporary password</p>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex gap-2">
              <X className="w-5 h-5 text-red-600 flex-shrink-0" />
              <p className="text-red-700 text-sm">{error}</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Nueva Contraseña
            </label>
            <div className="relative">
              <input
                type={showPasswords ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="••••••••"
                disabled={isSubmitting}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Confirmar Contraseña
            </label>
            <div className="relative">
              <input
                type={showPasswords ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="••••••••"
                disabled={isSubmitting}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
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

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
            >
              {isSubmitting ? 'Actualizando...' : 'Actualizar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// User Profile Panel
function UserProfilePanel({
  user,
  onClose,
}: {
  user: UserAccess;
  onClose: () => void;
}) {
  const [showMoreDetails, setShowMoreDetails] = useState(false);

  return (
    <div className="absolute right-0 top-16 w-96 bg-white rounded-lg shadow-2xl border border-gray-200 z-40 max-h-96 overflow-y-auto">
      <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-purple-700 px-6 py-4 text-white flex justify-between items-center">
        <h3 className="font-bold">Profile & Access</h3>
        <button onClick={onClose} className="hover:bg-purple-500 p-1 rounded">
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* User Info */}
        <div>
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-gradient-to-br from-purple-600 to-purple-700 rounded-full flex items-center justify-center text-white font-bold text-lg">
              {user.firstName.charAt(0)}
            </div>
            <div>
              <p className="font-bold text-gray-900">{user.firstName} {user.lastName}</p>
              <p className="text-sm text-gray-500">{user.email}</p>
            </div>
          </div>
        </div>

        {/* Access Details */}
        <div className="border-t border-gray-200 pt-4 space-y-3">
          <h4 className="font-semibold text-gray-900 text-sm flex items-center gap-2">
            <Shield className="w-4 h-4 text-purple-600" />
            Access Information
          </h4>
          
          <div className="bg-gray-50 rounded-lg p-3 space-y-2">
            <div className="flex justify-between">
              <span className="text-gray-600 text-sm">Access Level:</span>
              <span className="font-semibold text-purple-600">{getAccessLevelName(user.accessLevel)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600 text-sm">Status:</span>
              <div className="flex items-center gap-1">
                {user.isActive ? (
                  <>
                    <Check className="w-4 h-4 text-green-600" />
                    <span className="text-green-600 text-sm font-semibold">Active</span>
                  </>
                ) : (
                  <>
                    <X className="w-4 h-4 text-red-600" />
                    <span className="text-red-600 text-sm font-semibold">Inactive</span>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Password Status */}
        {user.requiresPasswordChange && (
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
            <p className="text-yellow-800 text-sm font-medium">
              ⚠️ Temporary password detected. Please change your password.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// Slack Chat Interface
export default function DashboardPage() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [passwordChangeOpen, setPasswordChangeOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [selectedChannel, setSelectedChannel] = useState('general');
  const [currentUser, setCurrentUser] = useState<UserAccess | null>(null);

  useEffect(() => {
    if (!user) {
      router.push('/login');
      return;
    }

    // Check if password change is needed
    if (user.requiresPasswordChange && !passwordChangeOpen) {
      setPasswordChangeOpen(true);
    }

    setCurrentUser(user);
  }, [user, router, passwordChangeOpen]);

  const handlePasswordChanged = (updatedUser: UserAccess) => {
    setCurrentUser(updatedUser);
    setPasswordChangeOpen(false);
  };

  if (!currentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-gray-500">Loading...</p>
      </div>
    );
  }

  const channels = [
    { id: 'general', name: 'general', icon: Hash },
    { id: 'random', name: 'random', icon: Hash },
    { id: 'announcements', name: 'announcements', icon: Hash },
  ];

  const directMessages = [
    { id: 'john', name: 'John Smith', online: true },
    { id: 'sarah', name: 'Sarah Johnson', online: false },
  ];

  return (
    <div className="h-screen bg-white flex flex-col">
      <PasswordChangeModal
        isOpen={passwordChangeOpen}
        onClose={() => setPasswordChangeOpen(false)}
        userEmail={currentUser.email}
        onPasswordChanged={handlePasswordChanged}
      />

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <div className="w-64 bg-gradient-to-b from-slate-900 to-slate-800 text-white flex flex-col">
          {/* Workspace Header */}
          <div className="p-4 border-b border-slate-700">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center font-bold text-sm">
                S
              </div>
              <span className="font-bold text-lg">Slack</span>
            </div>
            <p className="text-xs text-slate-400">Your Workspace</p>
          </div>

          {/* Channels */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="mb-6">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-2">
                Channels
              </p>
              <div className="space-y-1">
                {channels.map((channel) => (
                  <button
                    key={channel.id}
                    onClick={() => setSelectedChannel(channel.id)}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                      selectedChannel === channel.id
                        ? 'bg-purple-600 text-white'
                        : 'text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    <Hash className="w-4 h-4 inline mr-2" />
                    {channel.name}
                  </button>
                ))}
              </div>
            </div>

            {/* Direct Messages */}
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-3 px-2">
                Direct Messages
              </p>
              <div className="space-y-1">
                {directMessages.map((dm) => (
                  <button
                    key={dm.id}
                    className="w-full text-left px-3 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-700 transition-colors flex items-center gap-2"
                  >
                    <div className={`w-2 h-2 rounded-full ${dm.online ? 'bg-green-500' : 'bg-gray-500'}`} />
                    {dm.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* User Profile Button */}
          <div className="p-4 border-t border-slate-700">
            <button
              onClick={() => setProfileOpen(!profileOpen)}
              className="w-full flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-slate-700 transition-colors"
            >
              <div className="w-8 h-8 bg-gradient-to-br from-purple-500 to-purple-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                {currentUser.firstName.charAt(0)}
              </div>
              <div className="text-left text-sm flex-1">
                <p className="font-semibold text-white">{currentUser.firstName}</p>
                <p className="text-xs text-slate-400">{currentUser.roleName}</p>
              </div>
            </button>
          </div>
        </div>

        {/* Main Chat Area */}
        <div className="flex-1 flex flex-col bg-white">
          {/* Channel Header */}
          <div className="bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <Hash className="w-5 h-5 text-gray-600" />
              <h2 className="text-lg font-bold text-gray-900 capitalize">{selectedChannel}</h2>
            </div>
            <div className="flex items-center gap-3">
              <button className="p-2 hover:bg-gray-100 rounded-lg transition-colors">
                <Settings className="w-5 h-5 text-gray-600" />
              </button>
            </div>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {/* Sample Messages */}
            <div className="flex gap-3">
              <div className="w-10 h-10 bg-blue-500 rounded-full flex-shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900">Sarah Johnson</span>
                  <span className="text-xs text-gray-500">10:30 AM</span>
                </div>
                <p className="text-gray-700 mt-1">Welcome to the Slack system! Great to see you here.</p>
              </div>
            </div>

            <div className="flex gap-3">
              <div className="w-10 h-10 bg-green-500 rounded-full flex-shrink-0" />
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-gray-900">John Smith</span>
                  <span className="text-xs text-gray-500">10:35 AM</span>
                </div>
                <p className="text-gray-700 mt-1">This is looking great! Check out the access control being tested.</p>
              </div>
            </div>
          </div>

          {/* Message Input */}
          <div className="bg-white border-t border-gray-200 px-6 py-4">
            <div className="flex gap-3">
              <input
                type="text"
                placeholder="Message #general"
                className="flex-1 px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
              />
              <button className="p-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors">
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Profile Panel */}
        {profileOpen && (
          <UserProfilePanel
            user={currentUser}
            onClose={() => setProfileOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
