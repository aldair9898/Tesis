/**
 * MFA Setup Dialog Component
 * Displays QR code and secret for user to configure their authenticator app
 */

'use client';

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Copy, Check, Shield, Smartphone } from 'lucide-react';
import { enableMFA, verifyAndEnableMFA } from '@/app/actions/mfa-actions';

interface SetupMFADialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  onSuccess?: () => void;
}

export function SetupMFADialog({ open, onOpenChange, userId, onSuccess }: SetupMFADialogProps) {
  const [step, setStep] = useState<'setup' | 'verify'>('setup');
  const [qrCode, setQrCode] = useState<string>('');
  const [secret, setSecret] = useState<string>('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secretCopied, setSecretCopied] = useState(false);

  // Initialize MFA setup when dialog opens
  useEffect(() => {
    if (open && userId) {
      // Reset state when opening
      setStep('setup');
      setQrCode('');
      setSecret('');
      setVerificationCode('');
      setError(null);
      setSecretCopied(false);
      
      // Trigger setup
      handleSetupMFA();
    }
  }, [open, userId]);

  const handleSetupMFA = async () => {
    setIsLoading(true);
    setError(null);

    const result = await enableMFA(userId);

    if (result.success && result.qrCodeDataURL && result.secret) {
      setQrCode(result.qrCodeDataURL);
      setSecret(result.secret);
      setStep('verify');
    } else {
      setError(result.error || 'Error al configurar MFA');
    }

    setIsLoading(false);
  };

  // Verify the code and enable MFA
  const handleVerifyCode = async () => {
    if (verificationCode.length !== 6) {
      setError('El código debe tener 6 dígitos');
      return;
    }

    setIsLoading(true);
    setError(null);

    const result = await verifyAndEnableMFA(userId, verificationCode);

    if (result.success) {
      onSuccess?.();
      handleClose();
    } else {
      setError(result.error || 'Código incorrecto');
    }

    setIsLoading(false);
  };

  // Copy secret to clipboard
  const handleCopySecret = () => {
    navigator.clipboard.writeText(secret);
    setSecretCopied(true);
    setTimeout(() => setSecretCopied(false), 2000);
  };

  // Reset and close dialog
  const handleClose = () => {
    setStep('setup');
    setQrCode('');
    setSecret('');
    setVerificationCode('');
    setError(null);
    setSecretCopied(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            Configurar Autenticación de Dos Factores (MFA)
          </DialogTitle>
          <DialogDescription>
            {step === 'setup' 
              ? 'Mejora la seguridad de tu cuenta con autenticación de dos factores'
              : 'Escanea el código QR con tu aplicación de autenticación'
            }
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          {step === 'setup' && (
            <div className="space-y-4">
              <Alert>
                <Smartphone className="h-4 w-4" />
                <AlertDescription>
                  Necesitarás una aplicación de autenticación como <strong>Google Authenticator</strong> o <strong>Microsoft Authenticator</strong>
                </AlertDescription>
              </Alert>

              <div className="space-y-2">
                <h4 className="text-sm font-medium">Pasos a seguir:</h4>
                <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                  <li>Instala una aplicación de autenticación en tu teléfono</li>
                  <li>Escanea el código QR que se mostrará</li>
                  <li>Ingresa el código de 6 dígitos para verificar</li>
                </ol>
              </div>
            </div>
          )}

          {step === 'verify' && (
            <div className="space-y-4">
              {/* QR Code Display */}
              <div className="flex justify-center p-4 bg-white rounded-lg border">
                {qrCode && (
                  <img 
                    src={qrCode} 
                    alt="QR Code para MFA" 
                    className="w-64 h-64"
                  />
                )}
              </div>

              {/* Manual Entry Option */}
              <div className="space-y-2">
                <Label className="text-sm font-medium">
                  ¿No puedes escanear el código? Ingresa manualmente:
                </Label>
                <div className="flex gap-2">
                  <Input
                    value={secret}
                    readOnly
                    className="font-mono text-sm"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleCopySecret}
                  >
                    {secretCopied ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* Verification Code Input */}
              <div className="space-y-2">
                <Label htmlFor="verification-code">
                  Ingresa el código de 6 dígitos
                </Label>
                <Input
                  id="verification-code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={6}
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="000000"
                  className="text-center text-2xl tracking-widest font-mono"
                  autoComplete="off"
                />
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
            </div>
          )}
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
          {step === 'setup' ? (
            <Button
              type="button"
              onClick={handleSetupMFA}
              disabled={isLoading}
            >
              {isLoading ? 'Configurando...' : 'Continuar'}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleVerifyCode}
              disabled={isLoading || verificationCode.length !== 6}
            >
              {isLoading ? 'Verificando...' : 'Verificar y Activar'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
