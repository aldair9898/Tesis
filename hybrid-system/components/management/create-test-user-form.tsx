'use client';

import { useState, useMemo } from 'react';
import { createTestUser } from '@/app/actions/test-user-actions';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { useCollection, useFirestore } from '@/src/firebase';
import { collection } from 'firebase/firestore';
import type { Role } from '@/app/lib/definitions';

export function CreateTestUserForm() {
  const firestore = useFirestore();
  const [email, setEmail] = useState('test@example.com');
  const [password, setPassword] = useState('TestPassword123!');
  const [roleId, setRoleId] = useState('');
  const [systemIds, setSystemIds] = useState('cortex-xdr,datalakes,qualys');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const rolesQuery = useMemo(() => (firestore ? collection(firestore, 'roles') : null), [firestore]);
  const { data: roles = [] } = useCollection<Role>(rolesQuery);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage(null);

    if (!roleId) {
      setMessage({ type: 'error', text: 'Por favor selecciona un rol' });
      setLoading(false);
      return;
    }

    try {
      const systems = systemIds.split(',').map(s => s.trim()).filter(s => s);
      const result = await createTestUser(email, password, roleId, systems);

      if (result.success) {
        setMessage({ type: 'success', text: result.message });
        setEmail('');
        setPassword('');
        setRoleId('');
      } else {
        setMessage({ type: 'error', text: result.message });
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white p-6 rounded-lg border border-gray-200">
      <h2 className="text-xl font-bold mb-4">Crear Usuario de Prueba</h2>

      {message && (
        <div className={`mb-4 p-4 rounded-lg flex items-start gap-3 ${
          message.type === 'success'
            ? 'bg-green-50 text-green-700 border border-green-200'
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle2 size={20} className="flex-shrink-0 mt-0.5" />
          ) : (
            <AlertCircle size={20} className="flex-shrink-0 mt-0.5" />
          )}
          <p>{message.text}</p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Email
          </label>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="usuario@example.com"
            required
            disabled={loading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Contraseña
          </label>
          <Input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Contraseña segura"
            required
            disabled={loading}
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Rol
          </label>
          <select
            value={roleId}
            onChange={(e) => setRoleId(e.target.value)}
            className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            disabled={loading}
          >
            <option value="">-- Selecciona un rol --</option>
            {(roles || []).map(role => (
              <option key={role.id} value={role.id}>
                {role.name || role.id}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Sistemas (separados por coma)
          </label>
          <Input
            type="text"
            value={systemIds}
            onChange={(e) => setSystemIds(e.target.value)}
            placeholder="cortex-xdr, datalakes, qualys"
            disabled={loading}
          />
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="w-full"
        >
          {loading ? (
            <>
              <Loader2 size={16} className="mr-2 animate-spin" />
              Creando...
            </>
          ) : (
            'Crear Usuario'
          )}
        </Button>
      </form>

      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700">
        <p className="font-medium mb-2">💡 Instrucciones:</p>
        <ul className="space-y-1 text-xs">
          <li>1. Selecciona un rol existente del dropdown</li>
          <li>2. Ingresa el email y contraseña</li>
          <li>3. Especifica los sistemas a los que tendrá acceso</li>
          <li>4. El usuario podrá acceder a esos sistemas con sus credenciales</li>
        </ul>
      </div>
    </div>
  );
}
