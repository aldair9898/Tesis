/**
 * MFA Verification Dialog Component
 * Prompts user for TOTP code during login
 */

'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Shield, Smartphone } from 'lucide-react';
import { verifyMFACode } from '@/app/actions/mfa-actions';

interface VerifyMFADialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  onSuccess: () => void;
  onCancel?: () => void;
  userEmail?: string;
}

export function VerifyMFADialog({ 
  open, 
  onOpenChange, 
  userId, 
  onSuccess,
  onCancel,
  userEmail 
}: VerifyMFADialogProps) {
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);

  // Verify the MFA code
  const handleVerifyCode = async () => {
    if (verificationCode.length !== 6) {
      setError('El código debe tener 6 dígitos');
      return;
    }

    setIsLoading(true);
    setError(null);

    const result = await verifyMFACode(userId, verificationCode);

    if (result.success) {
      // Success - complete login
      // Don't call handleClose() here, let onSuccess handle the cleanup
      await onSuccess();
      // Reset local state after success
      setVerificationCode('');
      setError(null);
      setAttempts(0);
      setIsLoading(false);
    } else {
      // Failed - increment attempts and show error
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      setError(result.error || 'Código incorrecto');
      setVerificationCode('');

      // Lock out after 5 failed attempts
      if (newAttempts >= 5) {
        setError('Demasiados intentos fallidos. Por favor, contacte al administrador.');
        setTimeout(() => {
          handleClose();
        }, 3000);
      }
      
      setIsLoading(false);
    }
  };

  // Handle Enter key press
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && verificationCode.length === 6 && !isLoading) {
      handleVerifyCode();
    }
  };

  // Reset and close dialog
  const handleClose = () => {
    setVerificationCode('');
    setError(null);
    setAttempts(0);
    onOpenChange(false);
    onCancel?.();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Verificación de Dos Factores
          </DialogTitle>
          <DialogDescription>
            {userEmail ? (
              <>Ingresa el código de 6 dígitos para <strong>{userEmail}</strong></>
            ) : (
              <>Ingresa el código de 6 dígitos de tu aplicación de autenticación</>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <Alert>
            <Smartphone className="h-4 w-4" />
            <AlertDescription>
              Abre tu app <strong>Google Authenticator</strong> o <strong>Microsoft Authenticator</strong> e ingresa el código para <strong>Access Matrix</strong>
            </AlertDescription>
          </Alert>

          <div className="space-y-2">
            <Label htmlFor="mfa-code">
              Código de autenticación
            </Label>
            <Input
              id="mfa-code"
              type="text"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              value={verificationCode}
              onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
              onKeyPress={handleKeyPress}
              placeholder="000000"
              className="text-center text-2xl tracking-widest font-mono"
              autoComplete="off"
              autoFocus
              disabled={isLoading || attempts >= 5}
            />
            {attempts > 0 && attempts < 5 && (
              <p className="text-sm text-muted-foreground text-center">
                Intentos fallidos: {attempts}/5
              </p>
            )}
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="text-sm text-muted-foreground space-y-1">
            <p>• El código cambia cada 30 segundos</p>
            <p>• Asegúrate de ingresar el código actual</p>
          </div>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleVerifyCode}
            disabled={isLoading || verificationCode.length !== 6 || attempts >= 5}
          >
            {isLoading ? 'Verificando...' : 'Verificar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
