
'use client';

import { useMemo, useState } from 'react';
import type { User, Role, Access, Category, UserAccessException } from '@/app/lib/definitions';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter
} from '@/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Trash2, UserCheck, UserX, Pencil, Unlock, Key, Users, Search, ChevronDown, MoreVertical, FileText, Sheet, File as FileIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useFirestore, useCollection } from '@/src/firebase';
import { collection } from 'firebase/firestore';
import { useAuthContext } from '@/src/context/auth-context';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDistanceToNow, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { AddUserDialog } from './add-user-dialog';
import { UnlockSystemsDialog } from './unlock-systems-dialog';
import { UserStatusBadge } from './user-status-badge';
import { calculateUserStatus, getLockedSystems, getStatusColor } from '@/app/lib/user-status';
import { deactivateUser, reactivateUser, deleteUser, unlockUser, resetUserPassword } from '@/app/actions/user-actions';
import { PasswordConfirmDialog } from './password-confirm-dialog';
import { exportUsersListCSV, exportUsersListExcel, exportUsersListPDF } from '@/lib/export-utils';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { PaginationControls } from './pagination-controls';

type UserListProps = {
  users: User[];
  roles: Role[];
  accesses: Access[];
  categories: Category[];
  roleFilter?: string;
};

function PasswordResetDialog({
    user,
    allAccesses,
    allCategories,
    roles,
    isOpen,
    onOpenChange
}: {
    user: User | null;
    allAccesses: Access[];
    allCategories: Category[];
    roles: Role[];
    isOpen: boolean;
    onOpenChange: (open: boolean) => void;
}) {
    const { user: adminUser } = useAuthContext();
    const { toast } = useToast();
    const [selectedSystems, setSelectedSystems] = useState<Set<string>>(new Set());
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [passwordDialogInfo, setPasswordDialogInfo] = useState<{ open: boolean, email: string, passwords: { systemName: string, pass: string }[] }>({ open: false, email: '', passwords: [] });

    // Determine the user's total accesses (role-based + exceptions)
    const firestore = useFirestore();
    const exceptionsQuery = useMemo(() => {
        if (!firestore || !user) return null;
        return collection(firestore, 'users', user.id, 'accessExceptions');
    }, [firestore, user?.id]);
    const { data: exceptions } = useCollection<UserAccessException>(exceptionsQuery);

    const userSystems = useMemo(() => {
        if (!user || !roles.length || !allAccesses.length || !allCategories.length) return [];
        
        const role = roles.find(r => r.id === user.roleId);
        const accessIds = new Set(role?.accessIds || []);

        if (exceptions) {
            exceptions.forEach(ex => {
                if (ex.isGranted) accessIds.add(ex.accessId);
                else accessIds.delete(ex.accessId);
            });
        }
        
        const categoryIds = new Set(
            Array.from(accessIds)
                 .map(id => allAccesses.find(a => a.id === id)?.categoryId)
                 .filter(Boolean) as string[]
        );

        return allCategories.filter(cat => categoryIds.has(cat.id));
    }, [user, roles, allAccesses, allCategories, exceptions]);

    const handleSystemSelect = (systemId: string, checked: boolean) => {
        setSelectedSystems(prev => {
            const newSet = new Set(prev);
            if (checked) newSet.add(systemId);
            else newSet.delete(systemId);
            return newSet;
        });
    };

    const handleReset = async () => {
        if (!adminUser || !user || selectedSystems.size === 0) return;
        setIsSubmitting(true);
        
        const systemsToReset = allCategories.filter(cat => selectedSystems.has(cat.id));

        const result = await resetUserPassword(adminUser.uid, adminUser.email!, user.id, systemsToReset.map(s => ({id: s.id, name: s.name})));
        
        if (result.success && result.tempPasswords) {
            const passwordsToShow = result.tempPasswords.map(p => ({ systemName: p.systemName, pass: p.pass }));
            setPasswordDialogInfo({ open: true, email: result.userEmail, passwords: passwordsToShow });
            onOpenChange(false); // Close selection dialog
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.error });
        }

        setIsSubmitting(false);
        setSelectedSystems(new Set());
    };

    return (
        <>
            <Dialog open={isOpen} onOpenChange={(open) => { if (!open) setSelectedSystems(new Set()); onOpenChange(open); }}>
                <DialogContent className="dialog-content-metronic" style={{ maxWidth: '500px', width: '500px' }}>
                    <DialogHeader className="dialog-header-metronic">
                        <DialogTitle className="dialog-title-metronic">Resetear Contraseña para {user?.firstName}</DialogTitle>
                        <DialogDescription className="dialog-description-metronic" style={{ marginBottom: '1rem' }}>
                            Seleccione los sistemas para los cuales desea generar una nueva contraseña temporal.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="dialog-body-scrollable" style={{ maxHeight: '400px', padding: '0 2rem 1.5rem 2rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.875rem' }}>
                            {userSystems.map(system => (
                                <div key={system.id} className="form-check form-check-custom" style={{ display: 'flex', alignItems: 'center', paddingLeft: 0, margin: 0 }}>
                                    <input
                                        type="checkbox"
                                        id={`system-${system.id}`}
                                        className="form-check-input"
                                        checked={selectedSystems.has(system.id)}
                                        onChange={(e) => handleSystemSelect(system.id, e.target.checked)}
                                        style={{ margin: 0, marginRight: '0.875rem', width: '1.25rem', height: '1.25rem', borderRadius: '0.375rem' }}
                                    />
                                    <label htmlFor={`system-${system.id}`} className="form-check-label" style={{ cursor: 'pointer', margin: 0, fontSize: '0.95rem', fontWeight: 500, color: '#252f4a' }}>
                                        {system.name}
                                    </label>
                                </div>
                            ))}
                            {userSystems.length === 0 && <p className="text-sm text-muted-foreground">Este usuario no tiene acceso a ningún sistema.</p>}
                        </div>
                    </div>
                    <DialogFooter className="dialog-footer-metronic">
                        <Button variant="outline" onClick={() => onOpenChange(false)} className="dialog-button-cancel">Cancelar</Button>
                        <Button onClick={handleReset} disabled={isSubmitting || selectedSystems.size === 0} className="dialog-button-submit">
                            {isSubmitting ? 'Reseteando...' : `Resetear (${selectedSystems.size})`}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog open={passwordDialogInfo.open} onOpenChange={(open) => setPasswordDialogInfo(prev => ({...prev, open}))}>
                <AlertDialogContent className="alert-dialog-metronic" style={{ maxWidth: '500px', width: '500px' }}>
                    <AlertDialogHeader style={{ padding: '2rem 2rem 0 2rem', borderBottom: 'none' }}>
                        <AlertDialogTitle className="alert-dialog-title-metronic">Contraseñas Reseteadas Exitosamente</AlertDialogTitle>
                        <AlertDialogDescription className="alert-dialog-description-metronic" style={{ marginTop: '0.5rem' }}>
                            Se han generado nuevas contraseñas temporales para <span className='font-semibold'>{passwordDialogInfo.email}</span>.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div style={{ padding: '1.5rem 2rem' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {passwordDialogInfo.passwords.map(p => (
                                <div key={p.systemName} className="password-display-box">
                                    <p style={{ fontSize: '0.875rem', color: '#7e8299', marginBottom: '0.5rem', fontWeight: 500 }}>{p.systemName}</p>
                                    <p className="password-display-text">{p.pass}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                    <AlertDialogFooter style={{ padding: '0 2rem 2rem 2rem', borderTop: 'none', justifyContent: 'flex-end' }}>
                        <AlertDialogAction onClick={() => setPasswordDialogInfo({open: false, email: '', passwords: []})} className="dialog-button-submit">
                            Entendido
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

export function UserList({ users, roles, accesses, categories, roleFilter: externalRoleFilter }: UserListProps) {
  const { toast } = useToast();
  const { user, canManageUsers, isSuperAdmin } = useAuthContext();
  const [searchTerm, setSearchTerm] = useState('');
  const roleFilter = externalRoleFilter || 'all';
  const [statusFilter, setStatusFilter] = useState('all');
  const [checkedUsers, setCheckedUsers] = useState<Set<string>>(new Set());
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const [passwordDialogInfo, setPasswordDialogInfo] = useState<{ open: boolean, email: string, pass: string }>({ open: false, email: '', pass: '' });

  const [resetTargetUser, setResetTargetUser] = useState<User | null>(null);


  const filteredUsers = useMemo(() => {
    return users.filter(user => {
        const matchesSearch = searchTerm === '' ||
            `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesRole = roleFilter === 'all' || user.roleId === roleFilter;
        
        const matchesStatus = statusFilter === 'all' || 
            (statusFilter === 'active' && user.isActive && !user.isLocked) ||
            (statusFilter === 'inactive' && !user.isActive) ||
            (statusFilter === 'locked' && user.isLocked);


        return matchesSearch && matchesRole && matchesStatus;
    });
  }, [users, searchTerm, roleFilter, statusFilter]);

  const handleDeactivate = async (userIdToDeactivate: string) => {
    if (!canManageUsers() || !user) {
        toast({ variant: "destructive", title: "Permiso Denegado" });
        return;
    }
    const result = await deactivateUser(user.uid, user.email!, userIdToDeactivate);
    if (result.success) {
        toast({
            title: 'Desactivación en proceso',
            description: 'El estado del usuario se actualizará en breve.',
        });
    } else {
        toast({ variant: "destructive", title: "Error", description: result.error });
    }
  };

  const handleReactivate = async (userIdToReactivate: string) => {
    if (!canManageUsers() || !user) {
        toast({ variant: "destructive", title: "Permiso Denegado" });
        return;
    }
    const result = await reactivateUser(user.uid, user.email!, userIdToReactivate);
    if (result.success) {
        toast({
            title: 'Reactivación en proceso',
            description: 'El estado del usuario se actualizará en breve.',
        });
    } else {
        toast({ variant: "destructive", title: "Error", description: result.error });
    }
  };

  const handleUnlock = async (userIdToUnlock: string) => {
    if (!canManageUsers() || !user) {
        toast({ variant: "destructive", title: "Permiso Denegado" });
        return;
    }
    const result = await unlockUser(user.uid, user.email!, userIdToUnlock);
    if (result.success) {
        toast({
            title: 'Usuario Desbloqueado',
            description: 'El usuario ahora puede intentar iniciar sesión de nuevo.',
        });
    } else {
        toast({ variant: "destructive", title: "Error", description: result.error });
    }
  };
  
  const handleDelete = async (userIdToDelete: string, userName: string) => {
    if (!isSuperAdmin() || !user) {
      toast({ variant: 'destructive', title: 'Permiso Denegado' });
      return;
    };
    
    const result = await deleteUser(user.uid, user.email!, userIdToDelete);

    if (result.success) {
        toast({
            title: "Usuario Eliminado",
            description: `El usuario ${userName} ha sido eliminado permanentemente del sistema.`,
        });
    } else {
        toast({
            variant: "destructive",
            title: "Error al Eliminar",
            description: result.error,
        });
    }
  }

  const handleBulkDelete = async () => {
    if (!isSuperAdmin() || !user) {
      toast({ variant: 'destructive', title: 'Permiso Denegado' });
      return;
    }

    const selectedUsersList = filteredUsers.filter(u => checkedUsers.has(u.id) && u.id !== user.uid);
    
    if (selectedUsersList.length === 0) {
      toast({ variant: 'destructive', title: 'Error', description: 'No puedes eliminar tu propio usuario' });
      setCheckedUsers(new Set());
      return;
    }

    let deletedCount = 0;
    for (const userItem of selectedUsersList) {
      const result = await deleteUser(user.uid, user.email!, userItem.id);
      if (result.success) {
        deletedCount++;
      } else {
        toast({
          variant: "destructive",
          title: "Error al Eliminar",
          description: `Error eliminando ${userItem.firstName}: ${result.error}`,
        });
      }
    }

    if (deletedCount > 0) {
      toast({
        title: "Usuarios Eliminados",
        description: `${deletedCount} usuario(s) han sido eliminados permanentemente.`,
      });
    }

    setCheckedUsers(new Set());
  }
  
  const getRoleName = (roleId: string) => {
    return roles.find((r) => r.id === roleId)?.name || 'N/A';
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '';
    try {
        return format(new Date(dateString), "dd MMM yyyy, hh:mm a", { locale: es });
    } catch (e) {
        return 'Fecha inválida';
    }
  };

  const formatLastSignIn = (dateString?: string) => {
    if (!dateString) return 'Nunca';
    try {
      const distance = formatDistanceToNow(new Date(dateString), { locale: es });
      // Acortar el formato para que sea más compacto
      const short = distance
        .replace('alrededor de ', '')
        .replace('menos de ', '')
        .replace('minutos', 'mins')
        .replace('minuto', 'min')
        .replace('horas', 'hrs')
        .replace('hora', 'hr');
      
      return `hace ${short}`;
    } catch (e) {
      return 'Fecha inválida';
    }
  };
  
    // Component to load and display status for a user
    function UserStatusDisplay({ user }: { user: User }) {
        const firestore = useFirestore();
        const systemAccessQuery = useMemo(() => {
            if (!firestore) return null;
            return collection(firestore, 'users', user.id, 'systemAccess');
        }, [firestore, user.id]);

        const { data: systemAccessDocs } = useCollection<any>(systemAccessQuery);

        return (
            <UserStatusBadge
                userId={user.id}
                systemAccessDocs={systemAccessDocs || []}
                isLocked={user.isLocked}
                isActive={user.isActive}
            />
        );
    }

    // A small wrapper component to fetch exceptions for the edit dialog
    function EditUserWrapper({ user, children }: { user: User, children: React.ReactNode }) {
        const firestore = useFirestore();
        const exceptionsQuery = useMemo(() => {
            if (!firestore) return null;
            return collection(firestore, 'users', user.id, 'accessExceptions');
        }, [firestore, user.id]);

        const systemAccessQuery = useMemo(() => {
            if (!firestore) return null;
            return collection(firestore, 'users', user.id, 'systemAccess');
        }, [firestore, user.id]);

        const { data: exceptions } = useCollection<UserAccessException>(exceptionsQuery);
        const { data: systemAccessDocs } = useCollection<any>(systemAccessQuery);

        // Get the actual access IDs the user has based on systemAccess documents
        const userActualAccessIds = useMemo(() => {
            if (!systemAccessDocs || systemAccessDocs.length === 0) return [];
            
            // Get accessIds stored in each systemAccess document
            const allAccessIds = new Set<string>();
            systemAccessDocs.forEach(doc => {
                if (doc.accessIds && Array.isArray(doc.accessIds)) {
                    doc.accessIds.forEach((id: string) => allAccessIds.add(id));
                }
            });
            
            return Array.from(allAccessIds);
        }, [systemAccessDocs]);

        return (
            <AddUserDialog
                roles={roles}
                accesses={accesses}
                categories={categories}
                users={users}
                mode="edit"
                userToEdit={user}
                userExceptions={exceptions || []}
                userActualAccessIds={userActualAccessIds}
                trigger={children}
            />
        );
    }

  return (
    <>
        {/* Status Tabs - Outside Card */}
        <div className="status-tabs-container">
            <button 
                onClick={() => setStatusFilter('all')}
                className={`status-tab ${statusFilter === 'all' ? 'active' : ''}`}
            >
                Todos
                <span className="status-tab-counter">
                    {users.length}
                </span>
            </button>
            <button 
                onClick={() => setStatusFilter('active')}
                className={`status-tab ${statusFilter === 'active' ? 'active' : ''}`}
            >
                Activo
                <span className="status-tab-counter">
                    {users.filter(u => u.isActive && !u.isLocked).length}
                </span>
            </button>
            <button 
                onClick={() => setStatusFilter('inactive')}
                className={`status-tab ${statusFilter === 'inactive' ? 'active' : ''}`}
            >
                Desactivado
                <span className="status-tab-counter">
                    {users.filter(u => !u.isActive && !u.isLocked).length}
                </span>
            </button>
            <button 
                onClick={() => setStatusFilter('locked')}
                className={`status-tab ${statusFilter === 'locked' ? 'active' : ''}`}
            >
                Bloqueado
                <span className="status-tab-counter">
                    {users.filter(u => u.isLocked).length}
                </span>
            </button>
        </div>

        {/* Card with search and table */}
        <div className="card card-users">
            {/* Card Header - Only Search */}
            <div className="card-header-toolbar">
                {/* Search Input */}
                <div className="search-input-wrapper">
                    <Search className="search-icon" />
                    <input 
                        placeholder="Buscar usuario"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        className="search-input"
                    />
                </div>
            </div>

            {/* Card Body - Table Container */}
            <div className="card-body">
              {/* Bulk Selection Toolbar */}
              {checkedUsers.size > 0 && (
                <div className="bulk-selection-toolbar">
                  <div className="bulk-selection-info">
                    <span className="bulk-selection-count">{checkedUsers.size} Seleccionado{checkedUsers.size !== 1 ? 's' : ''}</span>
                  </div>
                  <div className="bulk-actions-container">
                    <PasswordConfirmDialog
                      onConfirm={() => handleBulkDelete()}
                      trigger={
                        <button type="button" className="bulk-delete-button-styled">
                          Eliminar Seleccionados
                        </button>
                      }
                      title="¿Eliminar?"
                      description={`Se eliminarán ${checkedUsers.size} usuario(s) de forma permanente.`}
                    />
                  </div>
                </div>
              )}
              
              <div className="user-table-container">
              <Table className="user-table">
                <TableHeader>
                  <TableRow className="user-table-header-normal">
                    <TableHead className="user-table-head-checkbox">
                      <Checkbox 
                          checked={checkedUsers.size === filteredUsers.length && filteredUsers.length > 0}
                          onCheckedChange={(checked) => {
                              if (checked) {
                                  const newChecked = new Set(filteredUsers.map(u => u.id));
                                  setCheckedUsers(newChecked);
                              } else {
                                  setCheckedUsers(new Set());
                              }
                          }}
                      />
                    </TableHead>
                    <TableHead className="user-table-head">Usuario</TableHead>
                    <TableHead className="user-table-head">Puesto</TableHead>
                    <TableHead className="user-table-head">Último Inicio</TableHead>
                    <TableHead className="user-table-head">Estado</TableHead>
                    <TableHead className="user-table-head">Fecha Creación</TableHead>
                    <TableHead className="user-table-head">Fecha de Baja o Bloqueo</TableHead>
                    <TableHead className="user-table-head-actions">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                  <TableBody>
                    {filteredUsers.length === 0 ? (
                        <TableRow>
                            <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                                No se encontraron usuarios
                            </TableCell>
                        </TableRow>
                    ) : (
                        filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((userItem) => (
                          <TableRow key={userItem.id} className="hover:bg-muted/20 transition-colors">
                            <TableCell className="py-4 px-4">
                                <Checkbox 
                                    checked={checkedUsers.has(userItem.id)}
                                    onCheckedChange={(checked) => {
                                        const newChecked = new Set(checkedUsers);
                                        if (checked) {
                                            newChecked.add(userItem.id);
                                        } else {
                                            newChecked.delete(userItem.id);
                                        }
                                        setCheckedUsers(newChecked);
                                    }}
                                />
                            </TableCell>
                            <TableCell className="user-info-cell">
                                <div className="flex items-center gap-3">
                                    <div className="flex items-center justify-center w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 text-white font-semibold text-xs flex-shrink-0">
                                        {userItem.firstName[0]}{userItem.lastName[0]}
                                    </div>
                                    <div>
                                        <div className="user-name">{`${userItem.firstName} ${userItem.lastName}`}</div>
                                        <div className="user-email">{userItem.email}</div>
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell className="role-cell">{getRoleName(userItem.roleId)}</TableCell>
                            <TableCell className="last-login-cell">
                              <span className="last-login-badge">{formatLastSignIn(userItem.lastSignInTime)}</span>
                            </TableCell>
                            <TableCell className="py-4 px-4">
                               <UserStatusDisplay user={userItem} />
                            </TableCell>
                            <TableCell className="department-cell">{formatDate(userItem.createdAt)}</TableCell>
                            <TableCell className="department-cell">{formatDate(userItem.deactivatedAt)}</TableCell>
                            <TableCell className="text-right py-4 px-4">
                                <DropdownMenu>
                                  <DropdownMenuTrigger asChild>
                                    <Button variant="ghost" size="sm" className="actions-button">
                                      Actions
                                      <ChevronDown className="ml-1 h-3 w-3" />
                                    </Button>
                                  </DropdownMenuTrigger>
                                  <DropdownMenuContent align="end" className="w-40 p-1">
                                    <EditUserWrapper user={userItem}>
                                      <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                        Editar
                                      </DropdownMenuItem>
                                    </EditUserWrapper>
                                    <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setResetTargetUser(userItem); }} disabled={!canManageUsers() || userItem.id === user?.id}>
                                      Resetear contraseña
                                    </DropdownMenuItem>

                                    {userItem.isLocked ? (
                                       <DropdownMenuItem onClick={() => handleUnlock(userItem.id)} disabled={!canManageUsers()}>
                                        Desbloquear
                                      </DropdownMenuItem>
                                    ) : userItem.isActive ? (
                                      <DropdownMenuItem onClick={() => handleDeactivate(userItem.id)} disabled={!canManageUsers() || userItem.id === user?.id}>
                                        Desactivar
                                      </DropdownMenuItem>
                                    ) : (
                                      <DropdownMenuItem onClick={() => handleReactivate(userItem.id)} disabled={!canManageUsers()}>
                                      Reactivar
                                      </DropdownMenuItem>
                                    )}

                                    {isSuperAdmin() && (
                                      <PasswordConfirmDialog
                                          onConfirm={() => handleDelete(userItem.id, `${userItem.firstName} ${userItem.lastName}`)}
                                          trigger={
                                              <DropdownMenuItem className="text-destructive" onSelect={(e) => e.preventDefault()} disabled={userItem.id === user?.id}>
                                                  Eliminar
                                              </DropdownMenuItem>
                                          }
                                          title="¿Eliminar?"
                                          description="Esta acción es irreversible. Se eliminará el usuario"
                                          userName={`${userItem.firstName} ${userItem.lastName}`}
                                      />
                                    )}
                                  </DropdownMenuContent>
                                </DropdownMenu>
                            </TableCell>
                          </TableRow>
                        ))
                    )}
                  </TableBody>
                </Table>
              </div>
              <PaginationControls
                currentPage={currentPage}
                totalPages={Math.ceil(filteredUsers.length / itemsPerPage)}
                itemsPerPage={itemsPerPage}
                totalItems={filteredUsers.length}
                onPageChange={setCurrentPage}
                onItemsPerPageChange={(newItemsPerPage) => {
                  setItemsPerPage(newItemsPerPage);
                  setCurrentPage(1);
                }}
              />
            </div>
        </div>

        <PasswordResetDialog
            user={resetTargetUser}
            allAccesses={accesses}
            allCategories={categories}
            roles={roles}
            isOpen={!!resetTargetUser}
            onOpenChange={(open) => {
                if (!open) {
                    setResetTargetUser(null);
                }
            }}
        />
        
        <AlertDialog open={passwordDialogInfo.open} onOpenChange={(open) => setPasswordDialogInfo(prev => ({...prev, open}))}>
            <AlertDialogContent>
                <AlertDialogHeader>
                <AlertDialogTitle>Contraseña Reseteada Exitosamente</AlertDialogTitle>
                <AlertDialogDescription>
                    Se ha reseteado la contraseña para <span className='font-semibold text-foreground'>{passwordDialogInfo.email}</span>.
                    Por favor, comparte la siguiente contraseña temporal con el usuario. Se le pedirá que la cambie en su primer inicio de sesión.
                </AlertDialogDescription>
                </AlertDialogHeader>
                <div className="relative my-4 p-4 bg-muted rounded-md text-center">
                    <p className="text-2xl font-mono tracking-widest text-primary">{passwordDialogInfo.pass}</p>
                </div>
                <AlertDialogFooter>
                    <AlertDialogAction onClick={() => setPasswordDialogInfo({open: false, email: '', pass: ''})}>Entendido</AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </>
  );
}
