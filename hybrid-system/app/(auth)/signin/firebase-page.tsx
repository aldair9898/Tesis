'use client';

import { useState } from 'react';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { useAuthContext } from '@/context/auth-context';
import { checkLoginStatus, registerFailedAttempt, registerSuccessfulLogin, verifyAccessMatrixAccess, checkMFARequired } from '@/app/actions/auth-actions';
import { registerTrustedDevice } from '@/app/actions/trusted-devices-actions';
import { getDeviceFingerprint } from '@/lib/mfa/device-fingerprint';
import { VerifyMFADialog } from '@/components/mfa/verify-mfa-dialog';
import './login.css';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showMFADialog, setShowMFADialog] = useState(false);
  const [pendingUserId, setPendingUserId] = useState<string | null>(null);
  const [pendingPassword, setPendingPassword] = useState<string>('');
  const { auth } = useAuthContext();

  const handleMFASuccess = async () => {
    if (!pendingUserId || !pendingPassword || !auth) return;

    try {
      setIsLoading(true);
      console.log('✅ MFA verificado exitosamente, completando login...');
      
      // Now complete the Firebase login
      await signInWithEmailAndPassword(auth, email, pendingPassword);
      console.log('✅ Login de Firebase completado');
      
      // Register this device as trusted
      const deviceFingerprint = await getDeviceFingerprint();
      console.log('🔑 Device fingerprint obtenido:', deviceFingerprint.substring(0, 10) + '...');
      
      const registerResult = await registerTrustedDevice(pendingUserId, deviceFingerprint);
      console.log('📝 Resultado registro dispositivo:', registerResult);
      
      if (!registerResult.success) {
        console.error('❌ Error registrando dispositivo:', registerResult.error);
      }
      
      // Reset failed attempts - MFA was used, and device is now trusted
      await registerSuccessfulLogin(
        email,
        undefined, // ipAddress - not available in client
        undefined, // userAgent - not available in client
        true,      // mfaUsed: MFA was used for this login
        true       // deviceTrusted: device was just registered as trusted
      );
      
      setShowMFADialog(false);
      setPendingUserId(null);
      setPendingPassword('');
      console.log('✅ Proceso MFA completado exitosamente');
      // ProtectedRoutes will handle redirection
    } catch (error) {
      console.error('❌ Error completing MFA login:', error);
      setError('Error al completar el inicio de sesión');
      setIsLoading(false);
    }
  };

  const handleMFACancel = () => {
    setShowMFADialog(false);
    setPendingUserId(null);
    setPendingPassword('');
    setError('Inicio de sesión cancelado');
    setIsLoading(false);
  };

  const handleLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading) return;

    setIsLoading(true);
    setError(null);

    if (!auth) {
      setError("El servicio de autenticación no está disponible.");
      setIsLoading(false);
      return;
    }

    // Step 1: Pre-flight check on the server to see if user is allowed to attempt a login.
    const statusResult = await checkLoginStatus(email);

    if (!statusResult.allow) {
      setError(statusResult.error || "No se pudo verificar el estado de la cuenta.");
      setIsLoading(false);
      return;
    }

    // Step 1.5: Verify user has access to Access Matrix
    const accessResult = await verifyAccessMatrixAccess(email);
    
    if (!accessResult.hasAccess) {
      setError(accessResult.message || "No tiene acceso a Access Matrix.");
      setIsLoading(false);
      return;
    }

    // Step 2: Check if MFA is required BEFORE signing in
    try {
      const deviceFingerprint = await getDeviceFingerprint();
      const mfaCheck = await checkMFARequired(email, deviceFingerprint);
      
      if (!mfaCheck.valid) {
        setError(mfaCheck.error || "Error verificando MFA");
        setIsLoading(false);
        return;
      }
      
      if (mfaCheck.mfaRequired && mfaCheck.userId) {
        // MFA is required and device is not trusted
        // Show MFA dialog BEFORE signing in
        console.log('🔐 MFA requerido - mostrando diálogo');
        setPendingUserId(mfaCheck.userId);
        setPendingPassword(password);
        setShowMFADialog(true);
        setIsLoading(false);
        return; // Don't sign in yet, wait for MFA verification
      }
      
      // Step 3: MFA not required or device is trusted, proceed with normal login
      console.log('✅ MFA no requerido - login directo');
      console.log('📱 mfaCheck.deviceTrusted:', mfaCheck.deviceTrusted);
      console.log('📱 mfaCheck.mfaRequired:', mfaCheck.mfaRequired);
      await signInWithEmailAndPassword(auth, email, password);
      
      // Step 4 (Success): Inform the server to reset failed attempts.
      // Device is trusted (mfaCheck.deviceTrusted), so MFA was omitted
      console.log('📝 Registrando login exitoso con deviceTrusted:', mfaCheck.deviceTrusted ?? false);
      await registerSuccessfulLogin(
        email,
        undefined, // ipAddress - not available in client
        undefined, // userAgent - not available in client
        false,     // mfaUsed: MFA was not used/required
        mfaCheck.deviceTrusted ?? false  // deviceTrusted: pass from mfaCheck
      );
      // Successful login will trigger onAuthStateChanged and ProtectedRoutes will handle redirection.

    } catch (clientError: any) {
      
      // Step 3 (Failure): Handle specific client-side errors.
      if (clientError.code === 'auth/invalid-credential') {
        // Inform the server about the failed attempt.
        const attemptResult = await registerFailedAttempt(email);
        if (attemptResult.locked) {
          setError("La cuenta ha sido bloqueada por demasiados intentos fallidos.");
        } else if (attemptResult.remainingAttempts !== undefined) {
          setError(`Credenciales incorrectas. Quedan ${attemptResult.remainingAttempts} ${attemptResult.remainingAttempts === 1 ? 'intento' : 'intentos'}.`);
        } else {
          setError("Credenciales incorrectas.");
        }
      } else if (clientError.code === 'auth/too-many-requests') {
          setError("El acceso desde este dispositivo ha sido bloqueado temporalmente por demasiados intentos. Por favor, espere unos minutos e inténtelo de nuevo.");
      } else if (clientError.code === 'auth/user-disabled') {
          setError("Esta cuenta ha sido desactivada. Por favor, contacte al administrador.");
      } else {
           console.error("Login Error:", clientError);
           setError("Ocurrió un error inesperado al intentar ingresar.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="login-container">
      {/* Left Side */}
      <div className="login-left">
        <div className="login-left-content">
          <h2>Hola, Bienvenido de nuevo</h2>
          <p>Más efectivo con flujos de trabajo optimizados.</p>
        </div>
        <div className="login-left-illustration">
          <img src="https://pub-c5e31b5cdafb419fb247a8ac2e78df7a.r2.dev/public/assets/illustrations/illustration-dashboard.webp" alt="Dashboard illustration" style={{ width: '100%', height: 'auto', maxWidth: '760px' }} />
        </div>
      </div>

      {/* Right Side */}
      <div className="login-right">
        <div className="login-card">
          <div className="login-header">
            <h1>Inicia sesión en tu cuenta</h1>
          </div>

          {error && (
            <div className="error-message">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label htmlFor="email" className="form-label">Correo corporativo</label>
              <input
                id="email"
                type="email"
                placeholder=""
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className="form-input"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password" className="form-label">Contraseña</label>
              <div className="password-input-wrapper">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="form-input"
                />
                <button
                  type="button"
                  className="password-toggle-btn"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={isLoading}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                >
                  {showPassword ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                      <circle cx="12" cy="12" r="3"/>
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M12 2C6.48 2 1.73 5.61 1 10.72c-.08.42-.08 1.16 0 1.56C1.73 18.39 6.48 22 12 22s10.27-3.61 11-8.72c.08-.42.08-1.16 0-1.56C22.27 5.61 17.52 2 12 2z"/>
                      <line x1="2" y1="2" x2="22" y2="22"/>
                    </svg>
                  )}
                </button>
              </div>
            </div>

            <button 
              type="submit" 
              className="submit-button"
              disabled={isLoading}
            >
              {isLoading ? 'Iniciando sesión...' : 'Iniciar sesión'}
            </button>
          </form>
        </div>
      </div>

      {/* MFA Verification Dialog */}
      {pendingUserId && (
        <VerifyMFADialog
          open={showMFADialog}
          onOpenChange={(open) => {
            if (!open) {
              handleMFACancel();
            }
          }}
          userId={pendingUserId}
          onSuccess={handleMFASuccess}
          userEmail={email}
        />
      )}
    </div>
  );
}
