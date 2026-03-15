/**
 * Cliente de Perfiles de Acceso
 * Lista y gestión de perfiles (grupos de permisos)
 */

'use client';

import { useState, useTransition } from 'react';
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent,
} from '@/components/ui/card';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar';
import { Badge, BadgeDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { KeenIcon } from '@/components/keenicons';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ProfileDialog } from './profile-dialog';
import { getAccessProfiles, deleteAccessProfile, getProfilePermissionsDetail } from '@/app/actions/access-control-actions';
import { 
  exportAccessProfilesCSV, 
  exportAccessProfilesExcel, 
  exportAccessProfilesPDF,
  exportSingleProfileCSV,
  exportSingleProfileExcel,
  exportSingleProfilePDF,
  type PermissionDetail
} from '@/lib/export-utils';
import { useToast } from '@/hooks/use-toast';
import { useRouter } from 'next/navigation';

interface AccessProfile {
  id: string;
  name: string;
  description: string;
  code: string;
  systemId: string;
  permissions: string[];
  permissionsCount: number;
  isActive: boolean;
  isPrivileged: boolean;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

interface AccessProfilesClientProps {
  initialProfiles: AccessProfile[];
}

export function AccessProfilesClient({ initialProfiles }: AccessProfilesClientProps) {
  const router = useRouter();
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  
  const [profiles, setProfiles] = useState<AccessProfile[]>(initialProfiles);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<AccessProfile | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [profileToDelete, setProfileToDelete] = useState<string | null>(null);
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewingProfile, setViewingProfile] = useState<AccessProfile | null>(null);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('');
  const [exportProfileId, setExportProfileId] = useState('all');
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const handleExport = async () => {
    if (!exportFormat) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Por favor selecciona un formato de exportación.',
      });
      return;
    }

    // Exportar todos los perfiles
    if (exportProfileId === 'all') {
      if (exportFormat === 'csv') {
        exportAccessProfilesCSV(profiles);
        toast({ title: 'Exportado a CSV', description: 'Todos los perfiles se han exportado exitosamente.' });
      } else if (exportFormat === 'excel') {
        exportAccessProfilesExcel(profiles);
        toast({ title: 'Exportado a Excel', description: 'Todos los perfiles se han exportado exitosamente.' });
      } else if (exportFormat === 'pdf') {
        exportAccessProfilesPDF(profiles);
        toast({ title: 'Exportado a PDF', description: 'Todos los perfiles se han exportado exitosamente.' });
      }
      
      setExportDialogOpen(false);
      setExportFormat('');
      setExportProfileId('all');
    } else {
      // Exportar perfil específico con permisos
      const selectedProfile = profiles.find(p => p.id === exportProfileId);
      if (!selectedProfile) return;

      startTransition(async () => {
        try {
          // Obtener los permisos detallados del perfil
          const result = await getProfilePermissionsDetail(selectedProfile.id);
          
          if (!result.success || !result.data) {
            throw new Error(result.error || 'No se pudieron obtener los permisos');
          }

          const permissions: PermissionDetail[] = result.data;

          // Exportar según el formato
          if (exportFormat === 'csv') {
            exportSingleProfileCSV(selectedProfile, permissions);
            toast({ 
              title: 'Exportado a CSV', 
              description: `Perfil "${selectedProfile.name}" con ${permissions.length} permisos exportado.` 
            });
          } else if (exportFormat === 'excel') {
            exportSingleProfileExcel(selectedProfile, permissions);
            toast({ 
              title: 'Exportado a Excel', 
              description: `Perfil "${selectedProfile.name}" con ${permissions.length} permisos exportado.` 
            });
          } else if (exportFormat === 'pdf') {
            exportSingleProfilePDF(selectedProfile, permissions);
            toast({ 
              title: 'Exportado a PDF', 
              description: `Perfil "${selectedProfile.name}" con ${permissions.length} permisos exportado.` 
            });
          }

          setExportDialogOpen(false);
          setExportFormat('');
          setExportProfileId('all');
        } catch (error) {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: error instanceof Error ? error.message : 'Error al exportar perfil',
          });
        }
      });
    }
  };

  const handleDelete = async () => {
    if (!profileToDelete) return;

    startTransition(async () => {
      try {
        const result = await deleteAccessProfile(profileToDelete);
        
        if (result.success) {
          toast({
            title: 'Perfil eliminado',
            description: result.message,
          });
          
          // Actualizar estado local
          setProfiles(profiles.filter(p => p.id !== profileToDelete));
          setDeleteDialogOpen(false);
          setProfileToDelete(null);
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Error al eliminar perfil',
        });
      }
    });
  };

  const openEditDialog = (profile: AccessProfile) => {
    setEditingProfile(profile);
    setDialogOpen(true);
  };

  const openDeleteDialog = (profileId: string) => {
    setProfileToDelete(profileId);
    setDeleteDialogOpen(true);
  };

  const openViewDialog = (profile: AccessProfile) => {
    setViewingProfile(profile);
    setViewDialogOpen(true);
  };

  const handleDialogSuccess = async () => {
    setDialogOpen(false);
    setEditingProfile(null);
    
    // Recargar los perfiles desde el servidor
    startTransition(async () => {
      const result = await getAccessProfiles();
      if (result.success && result.data) {
        setProfiles(result.data);
      }
    });
  };

  // Paginación
  const totalPages = Math.ceil(profiles.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedProfiles = profiles.slice(startIndex, endIndex);

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Perfiles de Acceso</ToolbarTitle>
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
                  <BreadcrumbPage>Perfiles de Acceso</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" size="sm" onClick={() => setExportDialogOpen(true)}>
              <KeenIcon icon="exit-up" className="text-base me-2" />
              Exportar
            </Button>
            <Button size="sm" onClick={() => setDialogOpen(true)}>
              <KeenIcon icon="plus" className="text-base me-1.5" />
              Nuevo Perfil
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      {/* Statistics Cards */}
      <Container>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-5">
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-2">Total Perfiles</p>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{profiles.length}</p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20">
                  <KeenIcon icon="profile-circle" className="text-2xl text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">Activos</p>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-100">{profiles.filter(p => p.isActive).length}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="h-1.5 w-16 bg-green-200 dark:bg-green-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-green-600 dark:bg-green-400 rounded-full transition-all"
                        style={{ width: `${profiles.length > 0 ? (profiles.filter(p => p.isActive).length / profiles.length) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-green-700 dark:text-green-400">
                      {profiles.length > 0 ? Math.round((profiles.filter(p => p.isActive).length / profiles.length) * 100) : 0}%
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                  <KeenIcon icon="shield-tick" className="text-2xl text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-2">Privilegiados</p>
                  <p className="text-3xl font-bold text-amber-900 dark:text-amber-100">{profiles.filter(p => p.isPrivileged).length}</p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20">
                  <KeenIcon icon="lock" className="text-2xl text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-cyan-50 to-teal-50 dark:from-cyan-950/30 dark:to-teal-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-cyan-700 dark:text-cyan-400 mb-2">Por Defecto</p>
                  <p className="text-3xl font-bold text-cyan-900 dark:text-cyan-100">{profiles.filter(p => p.isDefault).length}</p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-cyan-500/10 dark:bg-cyan-500/20">
                  <KeenIcon icon="star" className="text-2xl text-cyan-600 dark:text-cyan-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700 dark:text-purple-400 mb-2">Total Permisos</p>
                  <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{profiles.reduce((sum, p) => sum + p.permissionsCount, 0)}</p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-purple-500/10 dark:bg-purple-500/20">
                  <KeenIcon icon="shield" className="text-2xl text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Profiles List */}
        <div className="mt-5">
        <Card className="shadow-lg border-0">
          <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-900 dark:to-gray-800/50">
            <CardTitle>Lista de Perfiles</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {paginatedProfiles.length === 0 ? (
              <div className="p-12 text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-full">
                    <KeenIcon icon="profile-circle" className="text-4xl text-gray-400" />
                  </div>
                </div>
                <p className="text-lg font-medium text-gray-600 dark:text-gray-400">
                  No hay perfiles registrados
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                  Crea tu primer perfil para comenzar
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {paginatedProfiles.map((profile) => (
                  <div key={profile.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          <div className="size-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm shadow-lg">
                            <KeenIcon 
                              icon={profile.isPrivileged ? "lock" : "profile-user"} 
                              className="text-xl text-white" 
                            />
                          </div>
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-gray-900 dark:text-gray-100">
                              {profile.name}
                            </p>
                            {profile.isDefault && (
                              <Badge variant="info" appearance="light" className="text-xs">
                                <KeenIcon icon="star" className="text-xs me-1" />
                                Por Defecto
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{profile.description}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <code className="text-xs bg-gray-100 dark:bg-gray-800 px-2 py-0.5 rounded font-mono text-gray-600 dark:text-gray-400">
                              {profile.code}
                            </code>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <p className="text-base font-bold text-gray-900 dark:text-gray-100">
                            {profile.permissionsCount}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Permisos</p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <div className="flex items-center gap-2">
                            {profile.isActive ? (
                              <Badge variant="success" appearance="light" className="text-xs">
                                <BadgeDot />
                                Activo
                              </Badge>
                            ) : (
                              <Badge variant="secondary" className="text-xs">
                                <BadgeDot />
                                Inactivo
                              </Badge>
                            )}
                            {profile.isPrivileged && (
                              <Badge variant="warning" appearance="light" className="text-xs">
                                <KeenIcon icon="shield-tick" className="text-xs me-1" />
                                Privilegiado
                              </Badge>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="size-9 p-0 hover:bg-blue-50 dark:hover:bg-blue-950/20"
                            title="Ver detalles"
                            onClick={() => openViewDialog(profile)}
                          >
                            <KeenIcon icon="eye" className="text-lg text-gray-600 dark:text-gray-400" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="size-9 p-0 hover:bg-amber-50 dark:hover:bg-amber-950/20"
                            onClick={() => openEditDialog(profile)}
                            title="Editar"
                          >
                            <KeenIcon icon="notepad-edit" className="text-lg text-gray-600 dark:text-gray-400" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="size-9 p-0 hover:bg-red-50 dark:hover:bg-red-950/20"
                            onClick={() => openDeleteDialog(profile.id)}
                            title="Eliminar"
                            disabled={profile.code === 'superadmin'}
                          >
                            <KeenIcon icon="trash" className="text-lg text-red-600 dark:text-red-400" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
          
          {/* Paginación */}
          {profiles.length > 0 && (
            <div className="border-t border-gray-200 dark:border-gray-800 px-5 py-3.5 bg-gray-50/50 dark:bg-gray-900/20">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                {/* Items per page selector */}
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

                {/* Pagination info and controls */}
                <div className="flex items-center gap-3">
                  <span className="text-sm text-muted-foreground">
                    {startIndex + 1}-{Math.min(endIndex, profiles.length)} de {profiles.length}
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
                    
                    {/* Page numbers */}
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

      {/* Diálogo de Crear/Editar */}
      <ProfileDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingProfile(null);
        }}
        profile={editingProfile}
        onSuccess={handleDialogSuccess}
      />

      {/* Diálogo de Confirmación de Eliminación */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <KeenIcon icon="information-2" className="text-xl text-warning" />
              ¿Eliminar perfil?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción no se puede deshacer. El perfil será eliminado permanentemente.
              Los usuarios que tengan este perfil asignado perderán estos permisos.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4">
            <Label htmlFor="confirm-password" className="text-sm font-medium">
              Confirma tu contraseña para continuar
            </Label>
            <Input
              id="confirm-password"
              type="password"
              placeholder="Ingresa tu contraseña"
              className="mt-2"
              autoComplete="current-password"
            />
          </div>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleDelete();
              }}
              disabled={isPending}
              className="bg-danger hover:bg-danger/90"
            >
              {isPending ? 'Eliminando...' : 'Eliminar Perfil'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Diálogo de Vista de Detalles */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeenIcon icon="profile-circle" className="text-xl text-primary" />
              Detalles del Perfil
            </DialogTitle>
            <DialogDescription>
              Información completa del perfil de acceso
            </DialogDescription>
          </DialogHeader>

          {viewingProfile && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Nombre</Label>
                  <p className="text-sm font-medium mt-1">{viewingProfile.name}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Código</Label>
                  <p className="text-sm font-mono mt-1">{viewingProfile.code}</p>
                </div>
              </div>

              <div>
                <Label className="text-xs text-muted-foreground">Descripción</Label>
                <p className="text-sm mt-1">{viewingProfile.description || 'Sin descripción'}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Sistema</Label>
                  <p className="text-sm mt-1">{viewingProfile.systemId === 'accessmatrix' ? 'Access Matrix' : viewingProfile.systemId}</p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Permisos</Label>
                  <p className="text-sm font-semibold mt-1">{viewingProfile.permissionsCount} permisos</p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-3 border-t">
                <div className="flex items-center gap-2">
                  {viewingProfile.isActive ? (
                    <Badge className="bg-success-light text-success border-success">
                      <KeenIcon icon="check-circle" className="text-xs me-1" />
                      Activo
                    </Badge>
                  ) : (
                    <Badge variant="outline">
                      <KeenIcon icon="cross-circle" className="text-xs me-1" />
                      Inactivo
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {viewingProfile.isPrivileged && (
                    <Badge className="bg-warning-light text-warning border-warning">
                      <KeenIcon icon="shield-tick" className="text-xs me-1" />
                      Privilegiado
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {viewingProfile.isDefault && (
                    <Badge className="bg-info-light text-info border-info">
                      <KeenIcon icon="star" className="text-xs me-1" />
                      Por Defecto
                    </Badge>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-3 border-t">
                <div>
                  <Label className="text-xs text-muted-foreground">Fecha de Creación</Label>
                  <p className="text-sm mt-1">
                    {new Date(viewingProfile.createdAt).toLocaleString('es-ES')}
                  </p>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Última Actualización</Label>
                  <p className="text-sm mt-1">
                    {new Date(viewingProfile.updatedAt).toLocaleString('es-ES')}
                  </p>
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setViewDialogOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diálogo de Opciones de Exportación */}
      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Exportar Perfiles</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="export-profile-select">
                Seleccionar Perfil
              </Label>
              <Select value={exportProfileId} onValueChange={setExportProfileId}>
                <SelectTrigger id="export-profile-select">
                  <SelectValue placeholder="Seleccionar perfil" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los Perfiles</SelectItem>
                  {profiles.map(profile => (
                    <SelectItem key={profile.id} value={profile.id}>
                      {profile.name} ({profile.permissionsCount} permisos)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {exportProfileId !== 'all' && (
                <p className="text-xs text-muted-foreground mt-1">
                  Se exportará el perfil con todos sus permisos detallados
                </p>
              )}
            </div>
            <div className="grid gap-2">
              <Label htmlFor="export-format-select">
                Seleccionar Formato: <span className="text-destructive">*</span>
              </Label>
              <Select value={exportFormat} onValueChange={setExportFormat}>
                <SelectTrigger id="export-format-select">
                  <SelectValue placeholder="Seleccionar un formato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">CSV</SelectItem>
                  <SelectItem value="excel">Excel</SelectItem>
                  <SelectItem value="pdf">PDF</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setExportDialogOpen(false);
              setExportFormat('');
              setExportProfileId('all');
            }}>
              Cancelar
            </Button>
            <Button onClick={handleExport} disabled={isPending}>
              {isPending ? 'Exportando...' : 'Exportar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
