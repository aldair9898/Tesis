/**
 * Cliente de Asignar Permisos - Metronic Design
 * Gestión de asignación de perfiles de acceso a usuarios
 */

'use client';

import { useState, useTransition } from 'react';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge, BadgeDot } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import {
  assignProfileToUser,
  unassignProfileFromUser,
  getUsersWithProfiles,
} from '@/app/actions/access-control-actions';

// ======================== INTERFACES ========================

interface AssignedProfile {
  id: string;
  name: string;
  code: string;
  isPrivileged: boolean;
  permissionsCount: number;
}

interface UserWithProfiles {
  id: string;
  name: string;
  email: string;
  avatar: string | null;
  status: string;
  roleId: string;
  roleName: string;
  assignedProfiles: AssignedProfile[];
  profilesCount: number;
  totalPermissions: number;
  createdAt: string;
  isActive: boolean;
}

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
}

interface AssignPermissionsClientProps {
  initialUsers: UserWithProfiles[];
  initialProfiles: AccessProfile[];
}

// ======================== COMPONENT ========================

export function AssignPermissionsClient({
  initialUsers,
  initialProfiles,
}: AssignPermissionsClientProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  // ======================== STATE ========================
  
  const [users, setUsers] = useState<UserWithProfiles[]>(initialUsers);
  const [profiles] = useState<AccessProfile[]>(initialProfiles);
  
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [unassignDialogOpen, setUnassignDialogOpen] = useState(false);
  const [selectedUserId, setSelectedUserId] = useState<string>('');
  const [selectedProfileId, setSelectedProfileId] = useState<string>('');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [viewingUser, setViewingUser] = useState<UserWithProfiles | null>(null);
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // ======================== COMPUTED VALUES ========================
  
  // Filtrar usuarios
  const filteredUsers = users.filter(user => {
    const matchesSearch = searchTerm === '' || 
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.roleName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = filterStatus === 'all' || 
      (filterStatus === 'active' && user.isActive) ||
      (filterStatus === 'inactive' && !user.isActive);
    
    return matchesSearch && matchesStatus;
  });

  // Paginación
  const totalPages = Math.ceil(filteredUsers.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedUsers = filteredUsers.slice(startIndex, endIndex);

  // ======================== STATS ========================
  
  const totalUsers = users.length;
  const usersWithProfiles = users.filter(u => u.profilesCount > 0).length;
  const activeUsers = users.filter(u => u.isActive).length;
  const totalAssignments = users.reduce((sum, u) => sum + u.profilesCount, 0);

  // ======================== HANDLERS ========================
  
  const handleAssignProfile = async () => {
    if (!selectedUserId || !selectedProfileId) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Por favor selecciona un usuario y un perfil.',
      });
      return;
    }

    startTransition(async () => {
      try {
        const result = await assignProfileToUser(selectedUserId, selectedProfileId);
        
        if (result.success) {
          toast({
            title: 'Perfil asignado',
            description: result.message,
          });
          
          // Recargar usuarios
          const usersResult = await getUsersWithProfiles();
          if (usersResult.success && usersResult.data) {
            setUsers(usersResult.data as UserWithProfiles[]);
          }
          
          setAssignDialogOpen(false);
          setSelectedUserId('');
          setSelectedProfileId('');
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error instanceof Error ? error.message : 'Error al asignar perfil',
        });
      }
    });
  };

  const handleUnassignProfile = async () => {
    if (!selectedUserId || !selectedProfileId) return;

    startTransition(async () => {
      try {
        const result = await unassignProfileFromUser(selectedUserId, selectedProfileId);
        
        if (result.success) {
          toast({
            title: 'Perfil desasignado',
            description: result.message,
          });
          
          // Recargar usuarios
          const usersResult = await getUsersWithProfiles();
          if (usersResult.success && usersResult.data) {
            setUsers(usersResult.data as UserWithProfiles[]);
          }
          
          setUnassignDialogOpen(false);
          setSelectedUserId('');
          setSelectedProfileId('');
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error instanceof Error ? error.message : 'Error al desasignar perfil',
        });
      }
    });
  };

  const openAssignDialog = (userId: string) => {
    setSelectedUserId(userId);
    setSelectedProfileId('');
    setAssignDialogOpen(true);
  };

  const openUnassignDialog = (userId: string, profileId: string) => {
    setSelectedUserId(userId);
    setSelectedProfileId(profileId);
    setUnassignDialogOpen(true);
  };

  const openViewDialog = (user: UserWithProfiles) => {
    setViewingUser(user);
    setViewDialogOpen(true);
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .substring(0, 2);
  };

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Asignar Permisos</ToolbarTitle>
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
                  <BreadcrumbPage>Asignar Permisos</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      {/* Statistics Cards */}
      <Container>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-2">Total Usuarios</p>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{totalUsers}</p>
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
                  <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">Con Perfiles</p>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-100">{usersWithProfiles}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="h-1.5 w-16 bg-green-200 dark:bg-green-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-green-600 dark:bg-green-400 rounded-full transition-all"
                        style={{ width: `${totalUsers > 0 ? (usersWithProfiles / totalUsers) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-green-700 dark:text-green-400">
                      {totalUsers > 0 ? Math.round((usersWithProfiles / totalUsers) * 100) : 0}%
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                  <KeenIcon icon="shield-tick" className="text-2xl text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-cyan-50 to-teal-50 dark:from-cyan-950/30 dark:to-teal-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-cyan-700 dark:text-cyan-400 mb-2">Usuarios Activos</p>
                  <p className="text-3xl font-bold text-cyan-900 dark:text-cyan-100">{activeUsers}</p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-cyan-500/10 dark:bg-cyan-500/20">
                  <KeenIcon icon="verify" className="text-2xl text-cyan-600 dark:text-cyan-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700 dark:text-purple-400 mb-2">Asignaciones</p>
                  <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{totalAssignments}</p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-purple-500/10 dark:bg-purple-500/20">
                  <KeenIcon icon="setting-3" className="text-2xl text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Users List */}
        <div className="mt-5">
        <Card className="shadow-lg border-0">
          <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-900 dark:to-gray-800/50">
            <div className="flex flex-col gap-4">
              <CardTitle>Lista de Usuarios</CardTitle>
              <div className="flex flex-wrap items-center gap-3">
                {/* Status Filter */}
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[200px] h-10">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los Estados</SelectItem>
                    <SelectItem value="active">Activos</SelectItem>
                    <SelectItem value="inactive">Inactivos</SelectItem>
                  </SelectContent>
                </Select>

                {/* Search */}
                <div className="relative w-[300px]">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <KeenIcon
                      icon="magnifier"
                      className="text-muted-foreground text-base"
                    />
                  </div>
                  <Input
                    type="text"
                    placeholder="Buscar usuarios..."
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
            {paginatedUsers.length === 0 ? (
              <div className="p-12 text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-full">
                    <KeenIcon icon="profile-circle" className="text-4xl text-gray-400" />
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
                {paginatedUsers.map((user) => (
                  <div key={user.id} className="p-4 hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="relative">
                          {user.avatar ? (
                            <img 
                              src={user.avatar} 
                              alt={user.name}
                              className="size-10 rounded-full object-cover shadow-lg"
                            />
                          ) : (
                            <div className="size-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm shadow-lg">
                              {getInitials(user.name)}
                            </div>
                          )}
                          {user.isActive && (
                            <div className="absolute -bottom-0.5 -right-0.5 size-3 bg-green-500 border-2 border-white dark:border-gray-800 rounded-full" />
                          )}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <p className="font-semibold text-gray-900 dark:text-gray-100">
                              {user.name}
                            </p>
                            {user.isActive ? (
                              <Badge variant="success" appearance="light" className="text-xs">
                                <BadgeDot />Activo
                              </Badge>
                            ) : (
                              <Badge variant="secondary" appearance="light" className="text-xs">
                                <BadgeDot />Inactivo
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-500 dark:text-gray-400">{user.email}</p>
                          <div className="flex items-center gap-3 mt-1">
                            <Badge variant="secondary" appearance="light" className="text-xs">
                              <KeenIcon icon="user" className="text-xs me-1" />
                              {user.roleName}
                            </Badge>
                            {user.profilesCount > 0 && (
                              <Badge variant="info" appearance="light" className="text-xs">
                                <KeenIcon icon="shield" className="text-xs me-1" />
                                {user.profilesCount} {user.profilesCount === 1 ? 'Perfil' : 'Perfiles'}
                              </Badge>
                            )}
                            {user.totalPermissions > 0 && (
                              <Badge variant="success" appearance="light" className="text-xs">
                                <KeenIcon icon="key" className="text-xs me-1" />
                                {user.totalPermissions} Permisos
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="size-9 p-0 hover:bg-blue-50 dark:hover:bg-blue-950/20"
                          onClick={() => openViewDialog(user)}
                          title="Ver detalles"
                        >
                          <KeenIcon icon="eye" className="text-lg text-gray-600 dark:text-gray-400" />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="size-9 p-0 hover:bg-green-50 dark:hover:bg-green-950/20"
                          onClick={() => openAssignDialog(user.id)}
                          title="Asignar perfil"
                        >
                          <KeenIcon icon="plus-circle" className="text-lg text-green-600 dark:text-green-400" />
                        </Button>
                      </div>
                    </div>
                    
                    {/* Assigned Profiles */}
                    {user.assignedProfiles.length > 0 && (
                      <div className="mt-3 pl-14">
                        <p className="text-xs font-medium text-gray-500 dark:text-gray-400 mb-2">Perfiles Asignados:</p>
                        <div className="flex flex-wrap gap-2">
                          {user.assignedProfiles.map((profile: AssignedProfile) => (
                            <div 
                              key={profile.id}
                              className="inline-flex items-center gap-2 px-3 py-1.5 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg"
                            >
                              <KeenIcon 
                                icon={profile.isPrivileged ? "lock" : "shield"} 
                                className="text-sm text-blue-600 dark:text-blue-400" 
                              />
                              <span className="text-sm font-medium text-blue-900 dark:text-blue-100">
                                {profile.name}
                              </span>
                              <code className="text-xs bg-blue-100 dark:bg-blue-900 px-1.5 py-0.5 rounded text-blue-700 dark:text-blue-300">
                                {profile.code}
                              </code>
                              <span className="text-xs text-blue-600 dark:text-blue-400">
                                ({profile.permissionsCount})
                              </span>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="size-5 p-0 ml-1 hover:bg-red-100 dark:hover:bg-red-950/30"
                                onClick={() => openUnassignDialog(user.id, profile.id)}
                                title="Desasignar"
                              >
                                <KeenIcon icon="cross" className="text-xs text-red-600 dark:text-red-400" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
          
          {/* Paginación */}
          {filteredUsers.length > 0 && (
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
                    {startIndex + 1}-{Math.min(endIndex, filteredUsers.length)} de {filteredUsers.length}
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

      {/* ASSIGN DIALOG */}
      <Dialog open={assignDialogOpen} onOpenChange={setAssignDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Asignar Perfil de Acceso</DialogTitle>
            <DialogDescription>
              Selecciona un perfil para asignar al usuario seleccionado
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="profile-select">
                Perfil de Acceso <span className="text-destructive">*</span>
              </Label>
              <Select value={selectedProfileId} onValueChange={setSelectedProfileId}>
                <SelectTrigger id="profile-select">
                  <SelectValue placeholder="Seleccionar perfil" />
                </SelectTrigger>
                <SelectContent>
                  {profiles
                    .filter(p => p.isActive)
                    .map(profile => {
                      const user = users.find(u => u.id === selectedUserId);
                      const alreadyAssigned = user?.assignedProfiles.some(ap => ap.id === profile.id);
                      
                      return (
                        <SelectItem 
                          key={profile.id} 
                          value={profile.id}
                          disabled={alreadyAssigned}
                        >
                          {profile.name} ({profile.permissionsCount} permisos)
                          {alreadyAssigned && ' - Ya asignado'}
                        </SelectItem>
                      );
                    })}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setAssignDialogOpen(false);
              setSelectedProfileId('');
            }}>
              Cancelar
            </Button>
            <Button onClick={handleAssignProfile} disabled={isPending || !selectedProfileId}>
              {isPending ? 'Asignando...' : 'Asignar Perfil'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* UNASSIGN DIALOG */}
      <AlertDialog open={unassignDialogOpen} onOpenChange={setUnassignDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <KeenIcon icon="information-2" className="text-xl text-warning" />
              ¿Desasignar perfil?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción removerá el perfil del usuario. El usuario perderá todos los permisos asociados a este perfil.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={handleUnassignProfile} disabled={isPending}>
              {isPending ? 'Desasignando...' : 'Desasignar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* VIEW DIALOG */}
      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalles del Usuario</DialogTitle>
          </DialogHeader>
          {viewingUser && (
            <div className="space-y-4">
              <div className="flex items-center gap-4 p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                {viewingUser.avatar ? (
                  <img 
                    src={viewingUser.avatar} 
                    alt={viewingUser.name}
                    className="size-16 rounded-full object-cover shadow-lg"
                  />
                ) : (
                  <div className="size-16 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-xl shadow-lg">
                    {getInitials(viewingUser.name)}
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">{viewingUser.name}</h3>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{viewingUser.email}</p>
                  <div className="flex items-center gap-2 mt-1">
                    {viewingUser.isActive ? (
                      <Badge variant="success" appearance="light" className="text-xs">
                        <BadgeDot />Activo
                      </Badge>
                    ) : (
                      <Badge variant="secondary" appearance="light" className="text-xs">
                        <BadgeDot />Inactivo
                      </Badge>
                    )}
                    <Badge variant="secondary" appearance="light" className="text-xs">
                      {viewingUser.roleName}
                    </Badge>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg text-center">
                  <p className="text-2xl font-bold text-blue-900 dark:text-blue-100">{viewingUser.profilesCount}</p>
                  <p className="text-xs text-blue-700 dark:text-blue-400">Perfiles</p>
                </div>
                <div className="p-3 bg-green-50 dark:bg-green-950/30 rounded-lg text-center">
                  <p className="text-2xl font-bold text-green-900 dark:text-green-100">{viewingUser.totalPermissions}</p>
                  <p className="text-xs text-green-700 dark:text-green-400">Permisos</p>
                </div>
                <div className="p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg text-center">
                  <p className="text-2xl font-bold text-purple-900 dark:text-purple-100">
                    {viewingUser.assignedProfiles.filter((p: AssignedProfile) => p.isPrivileged).length}
                  </p>
                  <p className="text-xs text-purple-700 dark:text-purple-400">Privilegiados</p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-sm text-gray-700 dark:text-gray-300 mb-2">Perfiles Asignados</h4>
                {viewingUser.assignedProfiles.length === 0 ? (
                  <p className="text-sm text-gray-500 dark:text-gray-400 text-center py-4">
                    No hay perfiles asignados
                  </p>
                ) : (
                  <div className="space-y-2">
                    {viewingUser.assignedProfiles.map((profile: AssignedProfile) => (
                      <div 
                        key={profile.id}
                        className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-900 rounded-lg"
                      >
                        <div className="flex items-center gap-3">
                          <KeenIcon 
                            icon={profile.isPrivileged ? "lock" : "shield"} 
                            className="text-xl text-blue-600 dark:text-blue-400" 
                          />
                          <div>
                            <p className="font-medium text-gray-900 dark:text-gray-100">{profile.name}</p>
                            <p className="text-xs text-gray-500 dark:text-gray-400">{profile.code}</p>
                          </div>
                        </div>
                        <Badge variant="info" appearance="light">
                          {profile.permissionsCount} permisos
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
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
    </>
  );
}
