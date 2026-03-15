/**
 * MFA Verification Dialog Component
 * Prompts user for TOTP code during login
 */

'use client';

import { useState, useRef, KeyboardEvent } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Smartphone } from 'lucide-react';
import { verifyMFACode } from '@/app/actions/mfa-actions';

interface VerifyMFADialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  onSuccess: (trustDevice: boolean) => void;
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
  const [verificationCode, setVerificationCode] = useState(['', '', '', '', '', '']);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [trustDevice, setTrustDevice] = useState(false);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Handle input change for individual digit
  const handleInputChange = (index: number, value: string) => {
    // Only allow numbers
    if (value && !/^\d$/.test(value)) return;

    const newCode = [...verificationCode];
    newCode[index] = value;
    setVerificationCode(newCode);

    // Auto-focus next input
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle backspace
  const handleKeyDown = (index: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !verificationCode[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  // Verify the MFA code
  const handleVerifyCode = async () => {
    const code = verificationCode.join('');
    
    if (code.length !== 6) {
      setError('El código debe tener 6 dígitos');
      return;
    }

    setIsLoading(true);
    setError(null);

    const result = await verifyMFACode(userId, code);

    if (result.success) {
      // Success - complete login with trust device flag
      await onSuccess(trustDevice);
      // Reset local state after success
      setVerificationCode(['', '', '', '', '', '']);
      setError(null);
      setAttempts(0);
      setTrustDevice(false);
      setIsLoading(false);
    } else {
      // Failed - increment attempts and show error
      const newAttempts = attempts + 1;
      setAttempts(newAttempts);
      setError(result.error || 'Código incorrecto');
      setVerificationCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();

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

  // Reset and close dialog
  const handleClose = () => {
    setVerificationCode(['', '', '', '', '', '']);
    setError(null);
    setAttempts(0);
    setTrustDevice(false);
    onOpenChange(false);
    onCancel?.();
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-20 h-20 bg-primary/10 rounded-lg flex items-center justify-center">
              <Smartphone className="w-10 h-10 text-primary" />
            </div>
          </div>
          <DialogTitle className="text-center text-xl">
            Verificación de Dos Factores
          </DialogTitle>
          <DialogDescription className="text-center">
            {userEmail ? (
              <>Ingresa el código de 6 dígitos para <br /><strong>{userEmail}</strong></>
            ) : (
              <>Ingresa el código de 6 dígitos de tu <br />aplicación de autenticación</>
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <Alert className="bg-muted/50 border-0">
            <AlertDescription className="text-sm text-center">
              Abre tu app <strong>Google Authenticator</strong> o <strong>Microsoft Authenticator</strong> e ingresa el código para <strong>Access Matrix</strong>
            </AlertDescription>
          </Alert>

          <div className="flex justify-center gap-2">
            {verificationCode.map((digit, index) => (
              <Input
                key={index}
                ref={(el) => { inputRefs.current[index] = el; }}
                type="text"
                inputMode="numeric"
                maxLength={1}
                value={digit}
                onChange={(e) => handleInputChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                className="w-12 h-12 text-center text-2xl font-semibold"
                autoFocus={index === 0}
                disabled={isLoading || attempts >= 5}
              />
            ))}
          </div>

          {attempts > 0 && attempts < 5 && (
            <p className="text-sm text-muted-foreground text-center">
              Intentos fallidos: {attempts}/5
            </p>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertDescription className="text-center">{error}</AlertDescription>
            </Alert>
          )}

          <div className="text-sm text-muted-foreground text-center space-y-1">
            <p>El código cambia cada 30 segundos</p>
            <p>Asegúrate de ingresar el código actual</p>
          </div>

          <div className="flex items-center justify-center space-x-2 pt-2">
            <Checkbox 
              id="trust-device" 
              checked={trustDevice}
              onCheckedChange={(checked) => setTrustDevice(checked === true)}
              disabled={isLoading || attempts >= 5}
            />
            <Label 
              htmlFor="trust-device" 
              className="text-sm font-normal cursor-pointer"
            >
              Confiar en este dispositivo (no pedir MFA por 30 días)
            </Label>
          </div>
        </div>

        <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-center">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
            className="w-full sm:w-auto"
          >
            Cancelar
          </Button>
          <Button
            type="button"
            onClick={handleVerifyCode}
            disabled={isLoading || verificationCode.join('').length !== 6 || attempts >= 5}
            className="w-full sm:w-auto"
          >
            {isLoading ? 'Verificando...' : 'Verificar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
