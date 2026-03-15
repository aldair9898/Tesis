/**
 * Admin MFA Management Page
 * Shows all users with MFA status and their trusted devices
 */

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  Shield, 
  ShieldCheck, 
  ShieldOff, 
  Smartphone, 
  Monitor, 
  Tablet, 
  Laptop,
  Trash2,
  RefreshCw,
  Search,
  ChevronDown,
  ChevronRight,
  AlertCircle,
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
}

interface TrustedDevice {
  id: string;
  deviceFingerprint: string;
  deviceName: string;
  browser: string;
  os: string;
  deviceType: string;
  addedAt: string;
  lastUsed: string;
  ipAddress?: string;
  location?: string;
}

export default function AdminMFAManagementPage() {
  const [users, setUsers] = useState<UserMFAStatus[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [userDevices, setUserDevices] = useState<Record<string, TrustedDevice[]>>({});
  const [loadingDevices, setLoadingDevices] = useState<Record<string, boolean>>({});
  const [deviceToDelete, setDeviceToDelete] = useState<{ userId: string; device: TrustedDevice } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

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

  const loadUserDevices = async (userId: string) => {
    setLoadingDevices(prev => ({ ...prev, [userId]: true }));
    try {
      const response = await fetch(`/api/admin/user-devices?userId=${userId}`);
      const data = await response.json();
      
      if (data.success) {
        setUserDevices(prev => ({ ...prev, [userId]: data.devices }));
      }
    } catch (error) {
      console.error('Error loading devices:', error);
    } finally {
      setLoadingDevices(prev => ({ ...prev, [userId]: false }));
    }
  };

  const handleToggleUser = async (userId: string) => {
    if (expandedUserId === userId) {
      setExpandedUserId(null);
    } else {
      setExpandedUserId(userId);
      if (!userDevices[userId]) {
        await loadUserDevices(userId);
      }
    }
  };

  const handleDeleteDevice = async () => {
    if (!deviceToDelete) return;
    
    setIsDeleting(true);
    try {
      const response = await fetch('/api/admin/user-devices', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: deviceToDelete.userId,
          deviceId: deviceToDelete.device.id,
        }),
      });

      const data = await response.json();
      
      if (data.success) {
        // Reload devices for this user
        await loadUserDevices(deviceToDelete.userId);
        // Update device count
        setUsers(prev => prev.map(u => 
          u.userId === deviceToDelete.userId 
            ? { ...u, trustedDevicesCount: Math.max(0, u.trustedDevicesCount - 1) }
            : u
        ));
      }
    } catch (error) {
      console.error('Error deleting device:', error);
    } finally {
      setIsDeleting(false);
      setDeviceToDelete(null);
    }
  };

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType.toLowerCase()) {
      case 'mobile':
        return <Smartphone className="w-5 h-5" />;
      case 'tablet':
        return <Tablet className="w-5 h-5" />;
      case 'desktop':
        return <Monitor className="w-5 h-5" />;
      default:
        return <Laptop className="w-5 h-5" />;
    }
  };

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const mfaEnabledCount = users.filter(u => u.mfaEnabled).length;
  const totalDevicesCount = users.reduce((sum, u) => sum + (u.trustedDevicesCount || 0), 0);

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
                <BreadcrumbPage>Gestión de MFA y Dispositivos</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <ToolbarTitle>Gestión de MFA y Dispositivos de Confianza</ToolbarTitle>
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
                      style={{ width: `${users.length > 0 ? Math.round((mfaEnabledCount / users.length) * 100) : 0}%` }}
                    ></div>
                  </div>
                  <span className="text-xs font-semibold text-green-700 dark:text-green-400">
                    {users.length > 0 ? Math.round((mfaEnabledCount / users.length) * 100) : 0}%
                  </span>
                </div>
              </div>
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                <ShieldCheck className="w-8 h-8 text-green-600 dark:text-green-400" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30">
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-purple-700 dark:text-purple-400 mb-2">Dispositivos de Confianza</p>
                <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{totalDevicesCount}</p>
                <p className="text-xs font-medium text-purple-600 dark:text-purple-400 mt-1">
                  En todos los usuarios
                </p>
              </div>
              <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-purple-500/10 dark:bg-purple-500/20">
                <Smartphone className="w-8 h-8 text-purple-600 dark:text-purple-400" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Users Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Usuarios y Estado de Seguridad</CardTitle>
              <CardDescription>
                Gestiona el estado de MFA y dispositivos de confianza de todos los usuarios
              </CardDescription>
            </div>
            <div className="w-64">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar usuario..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="text-center py-12">
              <AlertCircle className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No se encontraron usuarios</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredUsers.map((user) => (
                <div key={user.userId} className="border border-gray-200 dark:border-gray-700 rounded-xl overflow-hidden transition-all hover:shadow-md">
                  {/* User Header Row */}
                  <div
                    className="flex items-center justify-between p-5 cursor-pointer bg-white dark:bg-gray-900 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors"
                    onClick={() => handleToggleUser(user.userId)}
                  >
                    <div className="flex items-center gap-4 flex-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:bg-gray-100 dark:hover:bg-gray-700"
                      >
                        {expandedUserId === user.userId ? (
                          <ChevronDown className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                        ) : (
                          <ChevronRight className="w-4 h-4 text-gray-600 dark:text-gray-400" />
                        )}
                      </Button>

                      {/* User Avatar */}
                      <div className="flex items-center justify-center w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 text-white font-semibold text-lg">
                        {user.firstName?.charAt(0) || 'U'}{user.lastName?.charAt(0) || ''}
                      </div>

                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className="font-semibold text-gray-900 dark:text-white">
                            {user.firstName} {user.lastName}
                          </p>
                          {user.mfaEnabled ? (
                            <Badge className="bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 border-0 text-xs px-2 py-0.5">
                              <ShieldCheck className="w-3 h-3 mr-1" />
                              MFA Activo
                            </Badge>
                          ) : (
                            <Badge className="bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-400 border-0 text-xs px-2 py-0.5">
                              <ShieldOff className="w-3 h-3 mr-1" />
                              Sin MFA
                            </Badge>
                          )}
                        </div>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                      </div>

                      <div className="text-right">
                        <div className="flex items-center gap-2 justify-end mb-1">
                          <Smartphone className="w-4 h-4 text-blue-500" />
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">
                            {user.trustedDevicesCount}
                          </p>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          dispositivo{user.trustedDevicesCount !== 1 ? 's' : ''}
                        </p>
                        {user.lastSignIn && (
                          <p className="text-xs text-gray-400 dark:text-gray-500 mt-1">
                            {formatDistanceToNow(new Date(user.lastSignIn), { addSuffix: true, locale: es })}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Devices Section (Expanded) */}
                  {expandedUserId === user.userId && (
                    <div className="border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50 p-6">
                      {loadingDevices[user.userId] ? (
                        <div className="space-y-3">
                          {[...Array(3)].map((_, i) => (
                            <Skeleton key={i} className="h-20 w-full rounded-lg" />
                          ))}
                        </div>
                      ) : userDevices[user.userId]?.length > 0 ? (
                        <div className="space-y-4">
                          <div className="flex items-center justify-between mb-4">
                            <h4 className="text-sm font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                              <Smartphone className="w-4 h-4 text-blue-500" />
                              Dispositivos de Confianza ({userDevices[user.userId].length})
                            </h4>
                          </div>
                          <div className="bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700 overflow-hidden">
                            <Table>
                              <TableHeader>
                                <TableRow className="bg-gray-50 dark:bg-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/50">
                                  <TableHead className="font-semibold text-gray-700 dark:text-gray-300">Dispositivo</TableHead>
                                  <TableHead className="font-semibold text-gray-700 dark:text-gray-300">IP / Ubicación</TableHead>
                                  <TableHead className="font-semibold text-gray-700 dark:text-gray-300">Último Uso</TableHead>
                                  <TableHead className="font-semibold text-gray-700 dark:text-gray-300">Agregado</TableHead>
                                  <TableHead className="text-right font-semibold text-gray-700 dark:text-gray-300">Acciones</TableHead>
                                </TableRow>
                              </TableHeader>
                            <TableBody>
                              {userDevices[user.userId].map((device) => (
                                <TableRow key={device.id}>
                                  <TableCell>
                                    <div className="flex items-center gap-3">
                                      <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800">
                                        <div className="text-gray-600 dark:text-gray-400">
                                          {getDeviceIcon(device.deviceType)}
                                        </div>
                                      </div>
                                      <div>
                                        <p className="font-medium text-sm text-gray-900 dark:text-gray-100">
                                          {device.deviceName}
                                        </p>
                                        <p className="text-xs text-gray-500 dark:text-gray-400">
                                          {device.browser} • {device.os}
                                        </p>
                                      </div>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <div>
                                      <p className="text-sm font-mono text-gray-700 dark:text-gray-300">
                                        {device.ipAddress || 'N/A'}
                                      </p>
                                      {device.location && (
                                        <p className="text-xs text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
                                          <span className="w-1 h-1 bg-green-500 rounded-full"></span>
                                          {device.location}
                                        </p>
                                      )}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <div className="flex items-center gap-2">
                                      <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                                      <p className="text-sm text-gray-700 dark:text-gray-300">
                                        {formatDistanceToNow(new Date(device.lastUsed), { addSuffix: true, locale: es })}
                                      </p>
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <p className="text-sm text-gray-600 dark:text-gray-400">
                                      {new Date(device.addedAt).toLocaleDateString('es-ES', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric'
                                      })}
                                    </p>
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="hover:bg-red-50 dark:hover:bg-red-900/20"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setDeviceToDelete({ userId: user.userId, device });
                                      }}
                                    >
                                      <Trash2 className="w-4 h-4 text-red-500" />
                                    </Button>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                          </div>
                        </div>
                      ) : (
                        <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-lg border border-gray-200 dark:border-gray-700">
                          <div className="flex items-center justify-center w-16 h-16 rounded-full bg-gray-100 dark:bg-gray-800 mx-auto mb-3">
                            <Smartphone className="w-8 h-8 text-gray-400" />
                          </div>
                          <p className="text-sm font-medium text-gray-900 dark:text-white mb-1">
                            Sin dispositivos
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Este usuario no tiene dispositivos de confianza registrados
                          </p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Delete Device Dialog */}
      <Dialog open={!!deviceToDelete} onOpenChange={() => setDeviceToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Eliminar Dispositivo de Confianza</DialogTitle>
            <DialogDescription>
              ¿Estás seguro que deseas eliminar este dispositivo? El usuario tendrá que verificar
              MFA la próxima vez que inicie sesión desde este dispositivo.
            </DialogDescription>
          </DialogHeader>

          {deviceToDelete && (
            <Alert>
              <AlertCircle className="w-4 h-4" />
              <AlertDescription>
                <p className="font-medium">{deviceToDelete.device.deviceName}</p>
                <p className="text-sm text-muted-foreground">
                  {deviceToDelete.device.browser} • {deviceToDelete.device.os}
                </p>
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeviceToDelete(null)}
              disabled={isDeleting}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteDevice}
              disabled={isDeleting}
            >
              {isDeleting ? 'Eliminando...' : 'Eliminar Dispositivo'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Container>
  );
}
