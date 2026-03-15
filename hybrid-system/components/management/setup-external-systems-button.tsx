'use client';

import { useState } from 'react';
import { setupFirestoreForExternalSystems, getUserAccess } from '@/app/actions/setup-external-systems-actions';

export function SetupExternalSystemsButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [userAccess, setUserAccess] = useState<any>(null);
  const [showUserAccess, setShowUserAccess] = useState(false);
  const [firestoreInitLoading, setFirestoreInitLoading] = useState(false);
  const [firestoreInitMessage, setFirestoreInitMessage] = useState('');
  const [firestoreInitError, setFirestoreInitError] = useState('');

  const handleInitFirestore = async () => {
    setFirestoreInitLoading(true);
    setFirestoreInitMessage('');
    setFirestoreInitError('');

    try {
      const response = await fetch('/api/init-firestore', {
        method: 'POST',
      });

      const data = await response.json();

      if (data.success) {
        setFirestoreInitMessage(
          `✓ ${data.message}\n📊 Roles: ${data.data.rolesCreated} | Categorías: ${data.data.categoriesCreated} | Accesos: ${data.data.accessesCreated}`
        );
      } else {
        setFirestoreInitError(`✗ Error: ${data.error}`);
      }
    } catch (err) {
      setFirestoreInitError(`✗ ${err instanceof Error ? err.message : 'Error desconocido'}`);
    }

    setFirestoreInitLoading(false);
  };

  const handleSetup = async () => {
    setLoading(true);
    setMessage('');
    setError('');

    const result = await setupFirestoreForExternalSystems();

    if (result.success) {
      setMessage(
        `✓ ${result.message}\n📊 Sistemas: ${result.systemsCreated} | Roles procesados: ${result.rolesProcessed} | Accesos creados: ${result.accessesCreated}`
      );
    } else {
      setError(`✗ ${result.message}`);
    }

    setLoading(false);
  };

  const handleCheckAccess = async () => {
    if (!userEmail) {
      setError('Ingresa un email');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    const result = await getUserAccess(userEmail);

    if (result.success) {
      setUserAccess(result);
      setShowUserAccess(true);
      setMessage(`✓ Usuario encontrado: ${result.totalAccess} sistemas`);
    } else {
      setError(`✗ ${result.message}`);
    }

    setLoading(false);
  };

  return (
    <div className="w-full space-y-4">
      {/* Initialize Firestore */}
      <div className="p-4 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800 rounded-lg">
        <h3 className="font-semibold text-purple-900 dark:text-purple-200 mb-2">
          🚀 Inicializar Base de Datos
        </h3>
        <p className="text-sm text-purple-800 dark:text-purple-300 mb-4">
          Crea roles, categorías de sistemas y accesos automáticamente.
        </p>
        <button
          onClick={handleInitFirestore}
          disabled={firestoreInitLoading}
          className="px-4 py-2 bg-purple-600 text-white rounded font-medium hover:bg-purple-700 disabled:opacity-50"
        >
          {firestoreInitLoading ? 'Inicializando...' : '🗄️ Inicializar Firestore'}
        </button>

        {firestoreInitMessage && (
          <div className="mt-3 p-3 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-sm rounded whitespace-pre-line">
            {firestoreInitMessage}
          </div>
        )}

        {firestoreInitError && (
          <div className="mt-3 p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-sm rounded">
            {firestoreInitError}
          </div>
        )}
      </div>

      {/* Setup Button */}
      <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg">
        <h3 className="font-semibold text-yellow-900 dark:text-yellow-200 mb-2">
          ⚙️ Configuración Inicial de Sistemas Externos
        </h3>
        <p className="text-sm text-yellow-800 dark:text-yellow-300 mb-4">
          Crea las categorías de todos los sistemas y asigna accesos automáticamente a todos los roles.
        </p>
        <button
          onClick={handleSetup}
          disabled={loading}
          className="px-4 py-2 bg-yellow-600 text-white rounded font-medium hover:bg-yellow-700 disabled:opacity-50"
        >
          {loading ? 'Configurando...' : '🔧 Configurar Ahora'}
        </button>

        {message && (
          <div className="mt-3 p-3 bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400 text-sm rounded whitespace-pre-line">
            {message}
          </div>
        )}

        {error && (
          <div className="mt-3 p-3 bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-400 text-sm rounded">
            {error}
          </div>
        )}
      </div>

      {/* Check User Access */}
      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
        <h3 className="font-semibold text-blue-900 dark:text-blue-200 mb-2">
          👤 Verificar Acceso de Usuario
        </h3>
        <div className="flex gap-2 mb-4">
          <input
            type="email"
            placeholder="Email del usuario"
            value={userEmail}
            onChange={(e) => setUserEmail(e.target.value)}
            className="flex-1 px-3 py-2 border border-input rounded-md text-foreground bg-background text-sm"
          />
          <button
            onClick={handleCheckAccess}
            disabled={loading}
            className="px-4 py-2 bg-blue-600 text-white rounded font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? '...' : '🔍'}
          </button>
        </div>

        {showUserAccess && userAccess && (
          <div className="space-y-2">
            <div className="p-3 bg-blue-100 dark:bg-blue-900/30 rounded text-sm">
              <p className="font-medium">Email: {userAccess.email}</p>
              <p className="text-xs">Rol: {userAccess.roleId}</p>
              <p className="text-xs">Total de accesos: {userAccess.totalAccess}</p>
            </div>
            <div className="space-y-1 max-h-48 overflow-y-auto">
              {userAccess.accesses?.map((access: any) => (
                <div
                  key={access.id}
                  className="p-2 bg-blue-50 dark:bg-blue-900/10 rounded text-xs border border-blue-200 dark:border-blue-800"
                >
                  ✓ {access.categoryId}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
