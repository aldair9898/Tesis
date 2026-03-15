'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, Info } from 'lucide-react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useForm } from 'react-hook-form';
import { Alert, AlertIcon, AlertTitle, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { LoaderCircleIcon } from 'lucide-react';
import { getSigninSchema, SigninSchemaType } from '../forms/signin-schema';
import { useAuthContext } from '@/src/context/auth-context';
import { VerifyMFADialog } from '@/app/components/mfa/verify-mfa-dialog';
import { checkLoginStatus, registerFailedAttempt, registerSuccessfulLogin } from '@/app/actions/auth-actions';

export default function Page() {
  const router = useRouter();
  const { auth } = useAuthContext();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showMFADialog, setShowMFADialog] = useState(false);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string>('');
  const [deviceFingerprint, setDeviceFingerprint] = useState<string | null>(null);
  const [remainingAttempts, setRemainingAttempts] = useState<number | null>(null);

  const form = useForm<SigninSchemaType>({
    resolver: zodResolver(getSigninSchema()),
    defaultValues: {
      email: '',
      password: '',
      rememberMe: false,
    },
  });

  async function onSubmit(values: SigninSchemaType) {
    setIsProcessing(true);
    setError(null);
    setRemainingAttempts(null);

    if (!auth) {
      setError('El servicio de autenticación no está disponible.');
      setIsProcessing(false);
      return;
    }

    try {
      // 1. Pre-verificar estado de la cuenta (bloqueado/deshabilitado)
      const statusCheck = await checkLoginStatus(values.email);
      if (!statusCheck.allow) {
        setError(statusCheck.error || 'No se puede iniciar sesión.');
        setIsProcessing(false);
        
        // Redirigir a páginas específicas si está bloqueado o deshabilitado
        if (statusCheck.error?.includes('bloqueada')) {
          router.push('/account-locked?email=' + encodeURIComponent(values.email));
        } else if (statusCheck.error?.includes('desactivada')) {
          router.push('/account-disabled');
        }
        return;
      }

      // 2. Intentar login con Firebase
      const userCredential = await signInWithEmailAndPassword(auth, values.email, values.password);
      const firebaseUser = userCredential.user;

      // 3. Verificar MFA requerido y estado del dispositivo ANTES de registrar
      const checkMFAResponse = await fetch('/api/mfa/check-mfa-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: firebaseUser.uid })
      });
      
      const { mfaEnabled, requireMFA, deviceFingerprint: fingerprint, deviceTrusted } = await checkMFAResponse.json();

      // 4. Registrar login exitoso con información de dispositivo y MFA
      const userAgentString = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';
      await registerSuccessfulLogin(
        values.email, 
        undefined, 
        userAgentString, 
        mfaEnabled && requireMFA, // mfaUsed = true si MFA es requerido
        deviceTrusted // deviceTrusted = estado actual del dispositivo
      );

      // 5. Si MFA es requerido, mostrar diálogo de verificación
      
      if (mfaEnabled && requireMFA) {
        // Usuario tiene MFA activado y dispositivo no es confiable - mostrar diálogo de verificación
        setPendingUserId(firebaseUser.uid);
        setPendingEmail(values.email);
        setDeviceFingerprint(fingerprint);
        setShowMFADialog(true);
        setIsProcessing(false);
        return;
      }
      
      // Si no tiene MFA o el dispositivo ya es confiable, continuar al dashboard
      router.push('/');
    } catch (err: any) {
      console.error('Login error:', err);
      let errorMessage = 'Ocurrió un error inesperado. Por favor, inténtalo de nuevo.';
      
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
        // Registrar intento fallido con IP, User-Agent y mfaUsed
        const userAgentString = typeof navigator !== 'undefined' ? navigator.userAgent : 'Unknown';
        const attemptResult = await registerFailedAttempt(values.email, undefined, userAgentString, false);
        
        if (attemptResult.locked) {
          // Cuenta bloqueada
          router.push('/account-locked?email=' + encodeURIComponent(values.email));
          return;
        } else if (attemptResult.remainingAttempts !== undefined) {
          setRemainingAttempts(attemptResult.remainingAttempts);
          errorMessage = `Credenciales incorrectas.`;
        } else {
          errorMessage = 'Correo electrónico o contraseña incorrectos.';
        }
      } else if (err.code === 'auth/user-not-found') {
        errorMessage = 'No se encontró ningún usuario con este correo.';
      } else if (err.code === 'auth/too-many-requests') {
        errorMessage = 'Demasiados intentos fallidos. Por favor, inténtalo más tarde.';
      }
      
      setError(errorMessage);
      setIsProcessing(false);
    }
  }

  // Completar navegación después de verificar MFA
  async function handleMFASuccess(trustDevice: boolean = false) {
    // Marcar dispositivo como confiable si el usuario lo solicitó
    if (trustDevice && pendingUserId && deviceFingerprint) {
      try {
        await fetch('/api/mfa/trust-device', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId: pendingUserId,
            deviceFingerprint,
            trustDevice: true,
          }),
        });
      } catch (err) {
        console.error('Error al marcar dispositivo como confiable:', err);
        // No bloqueamos el login si falla marcar como confiable
      }
    }
    
    // El usuario ya está autenticado en Firebase, solo cerramos el diálogo y navegamos
    setShowMFADialog(false);
    setPendingUserId(null);
    setPendingEmail('');
    setDeviceFingerprint(null);
    router.push('/');
  }

  // Cerrar sesión si el usuario cancela la verificación MFA
  async function handleMFACancel() {
    if (auth) {
      await auth.signOut();
    }
    setShowMFADialog(false);
    setPendingUserId(null);
    setPendingEmail('');
    setDeviceFingerprint(null);
    setError('Verificación MFA cancelada. Debes verificar tu identidad para acceder.');
  }

  return (
    <Form {...form}>
      <form
        onSubmit={form.handleSubmit(onSubmit)}
        className="block w-full space-y-5"
      >
        <div className="space-y-1.5 pb-3">
          <h1 className="text-2xl font-semibold tracking-tight text-center">
            Iniciar Sesión
          </h1>
          
        </div>

        <Alert size="sm" close={false}>
          <AlertIcon>
            <Info className="text-primary" />
          </AlertIcon>
          <AlertTitle className="text-accent-foreground">
            Ingresa tus credenciales corporativas para acceder al sistema.
          </AlertTitle>
        </Alert>

        {error && (
          <Alert variant="destructive">
            <AlertIcon>
              <AlertCircle />
            </AlertIcon>
            <AlertTitle>
              {error}
              {remainingAttempts !== null && remainingAttempts > 0 && (
                <div className="mt-2 font-normal">
                  Te quedan <span className="font-semibold">{remainingAttempts}</span> {remainingAttempts === 1 ? 'intento' : 'intentos'} antes de que tu cuenta sea bloqueada.
                </div>
              )}
            </AlertTitle>
          </Alert>
        )}

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Correo Electrónico</FormLabel>
              <FormControl>
                <Input placeholder="Tu correo electrónico" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Contraseña</FormLabel>
              <div className="relative">
                <Input
                  placeholder="Tu contraseña"
                  type={passwordVisible ? 'text' : 'password'}
                  {...field}
                />
                <Button
                  type="button"
                  variant="ghost"
                  mode="icon"
                  size="sm"
                  onClick={() => setPasswordVisible(!passwordVisible)}
                  className="absolute end-0 top-1/2 -translate-y-1/2 h-7 w-7 me-1.5 bg-transparent!"
                  aria-label={
                    passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'
                  }
                >
                  {passwordVisible ? (
                    <EyeOff className="text-muted-foreground" />
                  ) : (
                    <Eye className="text-muted-foreground" />
                  )}
                </Button>
              </div>
              <FormMessage />
            </FormItem>
          )}
        />

        <div className="flex items-center space-x-2">
          <FormField
            control={form.control}
            name="rememberMe"
            render={({ field }) => (
              <>
                <Checkbox
                  id="remember-me"
                  checked={field.value}
                  onCheckedChange={(checked) => field.onChange(!!checked)}
                />
                <label
                  htmlFor="remember-me"
                  className="text-sm leading-none text-muted-foreground"
                >
                  Recordar sesión
                </label>
              </>
            )}
          />
        </div>

        <div className="flex flex-col gap-2.5">
          <Button type="submit" disabled={isProcessing}>
            {isProcessing ? <LoaderCircleIcon className="size-4 animate-spin" /> : null}
            Iniciar Sesión
          </Button>
        </div>
      </form>

      {/* Diálogo MFA */}
      {pendingUserId && (
        <VerifyMFADialog
          open={showMFADialog}
          onOpenChange={(open: boolean) => {
            if (!open) {
              handleMFACancel();
            }
          }}
          userId={pendingUserId}
          onSuccess={handleMFASuccess}
          onCancel={handleMFACancel}
          userEmail={pendingEmail}
        />
      )}
    </Form>
  );
}
