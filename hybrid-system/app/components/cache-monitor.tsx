'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { KeenIcon } from '@/components/keenicons';

/**
 * Componente de desarrollo para monitorear el cache
 * Solo se muestra en development mode
 * 
 * Uso: Agregar <CacheMonitor /> en cualquier página
 */
export function CacheMonitor() {
  const [stats, setStats] = useState({ total: 0, valid: 0, expired: 0 });
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV !== 'development') return;

    const interval = setInterval(async () => {
      try {
        const response = await fetch('/api/cache/stats');
        const data = await response.json();
        setStats(data);
      } catch (error) {
        console.error('Error fetching cache stats:', error);
      }
    }, 2000);

    return () => clearInterval(interval);
  }, []);

  if (process.env.NODE_ENV !== 'development') {
    return null;
  }

  return (
    <>
      {/* Botón flotante */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="fixed bottom-4 right-4 z-50 size-12 rounded-full bg-blue-600 text-white shadow-lg hover:bg-blue-700 transition-all flex items-center justify-center"
        title="Cache Monitor"
      >
        <KeenIcon icon="chart-line" className="text-xl" />
      </button>

      {/* Panel de estadísticas */}
      {isOpen && (
        <Card className="fixed bottom-20 right-4 z-50 w-80 shadow-2xl border-2 border-blue-500">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold">
                🔥 Cache Monitor
              </CardTitle>
              <button
                onClick={() => setIsOpen(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <KeenIcon icon="cross" />
              </button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Estadísticas */}
            <div className="grid grid-cols-3 gap-2">
              <div className="text-center p-2 bg-blue-50 rounded">
                <div className="text-2xl font-bold text-blue-600">
                  {stats.total}
                </div>
                <div className="text-xs text-gray-600">Total</div>
              </div>
              <div className="text-center p-2 bg-green-50 rounded">
                <div className="text-2xl font-bold text-green-600">
                  {stats.valid}
                </div>
                <div className="text-xs text-gray-600">Válidos</div>
              </div>
              <div className="text-center p-2 bg-red-50 rounded">
                <div className="text-2xl font-bold text-red-600">
                  {stats.expired}
                </div>
                <div className="text-xs text-gray-600">Expirados</div>
              </div>
            </div>

            {/* Hit Rate */}
            <div className="p-3 bg-gradient-to-r from-green-50 to-blue-50 rounded">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">
                  Cache Hit Rate
                </span>
                <Badge className="bg-green-100 text-green-800 hover:bg-green-100">
                  ~{stats.total > 0 ? Math.round((stats.valid / stats.total) * 100) : 0}%
                </Badge>
              </div>
            </div>

            {/* Acciones */}
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={async () => {
                  await fetch('/api/cache/clear', { method: 'POST' });
                  setStats({ total: 0, valid: 0, expired: 0 });
                }}
              >
                <KeenIcon icon="trash" className="text-sm me-1" />
                Limpiar
              </Button>
              <Button
                size="sm"
                variant="outline"
                className="flex-1"
                onClick={async () => {
                  const response = await fetch('/api/cache/stats');
                  const data = await response.json();
                  setStats(data);
                }}
              >
                <KeenIcon icon="arrows-circle" className="text-sm me-1" />
                Refresh
              </Button>
            </div>

            {/* Info */}
            <div className="text-xs text-gray-500 pt-2 border-t">
              <div className="flex items-center gap-1">
                <KeenIcon icon="information-2" className="text-blue-500" />
                <span>Actualiza cada 2 segundos</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
}
