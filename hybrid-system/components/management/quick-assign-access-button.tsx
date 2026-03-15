'use client';

import { useState } from 'react';
import { assignSystemAccess } from '@/app/actions/assign-system-access-actions';

export function QuickAssignAccessButton({ email }: { email: string }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleAssign = async () => {
    setLoading(true);
    setMessage('');

    const result = await assignSystemAccess(email, 'cortex-xdr');

    if (result.success) {
      setMessage(`✓ ${result.message}`);
    } else {
      setMessage(`✗ ${result.message}`);
    }

    setLoading(false);
  };

  return (
    <div className="flex flex-col gap-2">
      <button
        onClick={handleAssign}
        disabled={loading}
        className="px-3 py-1 bg-primary text-primary-foreground rounded text-sm hover:bg-primary/90 disabled:opacity-50"
      >
        {loading ? 'Asignando...' : '→ Cortex XDR'}
      </button>
      {message && (
        <p className={`text-xs ${message.startsWith('✓') ? 'text-green-600' : 'text-red-600'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
