/**
 * Cliente de Solicitudes de Acceso - Metronic Design
 * Workflow de solicitud y aprobación de permisos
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  createAccessRequest,
  approveAccessRequest,
  rejectAccessRequest,
  cancelAccessRequest,
  deleteAccessRequest,
  getAccessRequests,
} from '@/app/actions/access-control-actions';

// ======================== INTERFACES ========================

interface AccessRequest {
  id: string;
  createdBy: string;
  createdByName: string;
  beneficiaryId: string;
  beneficiaryName: string;
  beneficiaryEmail: string;
  profileId: string;
  profileName: string;
  profileCode: string;
  isTemporary: boolean;
  startDate: string | null;
  endDate: string | null;
  reason: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  priority: 'low' | 'normal' | 'high' | 'urgent';
  createdAt: string;
  reviewedBy: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  reviewComments: string | null;
}

interface AccessProfile {
  id: string;
  name: string;
  code: string;
  permissionsCount: number;
  isActive: boolean;
}

interface User {
  uid: string;
  name: string;
  email: string;
  role: string;
}

interface AccessRequestsClientProps {
  initialRequests: AccessRequest[];
  profiles: AccessProfile[];
  users: User[];
  currentUserRole: string;
  currentUserEmail: string;
}

// ======================== COMPONENT ========================

export function AccessRequestsClient({
  initialRequests,
  profiles,
  users,
  currentUserRole,
  currentUserEmail,
}: AccessRequestsClientProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [requests, setRequests] = useState<AccessRequest[]>(initialRequests);
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<string>('all');
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [approveDialogOpen, setApproveDialogOpen] = useState(false);
  const [rejectDialogOpen, setRejectDialogOpen] = useState(false);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<AccessRequest | null>(null);
  const [formBeneficiaryId, setFormBeneficiaryId] = useState('');
  const [formProfileId, setFormProfileId] = useState('');
  const [formIsTemporary, setFormIsTemporary] = useState(false);
  const [formStartDate, setFormStartDate] = useState('');
  const [formEndDate, setFormEndDate] = useState('');
  const [formReason, setFormReason] = useState('');
  const [formPriority, setFormPriority] = useState<'low' | 'normal' | 'high' | 'urgent'>('normal');
  const [formComments, setFormComments] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // ======================== FILTERING & PAGINATION ========================

  // Determinar si el usuario puede aprobar/rechazar/eliminar (solo admin/superadmin)
  const isAdmin = currentUserRole === 'admin' || currentUserRole === 'superadmin';
  
  // Obtener currentUserId desde el email
  const currentUser = users.find(u => u.email === currentUserEmail);
  const currentUserId = currentUser?.uid || '';
  const currentUserName = currentUser?.name || currentUserEmail;

  const filteredRequests = requests.filter(request => {
    const matchesSearch = searchTerm === '' || 
      request.createdByName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.beneficiaryName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.beneficiaryEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      request.profileName.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || request.status === filterStatus;
    const matchesTab = activeTab === 'all' || request.status === activeTab;
    return matchesSearch && matchesStatus && matchesTab;
  });

  const totalPages = Math.ceil(filteredRequests.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedRequests = filteredRequests.slice(startIndex, endIndex);

  // ======================== STATISTICS ========================

  const totalRequests = requests.length;
  const pendingRequests = requests.filter(r => r.status === 'pending').length;
  const approvedRequests = requests.filter(r => r.status === 'approved').length;
  const rejectedRequests = requests.filter(r => r.status === 'rejected').length;
  const urgentRequests = requests.filter(r => r.priority === 'urgent' && r.status === 'pending').length;

  // ======================== HANDLERS ========================

  const handleCreate = async () => {
    if (!formProfileId || !formReason) {
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: 'Por favor completa todos los campos requeridos.' 
      });
      return;
    }

    if (formIsTemporary && (!formStartDate || !formEndDate)) {
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: 'Debes especificar fechas para accesos temporales.' 
      });
      return;
    }
    
    startTransition(async () => {
      try {
        const result = await createAccessRequest({
          beneficiaryId: formBeneficiaryId || undefined, // Si está vacío, será para el usuario actual
          profileId: formProfileId,
          isTemporary: formIsTemporary,
          startDate: formIsTemporary ? formStartDate : undefined,
          endDate: formIsTemporary ? formEndDate : undefined,
          reason: formReason,
          priority: formPriority,
          currentUserEmail,
          currentUserName,
        });
        
        if (result.success) {
          toast({ 
            title: 'Solicitud creada', 
            description: result.message 
          });
          
          const requestsResult = await getAccessRequests(currentUserEmail, currentUserRole);
          if (requestsResult.success && requestsResult.data) {
            setRequests(requestsResult.data as AccessRequest[]);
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
          description: error instanceof Error ? error.message : 'Error al crear solicitud' 
        });
      }
    });
  };

  const handleApprove = async () => {
    if (!selectedRequest) return;
    
    startTransition(async () => {
      try {
        const result = await approveAccessRequest(
          selectedRequest.id,
          currentUserRole,
          currentUserId,
          formComments
        );
        
        if (result.success) {
          toast({ 
            title: 'Solicitud aprobada', 
            description: result.message 
          });
          
          const requestsResult = await getAccessRequests(currentUserEmail, currentUserRole);
          if (requestsResult.success && requestsResult.data) {
            setRequests(requestsResult.data as AccessRequest[]);
          }
          
          setApproveDialogOpen(false);
          setSelectedRequest(null);
          setFormComments('');
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({ 
          variant: 'destructive', 
          title: 'Error', 
          description: error instanceof Error ? error.message : 'Error al aprobar solicitud' 
        });
      }
    });
  };

  const handleReject = async () => {
    if (!selectedRequest || !formComments) {
      toast({ 
        variant: 'destructive', 
        title: 'Error', 
        description: 'Debes proporcionar un motivo de rechazo.' 
      });
      return;
    }
    
    startTransition(async () => {
      try {
        const result = await rejectAccessRequest(
          selectedRequest.id,
          currentUserRole,
          currentUserId,
          formComments
        );
        
        if (result.success) {
          toast({ 
            title: 'Solicitud rechazada', 
            description: result.message 
          });
          
          const requestsResult = await getAccessRequests(currentUserEmail, currentUserRole);
          if (requestsResult.success && requestsResult.data) {
            setRequests(requestsResult.data as AccessRequest[]);
          }
          
          setRejectDialogOpen(false);
          setSelectedRequest(null);
          setFormComments('');
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({ 
          variant: 'destructive', 
          title: 'Error', 
          description: error instanceof Error ? error.message : 'Error al rechazar solicitud' 
        });
      }
    });
  };

  const handleCancel = async () => {
    if (!selectedRequest) return;
    
    startTransition(async () => {
      try {
        const result = await cancelAccessRequest(
          selectedRequest.id,
          currentUserEmail,
          currentUserRole
        );
        
        if (result.success) {
          toast({ 
            title: 'Solicitud cancelada', 
            description: result.message 
          });
          
          const requestsResult = await getAccessRequests(currentUserEmail, currentUserRole);
          if (requestsResult.success && requestsResult.data) {
            setRequests(requestsResult.data as AccessRequest[]);
          }
          
          setCancelDialogOpen(false);
          setSelectedRequest(null);
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({ 
          variant: 'destructive', 
          title: 'Error', 
          description: error instanceof Error ? error.message : 'Error al cancelar solicitud' 
        });
      }
    });
  };

  const handleDelete = async () => {
    if (!selectedRequest) return;
    
    startTransition(async () => {
      try {
        const result = await deleteAccessRequest(selectedRequest.id, currentUserRole);
        
        if (result.success) {
          toast({ 
            title: 'Solicitud eliminada', 
            description: result.message 
          });
          
          setRequests(requests.filter(r => r.id !== selectedRequest.id));
          setDeleteDialogOpen(false);
          setSelectedRequest(null);
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({ 
          variant: 'destructive', 
          title: 'Error', 
          description: error instanceof Error ? error.message : 'Error al eliminar solicitud' 
        });
      }
    });
  };

  const resetForm = () => {
    setFormBeneficiaryId('');
    setFormProfileId('');
    setFormIsTemporary(false);
    setFormStartDate('');
    setFormEndDate('');
    setFormReason('');
    setFormPriority('normal');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'pending': 
        return (
          <Badge variant="warning" appearance="light" className="text-xs">
            <BadgeDot />
            Pendiente
          </Badge>
        );
      case 'approved': 
        return (
          <Badge variant="success" appearance="light" className="text-xs">
            <BadgeDot />
            Aprobada
          </Badge>
        );
      case 'rejected': 
        return (
          <Badge variant="destructive" appearance="light" className="text-xs">
            <BadgeDot />
            Rechazada
          </Badge>
        );
      case 'cancelled': 
        return (
          <Badge variant="secondary" appearance="light" className="text-xs">
            <BadgeDot />
            Cancelada
          </Badge>
        );
      default: 
        return null;
    }
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return (
          <Badge variant="destructive" className="text-xs">
            <KeenIcon icon="information-2" className="text-xs me-1" />
            Urgente
          </Badge>
        );
      case 'high':
        return (
          <Badge variant="warning" className="text-xs">
            Alto
          </Badge>
        );
      case 'normal':
        return (
          <Badge variant="info" appearance="light" className="text-xs">
            Normal
          </Badge>
        );
      case 'low':
        return (
          <Badge variant="secondary" appearance="light" className="text-xs">
            Bajo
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
            <ToolbarTitle>Solicitudes de Acceso</ToolbarTitle>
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
                  <BreadcrumbPage>Solicitudes de Acceso</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button size="sm" onClick={() => setCreateDialogOpen(true)}>
              <KeenIcon icon="plus" className="text-base me-1.5" />
              Nueva Solicitud
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      {/* Statistics Cards */}
      <Container>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
          {/* Total Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-2">
                    Total
                  </p>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">
                    {totalRequests}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20">
                  <KeenIcon icon="document" className="text-2xl text-blue-600 dark:text-blue-400" />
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
                    {pendingRequests}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20">
                  <KeenIcon icon="timer" className="text-2xl text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Approved Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">
                    Aprobadas
                  </p>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-100">
                    {approvedRequests}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                  <KeenIcon icon="check-circle" className="text-2xl text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Rejected Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-2">
                    Rechazadas
                  </p>
                  <p className="text-3xl font-bold text-red-900 dark:text-red-100">
                    {rejectedRequests}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-red-500/10 dark:bg-red-500/20">
                  <KeenIcon icon="cross-circle" className="text-2xl text-red-600 dark:text-red-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Urgent Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700 dark:text-purple-400 mb-2">
                    Urgentes
                  </p>
                  <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">
                    {urgentRequests}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-purple-500/10 dark:bg-purple-500/20">
                  <KeenIcon icon="notification-on" className="text-2xl text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Card with Tabs */}
        <div className="mt-5">
          <Card className="shadow-lg border-0">
            <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-900 dark:to-gray-800/50">
              <div className="flex flex-col gap-4">
                <CardTitle>Lista de Solicitudes</CardTitle>
                
                {/* Tabs */}
                <Tabs value={activeTab} onValueChange={setActiveTab}>
                  <TabsList>
                    <TabsTrigger value="all">
                      Todas ({totalRequests})
                    </TabsTrigger>
                    <TabsTrigger value="pending">
                      Pendientes ({pendingRequests})
                    </TabsTrigger>
                    <TabsTrigger value="approved">
                      Aprobadas ({approvedRequests})
                    </TabsTrigger>
                    <TabsTrigger value="rejected">
                      Rechazadas ({rejectedRequests})
                    </TabsTrigger>
                  </TabsList>
                </Tabs>

                {/* Filters */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative w-[300px]">
                    <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                      <KeenIcon icon="magnifier" className="text-muted-foreground text-base" />
                    </div>
                    <Input
                      type="text"
                      placeholder="Buscar solicitudes..."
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
              {paginatedRequests.length === 0 ? (
                <div className="p-12 text-center">
                  <div className="flex justify-center mb-4">
                    <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-full">
                      <KeenIcon icon="document" className="text-4xl text-gray-400" />
                    </div>
                  </div>
                  <p className="text-lg font-medium text-gray-600 dark:text-gray-400">
                    {searchTerm ? 'No se encontraron solicitudes' : 'No hay solicitudes registradas'}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                    {searchTerm ? 'Intenta con otros términos de búsqueda' : 'Crea tu primera solicitud para comenzar'}
                  </p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100 dark:divide-gray-800">
                  {paginatedRequests.map((request) => (
                    <div 
                      key={request.id} 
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
                                  {request.beneficiaryName}
                                </p>
                                {getStatusBadge(request.status)}
                                {getPriorityBadge(request.priority)}
                                {request.isTemporary && (
                                  <Badge variant="info" appearance="light" className="text-xs">
                                    <KeenIcon icon="time" className="text-xs me-1" />
                                    Temporal
                                  </Badge>
                                )}
                              </div>
                              <p className="text-sm text-gray-500 dark:text-gray-400">
                                {request.beneficiaryEmail}
                              </p>
                            </div>
                          </div>

                          <div className="pl-13 space-y-2">
                            {request.createdBy !== request.beneficiaryEmail && (
                              <div className="text-xs text-gray-600 dark:text-gray-400 bg-gray-50 dark:bg-gray-800 px-3 py-1.5 rounded">
                                <KeenIcon icon="user" className="text-xs me-1" />
                                Solicitado por: <strong>{request.createdByName}</strong>
                              </div>
                            )}
                            
                            <div className="flex items-center gap-2">
                              <Badge variant="info" appearance="light" className="text-xs">
                                <KeenIcon icon="shield" className="text-xs me-1" />
                                {request.profileName}
                              </Badge>
                              <code className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded text-gray-600 dark:text-gray-400">
                                {request.profileCode}
                              </code>
                            </div>

                            <div className="flex items-center gap-4 text-xs text-gray-600 dark:text-gray-400">
                              <div className="flex items-center gap-1.5">
                                <KeenIcon icon="calendar" className="text-sm" />
                                <span>
                                  Solicitado: <strong>{new Date(request.createdAt).toLocaleDateString('es')}</strong>
                                </span>
                              </div>
                              {request.isTemporary && request.endDate && (
                                <div className="flex items-center gap-1.5">
                                  <KeenIcon icon="calendar-tick" className="text-sm" />
                                  <span>
                                    Hasta: <strong>{new Date(request.endDate).toLocaleDateString('es')}</strong>
                                  </span>
                                </div>
                              )}
                            </div>

                            {request.reason && (
                              <div className="flex items-start gap-1.5 text-xs text-gray-600 dark:text-gray-400">
                                <KeenIcon icon="message-text" className="text-sm mt-0.5" />
                                <span className="italic line-clamp-2">{request.reason}</span>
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
                              setSelectedRequest(request); 
                              setViewDialogOpen(true); 
                            }} 
                            title="Ver detalles"
                          >
                            <KeenIcon icon="eye" className="text-lg text-gray-600 dark:text-gray-400" />
                          </Button>

                          {request.status === 'pending' && isAdmin && (
                            <>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="size-9 p-0 hover:bg-green-50 dark:hover:bg-green-950/20" 
                                onClick={() => { 
                                  setSelectedRequest(request); 
                                  setFormComments(''); 
                                  setApproveDialogOpen(true); 
                                }} 
                                title="Aprobar"
                              >
                                <KeenIcon icon="check" className="text-lg text-green-600 dark:text-green-400" />
                              </Button>
                              <Button 
                                variant="ghost" 
                                size="sm" 
                                className="size-9 p-0 hover:bg-red-50 dark:hover:bg-red-950/20" 
                                onClick={() => { 
                                  setSelectedRequest(request); 
                                  setFormComments(''); 
                                  setRejectDialogOpen(true); 
                                }} 
                                title="Rechazar"
                              >
                                <KeenIcon icon="cross" className="text-lg text-red-600 dark:text-red-400" />
                              </Button>
                            </>
                          )}
                          
                          {request.status === 'pending' && !isAdmin && request.createdBy === currentUserEmail && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="size-9 p-0 hover:bg-amber-50 dark:hover:bg-amber-950/20" 
                              onClick={() => { 
                                setSelectedRequest(request); 
                                setCancelDialogOpen(true); 
                              }} 
                              title="Cancelar"
                            >
                              <KeenIcon icon="message-minus" className="text-lg text-amber-600 dark:text-amber-400" />
                            </Button>
                          )}

                          {(request.status === 'rejected' || request.status === 'cancelled') && isAdmin && (
                            <Button 
                              variant="ghost" 
                              size="sm" 
                              className="size-9 p-0 hover:bg-red-50 dark:hover:bg-red-950/20" 
                              onClick={() => { 
                                setSelectedRequest(request); 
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
            {filteredRequests.length > 0 && (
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
                      {startIndex + 1}-{Math.min(endIndex, filteredRequests.length)} de {filteredRequests.length}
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
            <DialogTitle>Nueva Solicitud de Acceso</DialogTitle>
            <DialogDescription>
              Solicita permisos adicionales temporales o permanentes
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label>Usuario Beneficiario</Label>
              <Select value={formBeneficiaryId} onValueChange={setFormBeneficiaryId}>
                <SelectTrigger>
                  <SelectValue placeholder="Para mí mismo" />
                </SelectTrigger>
                <SelectContent>
                  {users.filter(u => u.email !== currentUserEmail).map(user => (
                    <SelectItem key={user.uid} value={user.uid}>
                      {user.name} ({user.email})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">
                Deja vacío para solicitar acceso para ti. Selecciona un usuario para crear la solicitud en su nombre.
              </p>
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

            <div className="grid gap-2">
              <Label>Prioridad</Label>
              <Select 
                value={formPriority} 
                onValueChange={(value: any) => setFormPriority(value)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Baja</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                  <SelectItem value="urgent">Urgente</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="isTemporary"
                checked={formIsTemporary}
                onChange={(e) => setFormIsTemporary(e.target.checked)}
                className="size-4 rounded border-gray-300"
              />
              <Label htmlFor="isTemporary" className="cursor-pointer">
                Acceso temporal (con fecha de expiración)
              </Label>
            </div>

            {formIsTemporary && (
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
            )}

            <div className="grid gap-2">
              <Label>
                Justificación <span className="text-destructive">*</span>
              </Label>
              <Textarea 
                placeholder="Explica por qué necesitas este acceso..." 
                value={formReason} 
                onChange={(e) => setFormReason(e.target.value)} 
                rows={4} 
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
              {isPending ? 'Creando...' : 'Crear Solicitud'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve Dialog */}
      <Dialog open={approveDialogOpen} onOpenChange={setApproveDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Aprobar Solicitud</DialogTitle>
            <DialogDescription>
              Esta acción otorgará el acceso solicitado
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4 py-4">
              <div className="p-4 bg-green-50 dark:bg-green-950/30 rounded-lg">
                <p className="text-sm font-medium text-green-900 dark:text-green-100">
                  {selectedRequest.beneficiaryName}
                </p>
                <p className="text-xs text-green-700 dark:text-green-300">
                  {selectedRequest.profileName}
                </p>
              </div>
              <div className="grid gap-2">
                <Label>Comentarios (opcional)</Label>
                <Textarea 
                  placeholder="Observaciones sobre la aprobación..." 
                  value={formComments} 
                  onChange={(e) => setFormComments(e.target.value)} 
                  rows={3} 
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => { 
                setApproveDialogOpen(false); 
                setFormComments(''); 
              }}
            >
              Cancelar
            </Button>
            <Button onClick={handleApprove} disabled={isPending}>
              {isPending ? 'Aprobando...' : 'Aprobar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reject Dialog */}
      <Dialog open={rejectDialogOpen} onOpenChange={setRejectDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Rechazar Solicitud</DialogTitle>
            <DialogDescription>
              Proporciona un motivo claro del rechazo
            </DialogDescription>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4 py-4">
              <div className="p-4 bg-red-50 dark:bg-red-950/30 rounded-lg">
                <p className="text-sm font-medium text-red-900 dark:text-red-100">
                  {selectedRequest.beneficiaryName}
                </p>
                <p className="text-xs text-red-700 dark:text-red-300">
                  {selectedRequest.profileName}
                </p>
              </div>
              <div className="grid gap-2">
                <Label>
                  Motivo del Rechazo <span className="text-destructive">*</span>
                </Label>
                <Textarea 
                  placeholder="Explica por qué se rechaza esta solicitud..." 
                  value={formComments} 
                  onChange={(e) => setFormComments(e.target.value)} 
                  rows={3} 
                />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button 
              variant="outline" 
              onClick={() => { 
                setRejectDialogOpen(false); 
                setFormComments(''); 
              }}
            >
              Cancelar
            </Button>
            <Button variant="destructive" onClick={handleReject} disabled={isPending}>
              {isPending ? 'Rechazando...' : 'Rechazar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cancel Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <KeenIcon icon="information-2" className="text-xl text-warning" />
              ¿Cancelar solicitud?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción marcará la solicitud como cancelada. Podrás crear una nueva solicitud más tarde.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>No, mantener</AlertDialogCancel>
            <AlertDialogAction onClick={handleCancel} disabled={isPending}>
              {isPending ? 'Cancelando...' : 'Sí, cancelar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <KeenIcon icon="information-2" className="text-xl text-warning" />
              ¿Eliminar solicitud?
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
            <DialogTitle>Detalles de la Solicitud</DialogTitle>
          </DialogHeader>
          {selectedRequest && (
            <div className="space-y-4">
              <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <div className="flex items-center gap-3 mb-3">
                  <div className="size-12 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white shadow-lg">
                    <KeenIcon icon="profile-circle" className="text-2xl" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                      {selectedRequest.beneficiaryName}
                    </h3>
                    <p className="text-sm text-gray-500 dark:text-gray-400">
                      {selectedRequest.beneficiaryEmail}
                    </p>
                  </div>
                </div>
                
                {selectedRequest.createdBy !== selectedRequest.beneficiaryEmail && (
                  <div className="mb-3 p-2 bg-blue-50 dark:bg-blue-950/30 rounded border border-blue-200 dark:border-blue-800">
                    <p className="text-xs text-blue-700 dark:text-blue-400">
                      <KeenIcon icon="user" className="text-xs me-1" />
                      Solicitado por: <strong>{selectedRequest.createdByName}</strong>
                    </p>
                  </div>
                )}
                
                <div className="flex items-center gap-2">
                  {getStatusBadge(selectedRequest.status)}
                  {getPriorityBadge(selectedRequest.priority)}
                  {selectedRequest.isTemporary && (
                    <Badge variant="info" appearance="light">
                      <KeenIcon icon="time" className="text-xs me-1" />
                      Temporal
                    </Badge>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg">
                  <p className="text-xs text-blue-700 dark:text-blue-400 mb-1">Perfil Solicitado</p>
                  <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">
                    {selectedRequest.profileName}
                  </p>
                  <code className="text-xs text-blue-600 dark:text-blue-300">
                    {selectedRequest.profileCode}
                  </code>
                </div>
                <div className="p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg">
                  <p className="text-xs text-purple-700 dark:text-purple-400 mb-1">Fecha de Solicitud</p>
                  <p className="text-sm font-semibold text-purple-900 dark:text-purple-100">
                    {new Date(selectedRequest.createdAt).toLocaleString('es')}
                  </p>
                </div>
                {selectedRequest.isTemporary && (
                  <>
                    <div className="p-3 bg-green-50 dark:bg-green-950/30 rounded-lg">
                      <p className="text-xs text-green-700 dark:text-green-400 mb-1">Inicio</p>
                      <p className="text-sm font-semibold text-green-900 dark:text-green-100">
                        {selectedRequest.startDate 
                          ? new Date(selectedRequest.startDate).toLocaleString('es')
                          : 'No especificado'}
                      </p>
                    </div>
                    <div className="p-3 bg-amber-50 dark:bg-amber-950/30 rounded-lg">
                      <p className="text-xs text-amber-700 dark:text-amber-400 mb-1">Fin</p>
                      <p className="text-sm font-semibold text-amber-900 dark:text-amber-100">
                        {selectedRequest.endDate
                          ? new Date(selectedRequest.endDate).toLocaleString('es')
                          : 'No especificado'}
                      </p>
                    </div>
                  </>
                )}
              </div>

              <div className="p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <p className="text-xs font-medium text-gray-700 dark:text-gray-300 mb-2">
                  Justificación
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 italic">
                  {selectedRequest.reason}
                </p>
              </div>

              {selectedRequest.reviewedByName && (
                <div className="p-4 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
                  <div className="flex items-center gap-2 mb-2">
                    <KeenIcon icon="check-circle" className="text-lg text-blue-600 dark:text-blue-400" />
                    <p className="text-sm font-semibold text-blue-900 dark:text-blue-100">
                      Revisada por {selectedRequest.reviewedByName}
                    </p>
                  </div>
                  <p className="text-xs text-blue-700 dark:text-blue-300 mb-1">
                    Revisado el {selectedRequest.reviewedAt 
                      ? new Date(selectedRequest.reviewedAt).toLocaleString('es')
                      : 'Fecha desconocida'}
                  </p>
                  {selectedRequest.reviewComments && (
                    <p className="text-sm text-blue-600 dark:text-blue-400 italic mt-2">
                      Comentarios: {selectedRequest.reviewComments}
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
