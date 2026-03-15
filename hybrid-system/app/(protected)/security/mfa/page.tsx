/**
 * MFA Management Page
 * Admin view: See all users with MFA status and statistics
 */

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { 
  Shield, 
  ShieldCheck, 
  ShieldOff, 
  Search, 
  RefreshCw, 
  AlertCircle,
  TrendingUp,
  Trash2,
  AlertTriangle,
} from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';

interface UserMFAStatus {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  mfaEnabled: boolean;
  mfaEnabledAt: string | null;
  trustedDevicesCount: number;
  lastSignIn: string | null;
  systemsWithMFA?: number;
  totalSystems?: number;
}

export default function MFAManagementPage() {
  const [users, setUsers] = useState<UserMFAStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [userToDisable, setUserToDisable] = useState<UserMFAStatus | null>(null);
  const [isDisabling, setIsDisabling] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/admin/mfa-management');
      const data = await response.json();
      
      if (data.success) {
        setUsers(data.users);
      }
    } catch (error) {
      console.error('Error loading users:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDisableMFA = async () => {
    if (!userToDisable) return;
    
    setIsDisabling(true);
    try {
      const response = await fetch('/api/admin/disable-mfa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userToDisable.userId }),
      });

      const data = await response.json();
      
      if (data.success) {
        // Reload users
        await loadUsers();
      } else {
        alert(data.error || 'Error al deshabilitar MFA');
      }
    } catch (error) {
      console.error('Error disabling MFA:', error);
      alert('Error al deshabilitar MFA');
    } finally {
      setIsDisabling(false);
      setUserToDisable(null);
    }
  };

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const mfaEnabledCount = users.filter(u => u.mfaEnabled).length;
  const mfaPercentage = users.length > 0 ? Math.round((mfaEnabledCount / users.length) * 100) : 0;
  const usersWithoutMFA = users.filter(u => !u.mfaEnabled);

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  return (
    <Container>
      <Toolbar>
        <ToolbarHeading>
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/">Inicio</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="/security">Seguridad</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Configuración MFA</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <ToolbarTitle>Configuración MFA</ToolbarTitle>
        </ToolbarHeading>
        <ToolbarActions>
          <Button onClick={loadUsers} variant="outline" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Actualizar
          </Button>
        </ToolbarActions>
      </Toolbar>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mb-5">
        <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-2">Total Usuarios</p>
                <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{users.length}</p>
              </div>
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20">
                <Shield className="w-8 h-8 text-blue-600 dark:text-blue-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">MFA Activado</p>
                <p className="text-3xl font-bold text-green-900 dark:text-green-100 mb-1">{mfaEnabledCount}</p>
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-20 bg-green-200 dark:bg-green-900 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-green-600 dark:bg-green-400 rounded-full transition-all"
                      style={{ width: `${mfaPercentage}%` }}
                    />
                  </div>
                  <span className="text-xs font-semibold text-green-700 dark:text-green-400">{mfaPercentage}%</span>
                </div>
              </div>
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                <ShieldCheck className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-2">Sin MFA</p>
                <p className="text-3xl font-bold text-amber-900 dark:text-amber-100">{usersWithoutMFA.length}</p>
                {usersWithoutMFA.length > 0 && (
                  <div className="flex items-center gap-1 mt-1">
                    <AlertCircle className="w-3 h-3 text-amber-600 dark:text-amber-400" />
                    <span className="text-xs text-amber-700 dark:text-amber-400">Requiere atención</span>
                  </div>
                )}
              </div>
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20">
                <ShieldOff className="w-8 h-8 text-amber-600 dark:text-amber-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users List */}
      <Card className="shadow-lg border-0">
        <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-900 dark:to-gray-800/50">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Buscar por nombre o email..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-4">
              {[1, 2, 3, 4, 5].map(i => (
                <div key={i} className="flex items-center gap-4">
                  <Skeleton className="h-12 w-12 rounded-full" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-1/3" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                  <Skeleton className="h-6 w-24" />
                </div>
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-12 text-center">
              <div className="flex justify-center mb-4">
                <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-full">
                  <AlertCircle className="w-8 h-8 text-gray-400" />
                </div>
              </div>
              <p className="text-lg font-medium text-gray-600 dark:text-gray-400">
                {searchTerm ? 'No se encontraron usuarios' : 'No hay usuarios registrados'}
              </p>
              <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                {searchTerm ? 'Intenta con otros términos de búsqueda' : 'Los usuarios aparecerán aquí una vez registrados'}
              </p>
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {filteredUsers.map((user) => (
                <div key={user.userId} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm shadow-lg">
                          {getInitials(user.firstName, user.lastName)}
                        </div>
                        {user.mfaEnabled && (
                          <div className="absolute -bottom-0.5 -right-0.5 w-4 h-4 bg-green-500 rounded-full border-2 border-white dark:border-gray-900 flex items-center justify-center">
                            <ShieldCheck className="w-2.5 h-2.5 text-white" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-semibold text-gray-900 dark:text-gray-100">
                          {user.firstName} {user.lastName}
                        </p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                        {user.lastSignIn && (
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
                            Último acceso: {formatDistanceToNow(new Date(user.lastSignIn), { addSuffix: true, locale: es })}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <p className="text-base font-bold text-gray-900 dark:text-gray-100">
                          <span className="text-green-600 dark:text-green-400">{user.systemsWithMFA || 0}</span>
                          <span className="text-gray-400 dark:text-gray-600">/</span>
                          <span className="text-blue-600 dark:text-blue-400">{user.totalSystems || 1}</span>
                        </p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Sistemas</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {user.mfaEnabled ? (
                          <>
                            <Badge className="bg-green-500 hover:bg-green-600 text-white border-0 shadow-sm px-3 py-1">
                              <ShieldCheck className="w-3 h-3 mr-1" />
                              MFA Activo
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                setUserToDisable(user);
                              }}
                              className="text-red-600 hover:text-white hover:bg-red-600 transition-all"
                            >
                              <Trash2 className="w-4 h-4 mr-1" />
                              Deshabilitar
                            </Button>
                          </>
                        ) : (
                          <Badge variant="outline" className="border-amber-300 text-amber-700 dark:border-amber-700 dark:text-amber-400 px-3 py-1">
                            <ShieldOff className="w-3 h-3 mr-1" />
                            Sin MFA
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  {user.mfaEnabledAt && (
                    <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800">
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        <TrendingUp className="w-3 h-3 inline mr-1" />
                        MFA activado {formatDistanceToNow(new Date(user.mfaEnabledAt), { addSuffix: true, locale: es })}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Disable MFA Dialog */}
      <Dialog open={!!userToDisable} onOpenChange={(open) => !open && setUserToDisable(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              ¿Deshabilitar MFA?
            </DialogTitle>
            <DialogDescription>
              Esta acción deshabilitará la autenticación de dos factores y eliminará todos los dispositivos de confianza del usuario.
            </DialogDescription>
          </DialogHeader>

          {userToDisable && (
            <Alert className="border-red-200 bg-red-50 dark:bg-red-950/20">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <AlertDescription>
                <div className="space-y-2 text-sm">
                  <div>
                    <strong className="text-gray-900 dark:text-gray-100">Usuario:</strong>
                    <p className="text-gray-700 dark:text-gray-300">
                      {userToDisable.firstName} {userToDisable.lastName}
                    </p>
                  </div>
                  <div>
                    <strong className="text-gray-900 dark:text-gray-100">Email:</strong>
                    <p className="text-gray-700 dark:text-gray-300">{userToDisable.email}</p>
                  </div>
                  <div className="pt-2 border-t border-red-200 dark:border-red-800">
                    <strong className="text-red-700 dark:text-red-400">Se eliminará:</strong>
                    <ul className="list-disc list-inside mt-1 space-y-1 text-gray-700 dark:text-gray-300">
                      <li>Configuración de MFA (código QR y secreto)</li>
                      <li>Todos los dispositivos de confianza ({userToDisable.trustedDevicesCount})</li>
                      <li>Historial de verificaciones</li>
                    </ul>
                  </div>
                  <div className="pt-2 border-t border-red-200 dark:border-red-800">
                    <p className="text-red-700 dark:text-red-400 font-medium">
                      ⚠️ El usuario deberá configurar MFA nuevamente desde cero si desea reactivarlo.
                    </p>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setUserToDisable(null)}
              disabled={isDisabling}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDisableMFA}
              disabled={isDisabling}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDisabling ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Deshabilitando...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Sí, Deshabilitar MFA
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Container>
  );
}
