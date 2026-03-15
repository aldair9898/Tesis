/**
 * MFA Configuration Page
 * Allows users to set up and manage their two-factor authentication
 */

'use client';

import { useState, useEffect, Fragment } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Shield, Smartphone, CheckCircle2, XCircle, AlertTriangle } from 'lucide-react';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar';
import { PageNavbar } from '@/app/(protected)/account/page-navbar';
import { useSettings } from '@/providers/settings-provider';
import { SetupMFADialog } from '@/app/components/mfa/setup-mfa-dialog';
import { checkMFAStatus, adminDisableMFA } from '@/app/actions/mfa-actions';
import { useAuthContext } from '@/src/context/auth-context';
import { TrustedDevicesList } from '@/components/management/mfa/trusted-devices-list';

export default function MFAConfigPage() {
  const { settings } = useSettings();
  const { user } = useAuthContext();
  const [userId, setUserId] = useState<string | null>(null);
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [mfaSetupComplete, setMfaSetupComplete] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [showSetupDialog, setShowSetupDialog] = useState(false);
  const [showDisableInput, setShowDisableInput] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load MFA status from Firebase
  useEffect(() => {
    const loadMFAStatus = async () => {
      if (!user?.uid) {
        setIsLoading(false);
        return;
      }
      
      setUserId(user.uid);
      
      const status = await checkMFAStatus(user.uid);
      setMfaEnabled(status.enabled);
      setMfaSetupComplete(status.setupComplete);
      setIsLoading(false);
    };
    
    loadMFAStatus();
  }, [user]);

  const handleSetupSuccess = () => {
    setMfaEnabled(true);
    setMfaSetupComplete(true);
    setShowSetupDialog(false);
  };

  const handleDisableMFA = async () => {
    if (!userId) return;
    setIsLoading(true);
    setError(null);

    // Use admin disable since user is disabling their own MFA
    const result = await adminDisableMFA(userId, userId);
    
    if (result.success) {
      setMfaEnabled(false);
      setMfaSetupComplete(false);
      setShowDisableInput(false);
    } else {
      setError(result.error || 'Error al deshabilitar MFA');
    }

    setIsLoading(false);
  };

  return (
    <Fragment>
      <PageNavbar />
      {settings?.layout === 'demo1' && (
        <Container>
          <Toolbar>
            <ToolbarHeading>
              <ToolbarTitle>Configuración MFA</ToolbarTitle>
            </ToolbarHeading>
          </Toolbar>
        </Container>
      )}
      
      <Container>
        {/* MFA Status Card */}
        <Card className="mx-4 lg:mx-6">
          <CardHeader className="py-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Shield className="size-6 text-primary" />
                <div>
                  <CardTitle>Autenticación de Dos Factores (MFA)</CardTitle>
                  <CardDescription className="mt-1">
                    Agrega una capa adicional de seguridad a tu cuenta
                  </CardDescription>
                </div>
              </div>
              {mfaEnabled ? (
                <Badge variant="success" className="bg-green-600">
                  <CheckCircle2 className="size-4 me-1" />
                  Activado
                </Badge>
              ) : (
                <Badge variant="secondary">
                  <XCircle className="size-4 me-1" />
                  Desactivado
                </Badge>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {!mfaEnabled ? (
              <>
                <Alert>
                  <AlertTriangle className="size-4" />
                  <AlertDescription>
                    Tu cuenta no está protegida con autenticación de dos factores. 
                    Te recomendamos activarla para mayor seguridad.
                  </AlertDescription>
                </Alert>

                <div className="space-y-3">
                  <h4 className="text-sm font-medium">¿Cómo funciona?</h4>
                  <ul className="text-sm text-muted-foreground space-y-2">
                    <li className="flex items-start gap-2">
                      <Smartphone className="size-4 mt-0.5 flex-shrink-0" />
                      <span>
                        Escanea un código QR con tu aplicación de autenticación 
                        (Google Authenticator o Microsoft Authenticator)
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Shield className="size-4 mt-0.5 flex-shrink-0" />
                      <span>
                        Solo necesitarás ingresar el código cuando inicies sesión desde un dispositivo nuevo
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="size-4 mt-0.5 flex-shrink-0" />
                      <span>
                        Tus dispositivos conocidos no requerirán el código cada vez
                      </span>
                    </li>
                  </ul>
                </div>

                <Button 
                  onClick={() => setShowSetupDialog(true)}
                  className="w-full sm:w-auto"
                  variant="primary"
                >
                  <Shield className="size-4 me-2" />
                  Configurar MFA
                </Button>
              </>
            ) : (
              <>
                <Alert className="bg-green-50 border-green-200 dark:bg-green-950 dark:border-green-800">
                  <CheckCircle2 className="size-4 text-green-600 dark:text-green-400" />
                  <AlertDescription className="text-green-800 dark:text-green-200">
                    Tu cuenta está protegida con autenticación de dos factores.
                    Solo necesitarás ingresar el código al iniciar sesión desde dispositivos nuevos.
                  </AlertDescription>
                </Alert>

                <div className="space-y-3">
                  <h4 className="text-sm font-medium">Estado de MFA</h4>
                  <div className="text-sm text-muted-foreground space-y-1">
                    <p>✓ MFA configurado correctamente</p>
                    <p>✓ Dispositivos confiables: Puedes gestionar tus dispositivos en la sección de seguridad</p>
                  </div>
                </div>

                {!showDisableInput ? (
                  <Button 
                    variant="destructive"
                    onClick={() => setShowDisableInput(true)}
                    className="w-full sm:w-auto"
                  >
                    Deshabilitar MFA
                  </Button>
                ) : (
                  <div className="space-y-3 p-4 border rounded-lg bg-destructive/10">
                    <Alert variant="destructive">
                      <AlertTriangle className="size-4" />
                      <AlertDescription>
                        ¿Estás seguro que deseas deshabilitar la autenticación de dos factores? 
                        Tu cuenta será menos segura y todos tus dispositivos confiables serán eliminados.
                      </AlertDescription>
                    </Alert>
                    <div className="flex gap-2">
                      <Button
                        onClick={handleDisableMFA}
                        disabled={isLoading}
                        variant="destructive"
                        className="flex-1"
                      >
                        {isLoading ? 'Deshabilitando...' : 'Sí, Deshabilitar MFA'}
                      </Button>
                      <Button
                        onClick={() => {
                          setShowDisableInput(false);
                          setError(null);
                        }}
                        variant="outline"
                        className="flex-1"
                      >
                        Cancelar
                      </Button>
                    </div>
                    {error && (
                      <Alert variant="destructive">
                        <AlertDescription>{error}</AlertDescription>
                      </Alert>
                    )}
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* Trusted Devices Card - Show only when MFA is enabled */}
        {mfaEnabled && userId && (
          <div className="mx-4 lg:mx-6 mt-6">
            <TrustedDevicesList userId={userId} />
          </div>
        )}

        {/* Setup MFA Dialog */}
        {userId && (
          <SetupMFADialog
            open={showSetupDialog}
            onOpenChange={setShowSetupDialog}
            userId={userId}
            onSuccess={handleSetupSuccess}
          />
        )}
      </Container>
    </Fragment>
  );
}
