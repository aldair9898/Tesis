'use client';

import { useState } from 'react';
import { setupCortexXDRFirestore } from '@/app/actions/setup-firestore-actions';
import { Button } from '@/components/ui/button';
import { AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';

export function SetupFirestoreButton() {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleSetup = async () => {
    setLoading(true);
    setMessage(null);

    try {
      const result = await setupCortexXDRFirestore();

      if (result.success) {
        setMessage({ type: 'success', text: result.message });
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
    <div className="bg-yellow-50 p-6 rounded-lg border border-yellow-200">
      <h2 className="text-xl font-bold mb-4 text-yellow-900">⚙️ Setup Firestore</h2>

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

      <p className="text-sm text-yellow-800 mb-4">
        Ejecuta esto UNA VEZ para configurar Firestore con la categoría cortex-xdr y los accesses necesarios.
      </p>

      <Button
        onClick={handleSetup}
        disabled={loading}
        variant="outline"
        className="w-full"
      >
        {loading ? (
          <>
            <Loader2 size={16} className="mr-2 animate-spin" />
            Configurando...
          </>
        ) : (
          '🔧 Configurar Cortex XDR en Firestore'
        )}
      </Button>
    </div>
  );
}
