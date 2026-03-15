/**
 * Cliente de Accesos Temporales - Metronic Design
 * Gestión de permisos con fecha de expiración
 */

'use client';

import { useState, useTransition } from 'react';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, BadgeDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, InputGroup, InputAddon } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { KeenIcon } from '@/components/keenicons';
import { Calendar as CalendarIcon } from 'lucide-react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  createTemporaryAccess,
  extendTemporaryAccess,
  revokeTemporaryAccess,
  deleteTemporaryAccess,
  getTemporaryAccesses,
} from '@/app/actions/access-control-actions';

// ======================== INTERFACES ========================

interface TemporaryAccess {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  profileId: string;
  profileName: string;
  profileCode: string;
  startDate: string;
  endDate: string;
  reason: string;
  createdBy: string;
  createdAt: string;
  isRevoked: boolean;
  revokedAt: string | null;
  revokedBy: string | null;
  revokedReason: string | null;
  status: 'active' | 'pending' | 'expired' | 'revoked';
  daysRemaining: number;
}

interface UserWithProfiles {
  id: string;
  name: string;
  email: string;
}

interface AccessProfile {
  id: string;
  name: string;
  code: string;
  permissionsCount: number;
  isActive: boolean;
}

interface TemporaryAccessClientProps {
  initialAccesses: TemporaryAccess[];
  users: UserWithProfiles[];
  profiles: AccessProfile[];
}

// ======================== COMPONENT ========================

