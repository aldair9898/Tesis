/**
 * Trusted Devices Page
 * Admin view: See all trusted devices across all users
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
  Smartphone,
  Monitor,
  Tablet,
  Laptop,
  Trash2,
  Search,
  RefreshCw,
  MapPin,
  Clock,
  AlertCircle,
  Chrome,
  Shield,
  ChevronDown,
  ChevronRight,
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
import { formatDistanceToNow, format } from 'date-fns';
import { es } from 'date-fns/locale';

// Helper to safely format dates
function safeFormatDate(dateValue: any): { distance: string; full: string } {
  try {
    // Handle null/undefined
    if (!dateValue) {
      return {
        distance: 'Fecha desconocida',
        full: '-'
      };
    }

    // Convert string to Date if needed
    const date = typeof dateValue === 'string' ? new Date(dateValue) : dateValue;
    
    // Check if date is valid
    if (isNaN(date.getTime())) {
      return {
        distance: 'Fecha inválida',
        full: '-'
      };
    }

    return {
      distance: formatDistanceToNow(date, { addSuffix: true, locale: es }),
      full: format(date, "dd MMM yyyy, HH:mm", { locale: es })
    };
  } catch (error) {
    return {
      distance: 'Fecha desconocida',
      full: '-'
    };
  }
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

export default function TrustedDevicesPage() {
  const [users, setUsers] = useState<UserMFAStatus[]>([]);
  const [userDevices, setUserDevices] = useState<Record<string, TrustedDevice[]>>({});
  const [expandedUserId, setExpandedUserId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingDevices, setLoadingDevices] = useState<Record<string, boolean>>({});
  const [searchTerm, setSearchTerm] = useState('');
  const [deviceToDelete, setDeviceToDelete] = useState<{ userId: string; device: TrustedDevice } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [userToDeleteAllDevices, setUserToDeleteAllDevices] = useState<UserMFAStatus | null>(null);
  const [isDeletingAll, setIsDeletingAll] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setIsLoading(true);
    try {
      const response = await fetch('/api/admin/mfa-management');
      const data = await response.json();
      
      if (data.success) {
        console.log('Users loaded:', data.users);
        setUsers(data.users);
      } else {
        console.error('Error in response:', data);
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
        console.log(`Devices loaded for ${userId}:`, data.devices);
        setUserDevices(prev => ({ ...prev, [userId]: data.devices }));
      } else {
        console.error('Error in response:', data);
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
        await loadUserDevices(deviceToDelete.userId);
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

  const handleDeleteAllDevices = async () => {
    if (!userToDeleteAllDevices) return;
    
    setIsDeletingAll(true);
    try {
      const response = await fetch('/api/admin/user-devices/delete-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: userToDeleteAllDevices.userId }),
      });

      const data = await response.json();
      
      if (data.success) {
        // Reload users and clear devices cache
        await loadUsers();
        setUserDevices(prev => {
          const newDevices = { ...prev };
          delete newDevices[userToDeleteAllDevices.userId];
          return newDevices;
        });
        setExpandedUserId(null);
      } else {
        alert(data.error || 'Error al eliminar dispositivos');
      }
    } catch (error) {
      console.error('Error deleting all devices:', error);
      alert('Error al eliminar dispositivos');
    } finally {
      setIsDeletingAll(false);
      setUserToDeleteAllDevices(null);
    }
  };

  const getDeviceIcon = (deviceType: string) => {
    switch (deviceType.toLowerCase()) {
      case 'mobile':
        return <Smartphone className="w-4 h-4 text-blue-500" />;
      case 'tablet':
        return <Tablet className="w-4 h-4 text-purple-500" />;
      case 'desktop':
        return <Monitor className="w-4 h-4 text-green-500" />;
      default:
        return <Laptop className="w-4 h-4 text-gray-500" />;
    }
  };

  const getInitials = (firstName: string, lastName: string) => {
    return `${firstName.charAt(0)}${lastName.charAt(0)}`.toUpperCase();
  };

  const filteredUsers = users.filter(user =>
    user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
    `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase())
  );

  // Pagination
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

  const totalDevicesCount = users.reduce((sum, u) => sum + (u.trustedDevicesCount || 0), 0);
  const usersWithDevices = users.filter(u => u.trustedDevicesCount > 0);

  // Reset page when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  return (
    <>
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
                  <BreadcrumbPage>Dispositivos de Confianza</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
            <ToolbarTitle>Dispositivos de Confianza</ToolbarTitle>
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
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-purple-50 to-indigo-50 dark:from-purple-950/30 dark:to-indigo-950/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700 dark:text-purple-400 mb-2">Total Dispositivos</p>
                  <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{totalDevicesCount}</p>
                  <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">Registrados</p>
                </div>
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-purple-500/10 dark:bg-purple-500/20">
                  <Smartphone className="w-8 h-8 text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-950/30 dark:to-blue-950/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-cyan-700 dark:text-cyan-400 mb-2">Usuarios con Dispositivos</p>
                  <p className="text-3xl font-bold text-cyan-900 dark:text-cyan-100">{usersWithDevices.length}</p>
                  <p className="text-xs text-cyan-600 dark:text-cyan-400 mt-1">de {users.length} total</p>
                </div>
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-cyan-500/10 dark:bg-cyan-500/20">
                  <Shield className="w-8 h-8 text-cyan-600 dark:text-cyan-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-emerald-50 to-green-50 dark:from-emerald-950/30 dark:to-green-950/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-emerald-700 dark:text-emerald-400 mb-2">Promedio por Usuario</p>
                  <p className="text-3xl font-bold text-emerald-900 dark:text-emerald-100">
                    {usersWithDevices.length > 0 ? (totalDevicesCount / usersWithDevices.length).toFixed(1) : '0'}
                  </p>
                  <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">Dispositivos/Usuario</p>
                </div>
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-emerald-500/10 dark:bg-emerald-500/20">
                  <Monitor className="w-8 h-8 text-emerald-600 dark:text-emerald-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Users and Devices List */}
        <Card className="shadow-lg border-0">
          <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-900 dark:to-gray-800/50">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div className="relative w-full sm:w-72">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <Input
                  placeholder="Buscar usuario..."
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
                {[1, 2, 3, 4].map(i => (
                  <Skeleton key={i} className="h-16 w-full" />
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
                  No se encontraron usuarios
                </p>
              </div>
            ) : (
              <>
                <div className="divide-y divide-gray-200 dark:divide-gray-700">
                  {paginatedUsers.map((user) => (
                    <div key={user.userId}>
                      {/* User Row */}
                      <div 
                        className="p-4 hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-all cursor-pointer border-l-4 border-transparent hover:border-l-blue-500"
                        onClick={() => handleToggleUser(user.userId)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm shadow-lg">
                              {getInitials(user.firstName, user.lastName)}
                            </div>
                            <div>
                              <p className="font-semibold text-base text-gray-900 dark:text-gray-100">
                                {user.firstName} {user.lastName}
                              </p>
                              <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-center">
                              <div className="flex items-center gap-1 justify-center">
                                <Smartphone className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                                <span className="text-lg font-bold text-blue-900 dark:text-blue-100">
                                  {user.trustedDevicesCount}
                                </span>
                              </div>
                              <p className="text-xs text-gray-500 dark:text-gray-400">Dispositivos</p>
                            </div>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="text-blue-600 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/30"
                            >
                              {expandedUserId === user.userId ? (
                                <>
                                  <ChevronDown className="w-4 h-4 mr-2" />
                                  Ocultar
                                </>
                              ) : (
                                <>
                                  <ChevronRight className="w-4 h-4 mr-2" />
                                </>
                              )}
                            </Button>
                          </div>
                        </div>
                      </div>

                      {/* Devices Table (Expandable) */}
                      {expandedUserId === user.userId && (
                        <div className="bg-gradient-to-br from-gray-50 to-gray-100/50 dark:from-gray-900/50 dark:to-gray-800/30 border-y-2 border-blue-100 dark:border-blue-900/30">
                          {loadingDevices[user.userId] ? (
                            <div className="p-6 space-y-3">
                              {[1, 2, 3].map(i => (
                                <Skeleton key={i} className="h-16 w-full" />
                              ))}
                            </div>
                          ) : !userDevices[user.userId] || userDevices[user.userId].length === 0 ? (
                            <div className="p-12 text-center">
                              <div className="flex justify-center mb-4">
                                <div className="p-4 bg-gray-200 dark:bg-gray-700 rounded-full">
                                  <Smartphone className="w-8 h-8 text-gray-400" />
                                </div>
                              </div>
                              <p className="text-base font-medium text-gray-600 dark:text-gray-400">
                                Sin dispositivos registrados
                              </p>
                              <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                                Este usuario no tiene dispositivos de confianza
                              </p>
                            </div>
                          ) : (
                            <div className="p-6">
                              <div className="flex items-center justify-between mb-4">
                                <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100">
                                  Dispositivos de Confianza ({userDevices[user.userId].length})
                                </h3>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setUserToDeleteAllDevices(user);
                                  }}
                                  className="bg-red-600 hover:bg-red-700"
                                >
                                  <Trash2 className="w-4 h-4 mr-2" />
                                  Eliminar Todos
                                </Button>
                              </div>
                              <div className="bg-white dark:bg-gray-900 rounded-lg shadow-md overflow-hidden border border-gray-200 dark:border-gray-700">
                                <Table>
                                  <TableHeader>
                                    <TableRow className="bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30 border-b-2 border-blue-200 dark:border-blue-800">
                                      <TableHead className="font-bold text-gray-700 dark:text-gray-200">Dispositivo</TableHead>
                                      <TableHead className="font-bold text-gray-700 dark:text-gray-200">Navegador</TableHead>
                                      <TableHead className="font-bold text-gray-700 dark:text-gray-200">Sistema Operativo</TableHead>
                                      <TableHead className="font-bold text-gray-700 dark:text-gray-200">Dirección IP</TableHead>
                                      <TableHead className="font-bold text-gray-700 dark:text-gray-200">Último Uso</TableHead>
                                      <TableHead className="font-bold text-gray-700 dark:text-gray-200">Fecha Agregado</TableHead>
                                      <TableHead className="text-right font-bold text-gray-700 dark:text-gray-200">Acción</TableHead>
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {userDevices[user.userId].map((device, index) => (
                                      <TableRow 
                                        key={device.id} 
                                        className={`border-b border-gray-200 dark:border-gray-800 hover:bg-blue-50/50 dark:hover:bg-blue-950/20 transition-colors ${
                                          index % 2 === 0 ? 'bg-white dark:bg-gray-900' : 'bg-gray-50/50 dark:bg-gray-800/50'
                                        }`}
                                      >
                                        <TableCell className="py-3">
                                          <div className="flex items-center gap-2">
                                            <div className="p-2 bg-gradient-to-br from-blue-100 to-indigo-100 dark:from-blue-900/30 dark:to-indigo-900/30 rounded-lg shadow-sm">
                                              {getDeviceIcon(device.deviceType)}
                                            </div>
                                            <div>
                                              <p className="font-semibold text-gray-900 dark:text-gray-100">
                                                {device.deviceName || 'Dispositivo sin nombre'}
                                              </p>
                                              <p className="text-xs text-gray-500 dark:text-gray-400 capitalize">
                                                {device.deviceType || 'unknown'}
                                              </p>
                                            </div>
                                          </div>
                                        </TableCell>
                                        <TableCell className="py-3">
                                          <div className="flex items-center gap-2">
                                            <Chrome className="w-3.5 h-3.5 text-blue-500" />
                                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                              {device.browser || 'Desconocido'}
                                            </span>
                                          </div>
                                        </TableCell>
                                        <TableCell className="py-3">
                                          <div className="flex items-center gap-2">
                                            <Monitor className="w-3.5 h-3.5 text-green-500" />
                                            <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                              {device.os || 'Desconocido'}
                                            </span>
                                          </div>
                                        </TableCell>
                                        <TableCell className="py-3">
                                          <div className="flex items-center gap-2">
                                            <MapPin className="w-3.5 h-3.5 text-purple-500" />
                                            <div>
                                              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                                {device.ipAddress || 'No disponible'}
                                              </p>
                                              {device.location && (
                                                <p className="text-xs text-gray-500 dark:text-gray-400">{device.location}</p>
                                              )}
                                            </div>
                                          </div>
                                        </TableCell>
                                        <TableCell className="py-3">
                                          <div className="flex items-center gap-2">
                                            <Clock className="w-3.5 h-3.5 text-amber-500" />
                                            <div>
                                              <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                                {safeFormatDate(device.lastUsed).distance}
                                              </p>
                                              <p className="text-xs text-gray-500 dark:text-gray-400">
                                                {safeFormatDate(device.lastUsed).full}
                                              </p>
                                            </div>
                                          </div>
                                        </TableCell>
                                        <TableCell className="py-3">
                                          <div>
                                            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
                                              {safeFormatDate(device.addedAt).distance}
                                            </p>
                                            <p className="text-xs text-gray-500 dark:text-gray-400">
                                              {safeFormatDate(device.addedAt).full}
                                            </p>
                                          </div>
                                        </TableCell>
                                        <TableCell className="text-right py-4">
                                          <Button
                                            variant="ghost"
                                            size="sm"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setDeviceToDelete({ userId: user.userId, device });
                                            }}
                                            className="text-red-600 hover:text-white hover:bg-red-600 dark:hover:bg-red-600 transition-all"
                                          >
                                            <Trash2 className="w-4 h-4 mr-2" />
                                            Eliminar
                                          </Button>
                                        </TableCell>
                                      </TableRow>
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 px-6 py-5 border-t-2 border-gray-200 dark:border-gray-700 bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-900 dark:to-gray-800/50">
                    <div className="text-sm font-medium text-gray-600 dark:text-gray-400">
                      Mostrando <span className="font-bold text-gray-900 dark:text-gray-100">{startIndex + 1}</span> a <span className="font-bold text-gray-900 dark:text-gray-100">{Math.min(endIndex, filteredUsers.length)}</span> de <span className="font-bold text-gray-900 dark:text-gray-100">{filteredUsers.length}</span> usuarios
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                        className="min-w-[100px]"
                      >
                        Anterior
                      </Button>
                      
                      <div className="flex items-center gap-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                          <Button
                            key={page}
                            variant={currentPage === page ? "default" : "outline"}
                            size="sm"
                            onClick={() => setCurrentPage(page)}
                            className={currentPage === page 
                              ? "min-w-[40px] bg-blue-600 hover:bg-blue-700 text-white" 
                              : "min-w-[40px]"
                            }
                          >
                            {page}
                          </Button>
                        ))}
                      </div>
                      
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                        className="min-w-[100px]"
                      >
                        Siguiente
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      </Container>

      {/* Delete Device Dialog */}
      <Dialog open={!!deviceToDelete} onOpenChange={(open) => !open && setDeviceToDelete(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>¿Eliminar dispositivo de confianza?</DialogTitle>
            <DialogDescription>
              Esta acción no se puede deshacer. El usuario tendrá que verificar MFA nuevamente desde este dispositivo.
            </DialogDescription>
          </DialogHeader>

          {deviceToDelete && (
            <Alert className="border-red-200 bg-red-50 dark:bg-red-950/20">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <AlertDescription>
                <div className="space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <p><strong>Dispositivo:</strong> {deviceToDelete.device.deviceName}</p>
                  <p><strong>Navegador:</strong> {deviceToDelete.device.browser}</p>
                  <p><strong>Sistema:</strong> {deviceToDelete.device.os}</p>
                  <p><strong>IP:</strong> {deviceToDelete.device.ipAddress || 'N/A'}</p>
                </div>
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
              {isDeleting ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Eliminando...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Eliminar
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete All Devices Dialog */}
      <Dialog open={!!userToDeleteAllDevices} onOpenChange={(open) => !open && setUserToDeleteAllDevices(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="w-5 h-5" />
              ¿Eliminar todos los dispositivos?
            </DialogTitle>
            <DialogDescription>
              Esta acción eliminará todos los dispositivos de confianza del usuario. No se puede deshacer.
            </DialogDescription>
          </DialogHeader>

          {userToDeleteAllDevices && (
            <Alert className="border-red-200 bg-red-50 dark:bg-red-950/20">
              <AlertCircle className="w-4 h-4 text-red-600" />
              <AlertDescription>
                <div className="space-y-2 text-sm">
                  <div>
                    <strong className="text-gray-900 dark:text-gray-100">Usuario:</strong>
                    <p className="text-gray-700 dark:text-gray-300">
                      {userToDeleteAllDevices.firstName} {userToDeleteAllDevices.lastName}
                    </p>
                  </div>
                  <div>
                    <strong className="text-gray-900 dark:text-gray-100">Email:</strong>
                    <p className="text-gray-700 dark:text-gray-300">{userToDeleteAllDevices.email}</p>
                  </div>
                  <div className="pt-2 border-t border-red-200 dark:border-red-800">
                    <strong className="text-red-700 dark:text-red-400">Se eliminarán:</strong>
                    <p className="mt-1 text-gray-700 dark:text-gray-300">
                      <span className="font-bold text-red-600">{userToDeleteAllDevices.trustedDevicesCount}</span> dispositivos de confianza
                    </p>
                  </div>
                  <div className="pt-2 border-t border-red-200 dark:border-red-800">
                    <p className="text-red-700 dark:text-red-400 font-medium">
                      ⚠️ El usuario tendrá que verificar MFA nuevamente desde todos sus dispositivos.
                    </p>
                  </div>
                </div>
              </AlertDescription>
            </Alert>
          )}

          <DialogFooter className="gap-2">
            <Button
              variant="outline"
              onClick={() => setUserToDeleteAllDevices(null)}
              disabled={isDeletingAll}
            >
              Cancelar
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteAllDevices}
              disabled={isDeletingAll}
              className="bg-red-600 hover:bg-red-700"
            >
              {isDeletingAll ? (
                <>
                  <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                  Eliminando...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Sí, Eliminar Todos
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
