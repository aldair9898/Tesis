'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldOff, UserX, AlertTriangle } from 'lucide-react';
import { Alert, AlertIcon, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export default function AccountDisabledPage() {
  const router = useRouter();
  const [countdown, setCountdown] = useState(10);

  useEffect(() => {
    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          router.push('/signin');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-orange-500/5 via-background to-orange-500/10 p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Card Principal */}
        <div className="rounded-2xl border border-border/50 bg-card shadow-2xl shadow-orange-500/10">
          {/* Header con gradiente naranja */}
          <div className="rounded-t-2xl bg-gradient-to-r from-orange-500 to-orange-600 p-8 text-center text-white">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
              <ShieldOff className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold">Cuenta Deshabilitada</h1>
            <p className="mt-2 text-sm text-white/90">
              Tu cuenta ha sido desactivada
            </p>
          </div>

          {/* Contenido */}
          <div className="space-y-6 p-8">
            <Alert className="border-orange-200 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950 dark:text-orange-200">
              <AlertIcon>
                <AlertTriangle className="text-orange-600 dark:text-orange-400" />
              </AlertIcon>
              <AlertTitle>Acceso Deshabilitado</AlertTitle>
              <AlertDescription>
                Esta cuenta ha sido desactivada por un administrador del sistema.
              </AlertDescription>
            </Alert>

            <div className="rounded-lg bg-muted/50 p-4">
              <div className="flex items-center gap-3">
                <UserX className="h-5 w-5 text-muted-foreground" />
                <div className="flex-1">
                  <p className="text-sm text-muted-foreground">
                    No puedes acceder al sistema con una cuenta deshabilitada.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h3 className="font-semibold">Posibles razones:</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-xs font-semibold text-orange-600 dark:text-orange-400">
                    •
                  </span>
                  <span>Cambio de rol o posición en la organización</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-xs font-semibold text-orange-600 dark:text-orange-400">
                    •
                  </span>
                  <span>Finalización del contrato o periodo de acceso</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-xs font-semibold text-orange-600 dark:text-orange-400">
                    •
                  </span>
                  <span>Violación de políticas de seguridad</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-orange-500/10 text-xs font-semibold text-orange-600 dark:text-orange-400">
                    •
                  </span>
                  <span>Cuenta inactiva por periodo prolongado</span>
                </li>
              </ul>
            </div>

            <div className="rounded-lg border border-orange-200 bg-orange-50/50 p-4 dark:border-orange-800 dark:bg-orange-950/50">
              <p className="text-sm text-orange-800 dark:text-orange-200">
                <strong className="font-semibold">¿Necesitas acceso?</strong> Contacta al administrador del sistema o al departamento de Recursos Humanos para solicitar la reactivación de tu cuenta.
              </p>
            </div>

            <Button 
              onClick={() => router.push('/signin')} 
              className="w-full"
              variant="outline"
            >
              Volver al Inicio de Sesión
            </Button>

            <p className="text-center text-xs text-muted-foreground">
              Redirigiendo automáticamente en {countdown} segundos...
            </p>
          </div>
        </div>

        {/* Footer */}
        <p className="text-center text-sm text-muted-foreground">
          ¿Crees que esto es un error?{' '}
          <span className="font-semibold text-foreground">Contacta a soporte técnico</span>
        </p>
      </div>
    </div>
  );
}