export function TemporaryAccessClient({
  initialAccesses,
  users,
  profiles,
}: TemporaryAccessClientProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [accesses, setAccesses] = useState<TemporaryAccess[]>(initialAccesses);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [extendDialogOpen, setExtendDialogOpen] = useState(false);
  const [revokeDialogOpen, setRevokeDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedAccess, setSelectedAccess] = useState<TemporaryAccess | null>(null);
  const [formUserId, setFormUserId] = useState('');
  const [formProfileId, setFormProfileId] = useState('');
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formReason, setFormReason] = useState('');
  const [formNewEndDate, setFormNewEndDate] = useState('');
  const [formRevokeReason, setFormRevokeReason] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // ======================== FILTERING & PAGINATION ========================

  const filteredAccesses = accesses.filter(access => {
    const matchesSearch = searchTerm === '' || 
      access.userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      access.userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      access.profileName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || access.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const totalPages = Math.ceil(filteredAccesses.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedAccesses = filteredAccesses.slice(startIndex, endIndex);

  // ======================== STATISTICS ========================

  const totalAccesses = accesses.length;
  const activeAccesses = accesses.filter(a => a.status === 'active').length;
  const pendingAccesses = accesses.filter(a => a.status === 'pending').length;
  const expiredAccesses = accesses.filter(a => a.status === 'expired').length;
  const revokedAccesses = accesses.filter(a => a.status === 'revoked').length;
  const expiringSoon = accesses.filter(a => a.status === 'active' && a.daysRemaining <= 7).length;

  // ======================== HANDLERS ========================

  const handleCreate = async () => {
    if (!formUserId || !formProfileId || !formStartDate || !formEndDate || !formReason) {
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: 'Por favor completa todos los campos requeridos.' 
      });
      return;
    }
    
    startTransition(async () => {
      try {
        const result = await createTemporaryAccess({
          userId: formUserId,
          profileId: formProfileId,
          startDate: formStartDate,
          endDate: formEndDate,
          reason: formReason,
        });
        
        if (result.success) {
          toast({ 
            title: 'Acceso temporal creado', 
            description: result.message 
          });
          
          const accessesResult = await getTemporaryAccesses();
          if (accessesResult.success && accessesResult.data) {
            setAccesses(accessesResult.data as TemporaryAccess[]);
          }
          
          setCreateDialogOpen(false);
          resetForm();
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({ 
          variant: 'destructive', 
          title: 'Error', 
          description: error instanceof Error ? error.message : 'Error al crear acceso temporal' 
        });
      }
    });
  };

  const handleExtend = async () => {
    if (!selectedAccess || !formNewEndDate) {
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: 'Por favor selecciona una nueva fecha de expiración.' 
      });
      return;
    }
    
    startTransition(async () => {
      try {
        const result = await extendTemporaryAccess(selectedAccess.id, formNewEndDate);
        
        if (result.success) {
          toast({ 
            title: 'Acceso extendido', 
            description: result.message 
          });
          
          const accessesResult = await getTemporaryAccesses();
          if (accessesResult.success && accessesResult.data) {
            setAccesses(accessesResult.data as TemporaryAccess[]);
          }
          
          setExtendDialogOpen(false);
          setSelectedAccess(null);
          setFormNewEndDate('');
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({ 
          variant: 'destructive', 
          title: 'Error', 
          description: error instanceof Error ? error.message : 'Error al extender acceso' 
        });
      }
    });
  };

  const handleRevoke = async () => {
    if (!selectedAccess || !formRevokeReason) {
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: 'Por favor ingresa un motivo de revocación.' 
      });
      return;
    }
    
    startTransition(async () => {
      try {
        const result = await revokeTemporaryAccess(selectedAccess.id, formRevokeReason);
        
        if (result.success) {
          toast({ 
            title: 'Acceso revocado', 
            description: result.message 
          });
          
          const accessesResult = await getTemporaryAccesses();
          if (accessesResult.success && accessesResult.data) {
            setAccesses(accessesResult.data as TemporaryAccess[]);
          }
          
          setRevokeDialogOpen(false);
          setSelectedAccess(null);
          setFormRevokeReason('');
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({ 
          variant: 'destructive', 
          title: 'Error', 
          description: error instanceof Error ? error.message : 'Error al revocar acceso' 
        });
      }
    });
  };

  const handleDelete = async () => {
    if (!selectedAccess) return;
    
    startTransition(async () => {
      try {
        const result = await deleteTemporaryAccess(selectedAccess.id);
        
        if (result.success) {
          toast({ 
            title: 'Acceso eliminado', 
            description: result.message 
          });
          
          setAccesses(accesses.filter(a => a.id !== selectedAccess.id));
          setDeleteDialogOpen(false);
          setSelectedAccess(null);
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({ 
          variant: 'destructive', 
          title: 'Error', 
          description: error instanceof Error ? error.message : 'Error al eliminar acceso' 
        });
      }
    });
  };

  const resetForm = () => {
    setFormUserId('');
    setFormProfileId('');
    setFormStartDate('');
    setFormEndDate('');
    setFormReason('');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': 
        return (
          <Badge variant="success" appearance="light" className="text-xs">
            <BadgeDot />
            Activo
          </Badge>
        );
      case 'pending': 
        return (
          <Badge variant="warning" appearance="light" className="text-xs">
            <BadgeDot />
            Pendiente
          </Badge>
        );
      case 'expired': 
        return (
          <Badge variant="secondary" appearance="light" className="text-xs">
            <BadgeDot />
            Expirado
          </Badge>
        );
      case 'revoked': 
        return (
          <Badge variant="danger" appearance="light" className="text-xs">
            <BadgeDot />
            Revocado
          </Badge>
        );
      default: 
        return null;
    }
  };

  // ======================== RENDER ========================

  return (
    <>
      {/* Toolbar */}
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Accesos Temporales</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="/access">Accesos</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Accesos Temporales</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button size="sm" onClick={() => setCreateDialogOpen(true)}>
              <KeenIcon icon="plus" className="text-base me-1.5" />
              Nuevo Acceso Temporal
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      {/* Statistics Cards */}
      <Container>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-5">
          {/* Total Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-2">
                    Total
                  </p>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">
                    {totalAccesses}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20">
                  <KeenIcon icon="time" className="text-2xl text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Active Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">
                    Activos
                  </p>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-100">
                    {activeAccesses}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                  <KeenIcon icon="check-circle" className="text-2xl text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Pending Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-2">
                    Pendientes
                  </p>
                  <p className="text-3xl font-bold text-amber-900 dark:text-amber-100">
                    {pendingAccesses}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20">
                  <KeenIcon icon="timer" className="text-2xl text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Expired Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-gray-50 to-slate-50 dark:from-gray-950/30 dark:to-slate-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-700 dark:text-gray-400 mb-2">
                    Expirados
                  </p>
                  <p className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                    {expiredAccesses}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-gray-500/10 dark:bg-gray-500/20">
                  <KeenIcon icon="notification-status" className="text-2xl text-gray-600 dark:text-gray-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Revoked Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-2">
                    Revocados
                  </p>
                  <p className="text-3xl font-bold text-red-900 dark:text-red-100">
                    {revokedAccesses}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-red-500/10 dark:bg-red-500/20">
                  <KeenIcon icon="cross-circle" className="text-2xl text-red-600 dark:text-red-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Expiring Soon Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700 dark:text-purple-400 mb-2">
                    Por Vencer
                  </p>
                  <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">
                    {expiringSoon}
                  </p>
                  <p className="text-xs text-purple-600 dark:text-purple-400 mt-1">
                    ≤ 7 días
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-purple-500/10 dark:bg-purple-500/20">
                  <KeenIcon icon="notification-on" className="text-2xl text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Card - Access List */}
        <div className="mt-5">
          <Card className="shadow-lg border-0">
            <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-900 dark:to-gray-800/50">
              <div className="flex flex-col gap-4">
                <CardTitle>Lista de Accesos Temporales</CardTitle>
                <div className="flex flex-wrap items-center gap-3">
                  <Select value={filterStatus} onValueChange={setFilterStatus}>
                    <SelectTrigger className="w-[200px] h-10">
                      <SelectValue placeholder="Estado" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los Estados</SelectItem>
                      <SelectItem value="active">Activos</SelectItem>
                      <SelectItem value="pending">Pendientes</SelectItem>
                      <SelectItem value="expired">Expirados</SelectItem>
                      <SelectItem value="revoked">Revocados</SelectItem>
                    </SelectContent>
                  </Select>
                  <div className="relative w-[300px]">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <KeenIcon icon="magnifier" className="text-muted-foreground text-base" />
                    </div>
                    <Input
                      type="text"
                      placeholder="Buscar accesos..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="h-10 pl-9 pr-10"
                    />
                    {searchTerm && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="absolute right-1 top-1/2 -translate-y-1/2 h-7 px-2 hover:bg-transparent" 
                        onClick={() => setSearchTerm('')}
                      >
                        <KeenIcon icon="cross" className="text-sm" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-0">
              {paginatedAccesses.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="flex justify-center mb-4">
                    <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-full">
                      <KeenIcon icon="time" className="text-4xl text-gray-400" />
                    </div>
                  </div>
                  <p className="text-lg font-medium text-gray-600 dark:text-gray-400">
                    {searchTerm ? 'No se encontraron accesos' : 'No hay accesos temporales registrados'}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                    {searchTerm ? 'Intenta con otros términos de búsqueda' : 'Crea tu primer acceso temporal para comenzar'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {paginatedAccesses.map((access) => (
                    <div 
                      key={access.id} 
                      className="p-4 hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors"
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <div className="size-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm shadow-lg">
                              <KeenIcon icon="profile-circle" className="text-xl text-white" />
                            </div>
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="font-semibold text-gray-900 dark:text-gray-100">
                                  {access.userName}
                                </p>
                                {getStatusBadge(access.status)}
                                {access.status === 'active' && access.daysRemaining <= 7 && (
                                  <Badge variant="warning" appearance="light" className="text-xs">
                                    <KeenIcon icon="notification-on" className="text-xs me-1" />
                                    {access.daysRemaining} {access.daysRemaining === 1 ? 'día' : 'días'}
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-gray-500 dark:text-gray-400">
                                {access.userEmail}
                              </p>
                            </div>
                          </div>

                          <div className="pl-13 space-y-2">
                            <div className="flex items-center gap-2">
                              <Badge variant="info" appearance="light" className="text-xs">
                                <KeenIcon icon="shield" className="text-xs me-1" />
                                {access.profileName}
                              </Badge>
                              <code className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-gray-600 dark:text-gray-400">
                                {access.profileCode}
                              </code>
                            </div>

                            <div className="flex items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
                              <div className="flex items-center gap-1.5">
                                <KeenIcon icon="calendar" className="text-sm" />
                                <span>
                                  Inicio: <strong>{new Date(access.startDate).toLocaleDateString('es')}</strong>
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <KeenIcon icon="calendar-tick" className="text-sm" />
                                <span>
                                  Fin: <strong>{new Date(access.endDate).toLocaleDateString('es')}</strong>
                                </span>
                              </div>
                            </div>

                            {access.reason && (
                              <div className="flex items-start gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                                <KeenIcon icon="message-text" className="text-sm mt-0.5" />
                                <span className="italic">{access.reason}</span>
                              </div>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="size-9 p-0 hover:bg-blue-50 dark:hover:bg-blue-950/20" 
                            onClick={() => { 
                              setSelectedAccess(access); 
                              setViewDialogOpen(true); 
                            }} 
                            title="Ver detalles"
                          >
                            <KeenIcon icon="eye" className="text-lg text-gray-600 dark:text-gray-400" />
                          </Button>

                          {access.status === 'active' && (
                            <>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="size-9 p-0 hover:bg-green-50 dark:hover:bg-green-950/20" 
                                onClick={() => { 
                                  setSelectedAccess(access); 
                                  setFormNewEndDate(''); 
                                  setExtendDialogOpen(true); 
                                }} 
                                title="Extender"
                              >
                                <KeenIcon icon="calendar-add" className="text-lg text-green-600 dark:text-green-400" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="size-9 p-0 hover:bg-amber-50 dark:hover:bg-amber-950/20" 
                                onClick={() => { 
                                  setSelectedAccess(access); 
                                  setFormRevokeReason(''); 
                                  setRevokeDialogOpen(true); 
                                }} 
                                title="Revocar"
                              >
                                <KeenIcon icon="cross-circle" className="text-lg text-amber-600 dark:text-amber-400" />
                              </Button>
                            </>
                          )}

                          {(access.status === 'expired' || access.status === 'revoked') && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="size-9 p-0 hover:bg-red-50 dark:hover:bg-red-950/20" 
                              onClick={() => { 
                                setSelectedAccess(access); 
                                setDeleteDialogOpen(true); 
                              }} 
                              title="Eliminar"
                            >
                              <KeenIcon icon="trash" className="text-lg text-red-600 dark:text-red-400" />
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>

            {/* Pagination */}
            {filteredAccesses.length > 0 && (
              <div className="border-t border-gray-200 dark:border-gray-800 px-5 py-3.5 bg-gray-50/50 dark:bg-gray-900/20">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">Filas por página</span>
                    <Select 
                      value={itemsPerPage.toString()} 
                      onValueChange={(value) => { 
                        setItemsPerPage(Number(value)); 
                        setCurrentPage(1); 
                      }}
                    >
                      <SelectTrigger className="w-[70px] h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5</SelectItem>
                        <SelectItem value="10">10</SelectItem>
                        <SelectItem value="25">25</SelectItem>
                        <SelectItem value="50">50</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="text-sm text-muted-foreground">
                      {startIndex + 1}-{Math.min(endIndex, filteredAccesses.length)} de {filteredAccesses.length}
                    </span>
                    <div className="flex items-center gap-1">
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="size-7 p-0" 
                        onClick={() => setCurrentPage(1)} 
                        disabled={currentPage === 1}
                      >
                        <KeenIcon icon="double-left" className="text-sm" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="size-7 p-0" 
                        onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))} 
                        disabled={currentPage === 1}
                      >
                        <KeenIcon icon="left" className="text-sm" />
                      </Button>

                      {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                        let pageNum;
                        if (totalPages <= 5) {
                          pageNum = i + 1;
                        } else if (currentPage <= 3) {
                          pageNum = i + 1;
                        } else if (currentPage >= totalPages - 2) {
                          pageNum = totalPages - 4 + i;
                        } else {
                          pageNum = currentPage - 2 + i;
                        }
                        return (
                          <Button 
                            key={pageNum} 
                            variant={currentPage === pageNum ? 'secondary' : 'ghost'} 
                            size="sm" 
                            className="size-7 p-0" 
                            onClick={() => setCurrentPage(pageNum)}
                          >
                            {pageNum}
                          </Button>
                        );
                      })}

                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="size-7 p-0" 
                        onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))} 
                        disabled={currentPage === totalPages}
                      >
                        <KeenIcon icon="right" className="text-sm" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="size-7 p-0" 
                        onClick={() => setCurrentPage(totalPages)} 
                        disabled={currentPage === totalPages}
                      >
                        <KeenIcon icon="double-right" className="text-sm" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </Card>
        </div>
      </Container>

      {/* Create Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Crear Acceso Temporal</DialogTitle>
            <DialogDescription>
              Otorga permisos con fecha de expiración a un usuario
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>
                Usuario <span className="text-destructive">*</span>
              </Label>
              <Select value={formUserId} onValueChange={setFormUserId}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar usuario" />
                </SelectTrigger>
                <SelectContent>
                  {users.map(user => (
                    <SelectItem key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label>
                Perfil de Acceso <span className="text-destructive">*</span>
              </Label>
              <Select value={formProfileId} onValueChange={setFormProfileId}>
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar perfil" />
                </SelectTrigger>
                <SelectContent>
                  {profiles.filter(p => p.isActive).map(profile => (
                    <SelectItem key={profile.id} value={profile.id}>
                      {profile.name} ({profile.permissionsCount} permisos)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label>
                  Fecha de Inicio <span className="text-destructive">*</span>
                </Label>
                <InputGroup>
                  <InputAddon mode="icon">
                    <CalendarIcon className="w-4 h-4" />
                  </InputAddon>
                  <Input 
                    type="datetime-local" 
                    value={formStartDate} 
                    onChange={(e) => setFormStartDate(e.target.value)}
                  />
                </InputGroup>
              </div>
              <div className="grid gap-2">
                <Label>
                  Fecha de Fin <span className="text-destructive">*</span>
                </Label>
                <InputGroup>
                  <InputAddon mode="icon">
                    <CalendarIcon className="w-4 h-4" />
                  </InputAddon>
                  <Input 
                    type="datetime-local" 
                    value={formEndDate} 
                    onChange={(e) => setFormEndDate(e.target.value)}
                  />
                </InputGroup>
              </div>
            </div>

            <div className="grid gap-2">
              <Label>
                Motivo <span className="text-destructive">*</span>
              </Label>
              <Textarea 
                placeholder="Justificación del acceso temporal..." 
                value={formReason} 
                onChange={(e) => setFormReason(e.target.value)} 
                rows={3} 
              />
            </div>
          </div>
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => { 
                setCreateDialogOpen(false); 
                resetForm(); 
              }}
            >
              Cancelar
            </Button>
            <Button onClick={handleCreate} disabled={isPending}>
              {isPending ? 'Creando...' : 'Crear Acceso'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Extend Dialog */}
      <Dialog open={extendDialogOpen} onOpenChange={setExtendDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Extender Acceso Temporal</DialogTitle>
            <DialogDescription>
              Modifica la fecha de expiración del acceso
            </DialogDescription>
          </DialogHeader>
          {selectedAccess && (
            <div className="space-y-4 py-4">
              <div className="p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                <p className="text-sm font-medium text-blue-900 dark:text-blue-100">
                  {selectedAccess.userName}
                </p>
                <p className="text-xs text-blue-700 dark:text-blue-300">
                  {selectedAccess.profileName}
                </p>
                <p className="text-xs text-blue-600 dark:text-blue-400 mt-2">
                  Expiración actual: <strong>{new Date(selectedAccess.endDate).toLocaleString('es')}</strong>
                </p>
              </div>
              <div className="grid gap-2">
                <Label>
                  Nueva Fecha de Fin <span className="text-destructive">*</span>
                </Label>
                <InputGroup>
                  <InputAddon mode="icon">
                    <CalendarIcon className="w-4 h-4" />
                  </InputAddon>
                  <Input 
                    type="datetime-local" 
                    value={formNewEndDate} 
                    onChange={(e) => setFormNewEndDate(e.target.value)}
                  />
                </InputGroup>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => { 
                setExtendDialogOpen(false); 
                setFormNewEndDate(''); 
              }}
            >
              Cancelar
            </Button>
            <Button onClick={handleExtend} disabled={isPending}>
              {isPending ? 'Extendiendo...' : 'Extender'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Revoke Dialog */}
      <Dialog open={revokeDialogOpen} onOpenChange={setRevokeDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Revocar Acceso Temporal</DialogTitle>
            <DialogDescription>
              Esta acción cancelará el acceso inmediatamente
            </DialogDescription>
          </DialogHeader>
          {selectedAccess && (
            <div className="space-y-4 py-4">
              <div className="p-4 bg-amber-50 dark:bg-amber-950/30 rounded-lg">
                <p className="text-sm font-medium text-amber-900 dark:text-amber-100">
                  {selectedAccess.userName}
                </p>
                <p className="text-xs text-amber-700 dark:text-amber-300">
                  {selectedAccess.profileName}
                </p>
              </div>
              <div className="grid gap-2">
                <Label>
                  Motivo de Revocación <span className="text-destructive">*</span>
                </Label>
                <Textarea 
                  placeholder="Razón de la revocación..." 
                  value={formRevokeReason} 
                  onChange={(e) => setFormRevokeReason(e.target.value)} 
                  rows={3} 
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => { 
                setRevokeDialogOpen(false); 
                setFormRevokeReason(''); 
              }}
            >
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleRevoke} disabled={isPending}>
              {isPending ? 'Revocando...' : 'Revocar Acceso'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <KeenIcon icon="information-2" className="text-xl text-warning" />
              ¿Eliminar acceso temporal?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción es permanente y no se puede deshacer. El registro será eliminado del sistema.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} disabled={isPending}>
              {isPending ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* View Dialog */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalles del Acceso Temporal</DialogTitle>
          </DialogHeader>
          {selectedAccess && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <div className="size-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg">
                    <KeenIcon icon="profile-circle" className="text-2xl" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {selectedAccess.userName}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {selectedAccess.userEmail}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {getStatusBadge(selectedAccess.status)}
                  {selectedAccess.status === 'active' && selectedAccess.daysRemaining <= 7 && (
                    <Badge variant="warning" appearance="light">
                      <KeenIcon icon="notification-on" className="text-xs me-1" />
                      {selectedAccess.daysRemaining} días restantes
                    </Badge>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                  <p className="text-xs text-blue-700 dark:text-blue-400 mb-1">Perfil</p>
                  <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">
                    {selectedAccess.profileName}
                  </p>
                  <code className="text-xs text-blue-600 dark:text-blue-300">
                    {selectedAccess.profileCode}
                  </code>
                </div>
                <div className="p-3 bg-green-50 dark:bg-green-950/30 rounded-lg">
                  <p className="text-xs text-green-700 dark:text-green-400 mb-1">Fecha de Inicio</p>
                  <p className="text-sm font-semibold text-green-900 dark:text-green-100">
                    {new Date(selectedAccess.startDate).toLocaleString('es')}
                  </p>
                </div>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg">
                  <p className="text-xs text-amber-700 dark:text-amber-400 mb-1">Fecha de Fin</p>
                  <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                    {new Date(selectedAccess.endDate).toLocaleString('es')}
                  </p>
                </div>
                <div className="p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg">
                  <p className="text-xs text-purple-700 dark:text-purple-400 mb-1">Creado</p>
                  <p className="text-sm font-semibold text-purple-900 dark:text-purple-100">
                    {new Date(selectedAccess.createdAt).toLocaleString('es')}
                  </p>
                  <p className="text-xs text-purple-600 dark:text-purple-300">
                    Por: {selectedAccess.createdBy}
                  </p>
                </div>
              </div>

              {selectedAccess.reason && (
                <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                  <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                    Motivo
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 italic">
                    {selectedAccess.reason}
                  </p>
                </div>
              )}

              {selectedAccess.isRevoked && (
                <div className="p-4 bg-red-50 dark:bg-red-950/30 rounded-lg border border-red-200 dark:border-red-800">
                  <div className="flex items-center gap-2 mb-2">
                    <KeenIcon icon="cross-circle" className="text-lg text-red-600 dark:text-red-400" />
                    <p className="text-sm font-semibold text-red-900 dark:text-red-100">
                      Acceso Revocado
                    </p>
                  </div>
                  <p className="text-xs text-red-700 dark:text-red-300 mb-1">
                    Revocado el {new Date(selectedAccess.revokedAt!).toLocaleString('es')} por {selectedAccess.revokedBy}
                  </p>
                  {selectedAccess.revokedReason && (
                    <p className="text-sm text-red-600 dark:text-red-400 italic mt-2">
                      Motivo: {selectedAccess.revokedReason}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setViewDialogOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
