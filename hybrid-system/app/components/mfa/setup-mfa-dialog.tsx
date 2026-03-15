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

  // Reset state when dialog opens
  useEffect(() => {
    if (open && userId) {
      setStep('setup');
      setQrCode('');
      setSecret('');
      setVerificationCode('');
      setError(null);
      setSecretCopied(false);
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
      <DialogContent className="sm:max-w-xs bg-white dark:bg-gray-900 rounded-xl shadow-lg border-0 px-4 py-4">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-metronic-primary text-lg font-bold">
            <Shield className="size-5 text-metronic-primary" />
            Activar MFA
          </DialogTitle>
          <DialogDescription className="text-metronic-muted text-sm mt-1">
            {step === 'setup'
              ? 'Protege tu cuenta con autenticación de dos factores.'
              : 'Escanea el QR con tu app de autenticación.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {step === 'setup' && (
            <div className="space-y-3">
              <Alert className="bg-metronic-info/10 border-metronic-info text-metronic-info flex items-center gap-2 p-2 text-xs">
                <Smartphone className="size-4" />
                <AlertDescription>
                  Instala <strong>Google Authenticator</strong> o <strong>Microsoft Authenticator</strong> en tu móvil.
                </AlertDescription>
              </Alert>
              <ul className="space-y-1 text-xs text-metronic-muted pl-4 list-disc">
                <li>Instala una app de autenticación</li>
                <li>Presiona <span className="font-bold">Continuar</span> para ver el QR</li>
                <li>Escanea el QR y verifica con el código</li>
              </ul>
            </div>
          )}

          {step === 'verify' && (
            <div className="space-y-3">
              {/* QR Code Display */}
              <div className="flex flex-col items-center justify-center p-2 bg-white dark:bg-gray-900 rounded-lg border border-metronic-primary shadow-sm">
                {qrCode && (
                  <img
                    src={qrCode}
                    alt="QR Code para MFA"
                    className="w-32 h-32 rounded-md border border-metronic-primary mb-2"
                  />
                )}
                <span className="text-xs text-metronic-muted">Escanea este código</span>
              </div>
              {/* Manual Entry Option */}
              <div className="space-y-1">
                <Label className="text-xs font-medium text-metronic-primary">
                  ¿No puedes escanear? Código manual:
                </Label>
                <div className="flex gap-1 items-center">
                  <Input
                    value={secret}
                    readOnly
                    className="font-mono text-xs bg-metronic-light border-metronic-primary px-1 py-1 rounded"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={handleCopySecret}
                    className="border-metronic-primary"
                  >
                    {secretCopied ? (
                      <Check className="size-3 text-green-600" />
                    ) : (
                      <Copy className="size-3" />
                    )}
                  </Button>
                </div>
              </div>
              {/* Verification Code Input */}
              <div className="space-y-1">
                <Label htmlFor="verification-code" className="text-metronic-primary font-medium text-xs">
                  Código de 6 dígitos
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
                  className="text-center text-lg tracking-widest font-mono border-metronic-primary px-2 py-1 rounded-md"
                  autoComplete="off"
                />
              </div>
              {error && (
                <Alert variant="destructive" className="bg-metronic-danger/10 border-metronic-danger text-metronic-danger mt-1 text-xs">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="flex gap-2 justify-end mt-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleClose}
            disabled={isLoading}
            className="border-metronic-primary px-3 py-1 rounded font-medium text-xs"
          >
            Cancelar
          </Button>
          {step === 'setup' ? (
            <Button
              type="button"
              onClick={handleSetupMFA}
              disabled={isLoading}
              variant="primary"
              className="bg-metronic-primary text-white font-bold px-3 py-1 rounded shadow-sm text-xs"
            >
              {isLoading ? 'Configurando...' : 'Continuar'}
            </Button>
          ) : (
            <Button
              type="button"
              onClick={handleVerifyCode}
              disabled={isLoading || verificationCode.length !== 6}
              variant="primary"
              className="bg-metronic-primary text-white font-bold px-3 py-1 rounded shadow-sm text-xs"
            >
              {isLoading ? 'Verificando...' : 'Verificar'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
