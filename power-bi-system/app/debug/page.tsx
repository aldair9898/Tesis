'use client';

import { useState } from 'react';
import { verifyUserAccess } from '@/lib/auth';

export default function DebugPage() {
  const [email, setEmail] = useState('proveedor560@culqi.com');
  const [password, setPassword] = useState('selene22');
  const [result, setResult] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    setLoading(true);
    try {
      const res = await verifyUserAccess(email, password);
      console.log('Full result:', res);
      setResult(res);
    } catch (err) {
      console.error('Error:', err);
      setResult({ error: String(err) });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold mb-8">Debug: Verify User Access</h1>
        
        <div className="bg-white rounded-lg p-6 shadow mb-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2 border rounded-lg"
              />
            </div>
            <button
              onClick={handleVerify}
              disabled={loading}
              className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Verificando...' : 'Verificar'}
            </button>
          </div>
        </div>

        {result && (
          <div className="bg-white rounded-lg p-6 shadow">
            <h2 className="text-2xl font-bold mb-4">Resultado:</h2>
            <pre className="bg-gray-100 p-4 rounded overflow-auto max-h-96 text-sm">
              {JSON.stringify(result, null, 2)}
            </pre>
            
            {result.success && result.user && (
              <div className="mt-6 space-y-4">
                <div className="border-t pt-4">
                  <h3 className="font-bold text-lg mb-2">Datos del Usuario:</h3>
                  <ul className="space-y-2 text-sm">
                    <li><strong>Email:</strong> {result.user.email}</li>
                    <li><strong>Nombre:</strong> {result.user.firstName} {result.user.lastName}</li>
                    <li><strong>roleName (sin procesar):</strong> <code className="bg-gray-100 px-2 py-1">{result.user.roleName}</code></li>
                    <li><strong>accessLevel (mapeado):</strong> <code className="bg-gray-100 px-2 py-1">{result.user.accessLevel}</code></li>
                    <li><strong>isActive:</strong> {String(result.user.isActive)}</li>
                    <li><strong>isLocked:</strong> {String(result.user.isLocked)}</li>
                    <li><strong>requiresPasswordChange:</strong> {String(result.user.requiresPasswordChange)}</li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
