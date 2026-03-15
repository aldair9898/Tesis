'use client';

import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { Alert, AlertIcon, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { ShieldAlert } from 'lucide-react';

export default function Page() {
  const router = useRouter();

  useEffect(() => {
    // Redirigir automáticamente al login después de 3 segundos
    const timeout = setTimeout(() => {
      router.push('/signin');
    }, 3000);

    return () => clearTimeout(timeout);
  }, [router]);

  return (
    <div className="flex flex-col items-center justify-center space-y-6">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10">
        <ShieldAlert className="h-8 w-8 text-destructive" />
      </div>
      
      <div className="space-y-2 text-center">
        <h1 className="text-2xl font-semibold tracking-tight">
          Registro No Disponible
        </h1>
        <p className="text-sm text-muted-foreground max-w-md">
          El registro de nuevos usuarios está restringido. Solo los administradores del sistema pueden crear cuentas de usuario.
        </p>
      </div>

      <Alert className="max-w-md">
        <AlertIcon>
          <ShieldAlert />
        </AlertIcon>
        <AlertTitle>Acceso Restringido</AlertTitle>
        <AlertDescription>
          Si necesitas acceso al sistema, contacta con el administrador de tu organización.
        </AlertDescription>
      </Alert>

      <Button onClick={() => router.push('/signin')}>
        Volver al Inicio de Sesión
      </Button>

      <p className="text-xs text-muted-foreground">
        Redirigiendo automáticamente en 3 segundos...
      </p>
    </div>
  );
}
