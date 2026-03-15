'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Copy, Check, Shield, Smartphone, X } from 'lucide-react';
import { enableMFA, verifyAndEnableMFA } from '@/app/actions/mfa-actions';

interface MFASetupModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  onSuccess?: () => void;
}

export function MFASetupModal({ open, onOpenChange, userId, onSuccess }: MFASetupModalProps) {
  const [step, setStep] = useState<'setup' | 'verify'>('setup');
  const [qrCode, setQrCode] = useState<string>('');
  const [secret, setSecret] = useState<string>('');
  const [verificationCode, setVerificationCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [secretCopied, setSecretCopied] = useState(false);

  const handleContinueSetup = async () => {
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

  const handleCopySecret = () => {
    navigator.clipboard.writeText(secret);
    setSecretCopied(true);
    setTimeout(() => setSecretCopied(false), 2000);
  };

  const handleClose = () => {
    setStep('setup');
    setQrCode('');
    setSecret('');
    setVerificationCode('');
    setError(null);
    setSecretCopied(false);
    onOpenChange(false);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center">
      <div className="bg-white dark:bg-slate-950 rounded-lg shadow-lg w-full max-w-md mx-4 p-6">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">Configurar Autenticación de Dos Factores</h2>
          </div>
          <button
            onClick={handleClose}
            className="text-muted-foreground hover:text-foreground"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <p className="text-sm text-muted-foreground mb-4">
          {step === 'setup'
            ? 'Mejora la seguridad de tu cuenta con autenticación de dos factores'
            : 'Escanea el código QR con tu aplicación de autenticación'}
        </p>

        <div className="space-y-4">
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

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button
                onClick={handleContinueSetup}
                disabled={isLoading}
                className="w-full"
              >
                {isLoading ? 'Cargando...' : 'Continuar'}
              </Button>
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
                    className="w-48 h-48"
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
                    size="sm"
                    onClick={handleCopySecret}
                  >
                    {secretCopied ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>

              {/* Verification Code Input */}
              <div className="space-y-2">
                <Label htmlFor="code" className="text-sm font-medium">
                  Código de 6 dígitos de tu app:
                </Label>
                <Input
                  id="code"
                  placeholder="000000"
                  value={verificationCode}
                  onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  maxLength={6}
                  className="text-center text-2xl tracking-widest font-mono"
                />
              </div>

              {error && (
                <Alert variant="destructive">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <div className="flex gap-2">
                <Button
                  variant="outline"
                  onClick={handleClose}
                  className="flex-1"
                  disabled={isLoading}
                >
                  Cancelar
                </Button>
                <Button
                  onClick={handleVerifyCode}
                  disabled={isLoading || verificationCode.length !== 6}
                  className="flex-1"
                >
                  {isLoading ? 'Verificando...' : 'Verificar y Activar'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
