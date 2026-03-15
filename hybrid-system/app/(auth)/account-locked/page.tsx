'use client';

import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ShieldX, Mail, AlertTriangle } from 'lucide-react';
import { Alert, AlertIcon, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export default function AccountLockedPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams?.get('email') || '';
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
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-destructive/5 via-background to-destructive/10 p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Card Principal */}
        <div className="rounded-2xl border border-border/50 bg-card shadow-2xl shadow-destructive/10">
          {/* Header con gradiente rojo */}
          <div className="rounded-t-2xl bg-gradient-to-r from-destructive to-destructive/80 p-8 text-center text-white">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-white/20 backdrop-blur-sm">
              <ShieldX className="h-8 w-8" />
            </div>
            <h1 className="text-2xl font-bold">Cuenta Bloqueada</h1>
            <p className="mt-2 text-sm text-white/90">
              Tu cuenta ha sido bloqueada por seguridad
            </p>
          </div>

          {/* Contenido */}
          <div className="space-y-6 p-8">
            <Alert variant="destructive">
              <AlertIcon>
                <AlertTriangle />
              </AlertIcon>
              <AlertTitle>Acceso Denegado</AlertTitle>
              <AlertDescription>
                Tu cuenta ha sido bloqueada temporalmente debido a múltiples intentos de inicio de sesión fallidos.
              </AlertDescription>
            </Alert>

            {email && (
              <div className="rounded-lg bg-muted/50 p-4">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-muted-foreground" />
                  <div className="flex-1">
                    <p className="text-sm font-medium text-muted-foreground">Cuenta bloqueada:</p>
                    <p className="text-sm font-semibold">{email}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-4">
              <h3 className="font-semibold">¿Qué debo hacer?</h3>
              <ul className="space-y-2 text-sm text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    1
                  </span>
                  <span>Contacta a tu administrador del sistema para desbloquear tu cuenta</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    2
                  </span>
                  <span>Verifica que estés usando las credenciales correctas</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="mt-1 flex h-5 w-5 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary">
                    3
                  </span>
                  <span>Espera a que un administrador reactive tu cuenta</span>
                </li>
              </ul>
            </div>

            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <p className="text-sm text-muted-foreground">
                <strong className="text-foreground">Nota de seguridad:</strong> Por tu protección, las cuentas se bloquean automáticamente después de 5 intentos fallidos de inicio de sesión.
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
          ¿Necesitas ayuda urgente?{' '}
          <span className="font-semibold text-foreground">Contacta al departamento de IT</span>
        </p>
      </div>
    </div>
  );
}
