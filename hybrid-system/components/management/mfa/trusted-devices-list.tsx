/**
 * Trusted Devices List Component
 * Displays and manages user's trusted devices for MFA
 */

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Smartphone,
  Monitor,
  Tablet,
  Laptop,
  Trash2,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import { getTrustedDevices, removeTrustedDevice, removeAllTrustedDevices } from '@/app/actions/trusted-devices-actions';

interface TrustedDevice {
  id: string;
  deviceFingerprint: string;
  deviceName: string;
  browser?: string;
  os?: string;
  deviceType: 'mobile' | 'tablet' | 'desktop' | string;
  addedAt: Date | string;
  lastUsed: Date | string;
  ipAddress?: string;
  isCurrent?: boolean;
}

interface TrustedDevicesListProps {
  userId: string;
}

export function TrustedDevicesList({ userId }: TrustedDevicesListProps) {
  const [devices, setDevices] = useState<TrustedDevice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [removingDevice, setRemovingDevice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showRemoveAll, setShowRemoveAll] = useState(false);

  useEffect(() => {
    loadDevices();
  }, [userId]);

  const loadDevices = async () => {
    setIsLoading(true);
    setError(null);

    console.log('🔄 Cargando dispositivos para userId:', userId);
    const result = await getTrustedDevices(userId);
    console.log('📱 Resultado de getTrustedDevices:', result);
    
    if (result.success && result.devices) {
      console.log('✅ Dispositivos cargados:', result.devices.length);
      setDevices(result.devices as any);
    } else {
      console.error('❌ Error al cargar dispositivos:', result.error);
      setError(result.error || 'Error al cargar dispositivos');
    }

    setIsLoading(false);
  };

  const handleRemoveDevice = async (deviceId: string) => {
    setRemovingDevice(deviceId);
    setError(null);

    const result = await removeTrustedDevice(userId, deviceId);

    if (result.success) {
      await loadDevices();
    } else {
      setError(result.error || 'Error al eliminar dispositivo');
    }

    setRemovingDevice(null);
  };

  const handleRemoveAllDevices = async () => {
    setIsLoading(true);
    setError(null);

    const result = await removeAllTrustedDevices(userId);

    if (result.success) {
      await loadDevices();
      setShowRemoveAll(false);
    } else {
      setError(result.error || 'Error al eliminar todos los dispositivos');
    }

    setIsLoading(false);
  };

  const getDeviceIcon = (type: string) => {
    switch (type) {
      case 'mobile':
        return <Smartphone className="h-5 w-5" />;
      case 'tablet':
        return <Tablet className="h-5 w-5" />;
      case 'desktop':
        return <Laptop className="h-5 w-5" />;
      default:
        return <Monitor className="h-5 w-5" />;
    }
  };

  const formatDate = (date: Date | string) => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return dateObj.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>Dispositivos Confiables</CardTitle>
            <CardDescription>
              Estos dispositivos no requieren verificación MFA al iniciar sesión
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={loadDevices}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {isLoading && devices.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-2" />
            <p>Cargando dispositivos...</p>
          </div>
        ) : devices.length === 0 ? (
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              No tienes dispositivos confiables registrados. 
              Después de tu próximo inicio de sesión con MFA, este dispositivo se agregará automáticamente.
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <div className="space-y-3">
              {devices.map((device) => (
                <div
                  key={device.id}
                  className="flex items-start gap-4 p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div className="mt-1 text-muted-foreground">
                    {getDeviceIcon(device.deviceType)}
                  </div>

                  <div className="flex-1 space-y-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium">{device.deviceName}</h4>
                      {device.isCurrent && (
                        <Badge variant="default" className="text-xs">
                          <CheckCircle2 className="h-3 w-3 mr-1" />
                          Actual
                        </Badge>
                      )}
                    </div>

                    <div className="text-sm text-muted-foreground space-y-0.5">
                      {device.browser && device.os && (
                        <p>{device.browser} • {device.os}</p>
                      )}
                      <p>Agregado: {formatDate(device.addedAt)}</p>
                      <p>Último uso: {formatDate(device.lastUsed)}</p>
                      {device.ipAddress && (
                        <p className="font-mono text-xs">IP: {device.ipAddress}</p>
                      )}
                    </div>
                  </div>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleRemoveDevice(device.id)}
                    disabled={removingDevice === device.id}
                  >
                    {removingDevice === device.id ? (
                      <RefreshCw className="h-4 w-4 animate-spin" />
                    ) : (
                      <Trash2 className="h-4 w-4 text-destructive" />
                    )}
                  </Button>
                </div>
              ))}
            </div>

            {devices.length > 1 && (
              <div className="pt-4 border-t">
                {!showRemoveAll ? (
                  <Button
                    variant="outline"
                    onClick={() => setShowRemoveAll(true)}
                    className="w-full text-destructive hover:text-destructive"
                  >
                    <Trash2 className="h-4 w-4 mr-2" />
                    Eliminar Todos los Dispositivos
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>
                        ¿Estás seguro? Necesitarás verificar MFA en todos tus dispositivos nuevamente.
                      </AlertDescription>
                    </Alert>
                    <div className="flex gap-2">
                      <Button
                        variant="destructive"
                        onClick={handleRemoveAllDevices}
                        disabled={isLoading}
                        className="flex-1"
                      >
                        Sí, Eliminar Todos
                      </Button>
                      <Button
                        variant="outline"
                        onClick={() => setShowRemoveAll(false)}
                        className="flex-1"
                      >
                        Cancelar
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
