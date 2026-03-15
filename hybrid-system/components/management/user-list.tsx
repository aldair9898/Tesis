
'use client';

import { useMemo, useState, useEffect } from 'react';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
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
import { Label } from '@/components/ui/label';
import { FileDown } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Card, CardHeader, CardContent, CardTable, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MoreHorizontal, Trash2, UserCheck, UserX, Pencil, Unlock, Key, Users, Search, ChevronDown, MoreVertical, FileText, Sheet, File as FileIcon } from 'lucide-react';
import { showSuccessToast, showErrorToast } from '@/lib/toast-helper';
import { useFirestore, useCollection } from '@/src/firebase';
import { collection } from 'firebase/firestore';
import { useAuthContext } from '@/src/context/auth-context';
import { Input } from '@/components/ui/input';
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';

const PUESTO_OPTIONS = [
  // TI & Seguridad
  'Auditor Interno TI',
  'Head de Seguridad Info',
  'Analista Cumplimiento SR',
  'Esp. Cumplimiento',
  'Gerente Legal/Cumplimiento',
  'Sup. Gestión Accesos',
  'Cybersecurity Eng/Analyst',
  'Infra Lead',
  'NOC Leader',
  'Tech Support SR',
  'DBA (JR/SR)',
  'Cloud Engineer',
  'Gestor Gov. Tecnología',
  // Finanzas
  'CFO',
  'Analista Contable SR',
  'Contador',
  'Tesorería/Planeamiento',
  'CRO',
  'Analista Riesgo Operativo',
  'Prev. Fraude',
  // Comercial/Marketing
  'KAM/Head KAM',
  'Marketing Digital',
  'Head Comercial',
  'Growth Planning',
  'Trade Marketing',
  'Telemarketing',
  // Desarrollo
  'Developer (JR/SR)',
  'Android Dev SR',
  'Software Eng COE',
  'Tech Leader',
  'Product Owner SR',
  'Scrum Master',
  'DevOps Eng SR',
  'QA Eng/Lead',
  'Cloud Architect',
  // Data
  'Data Engineer',
  'Data Scientist',
  'Data Analyst',
  'Data Architect',
  'Data Viz Analyst',
  'Analytics & ML Lead',
  'Head de Data',
  // Operaciones
  'Analista Operaciones',
  'Backoffice/Supervisor',
  'Customer Care',
  'Asesor Atención',
  'Analista Workforce',
  // Dirección
  'CEO',
  'COO',
  'CTO',
  'CPO',
  'Heads/Subgerentes',
  // Admin
  'Ast. Administrativo',
  'Ast. Comercial',
  'Ast. Contable',
  'People Specialist',
  'Bienestar Social',
];
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { formatDistanceToNow, format } from 'date-fns';
import { es } from 'date-fns/locale';
import { AddUserDialog } from './add-user-dialog';
import { UnlockSystemsDialog } from './unlock-systems-dialog';
import { UserStatusBadge } from './user-status-badge';
import { calculateUserStatus, getLockedSystems, getStatusColor } from '@/app/lib/user-status';
import { deactivateUser, reactivateUser, deleteUser, unlockUser, resetUserPassword } from '@/app/actions/user-actions';
import { exportUsersListCSV, exportUsersListExcel, exportUsersListPDF } from '@/lib/export-utils';
import { Checkbox } from '@/components/ui/checkbox';
import { PaginationControls } from './pagination-controls';
import { awsSyncService } from '@/services/aws-sync.service';

type UserListProps = {
  users: User[];
  roles: Role[];
  accesses: Access[];
  categories: Category[];
  roleFilter?: string;
  addUserButton?: React.ReactNode;
  onRoleFilterChange?: (roleId: string) => void;
  onExport?: (roleFilter: string, format: 'csv' | 'excel' | 'pdf') => void;
};

interface DeleteConfirmationDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  userName: string;
  onConfirm: () => Promise<void>;
}

function DeleteConfirmationDialog({ isOpen, onOpenChange, userName, onConfirm }: DeleteConfirmationDialogProps) {
  const { user } = useAuthContext();
  const { toast } = useToast();
  const [password, setPassword] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const handleConfirm = async () => {
    if (!user || !user.email) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo verificar el usuario.',
      });
      return;
    }

    setIsVerifying(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);
      // Re-authentication successful, proceed with deletion
      await onConfirm();
      setPassword('');
      onOpenChange(false);
    } catch (error: any) {
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        toast({
          variant: 'destructive',
          title: 'Error de Verificación',
          description: 'La contraseña es incorrecta.',
        });
      } else {
        toast({
          variant: 'destructive',
          title: 'Error de Autenticación',
          description: 'No se pudo verificar su identidad. Vuelva a iniciar sesión.',
        });
      }
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-md w-full">
        <AlertDialogHeader className="px-8 pt-8 pb-0 border-0">
          <AlertDialogTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">¿Eliminar usuario?</AlertDialogTitle>
          <AlertDialogDescription className="mt-2 mb-0 text-sm text-gray-600 dark:text-gray-400">
            Esta acción es irreversible. Se eliminará el usuario <span className="font-semibold">{userName}</span>
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="px-8 py-6">
          <Label htmlFor="delete-password" className="block mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
            Por seguridad, ingrese su contraseña para confirmar.
          </Label>
          <Input
            id="delete-password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !isVerifying && password.length > 0) handleConfirm();
            }}
            placeholder="*****"
            className="w-full"
            disabled={isVerifying}
          />
        </div>
        <AlertDialogFooter className="px-8 pb-8 border-0 flex gap-3">
          <AlertDialogCancel 
            onClick={() => {
              setPassword('');
              onOpenChange(false);
            }} 
            disabled={isVerifying}
            className="btn btn-light"
          >
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isVerifying || password.length === 0}
            className="btn btn-danger"
          >
            {isVerifying ? 'Verificando...' : 'Eliminar'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}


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
    
    const [selectedSystems, setSelectedSystems] = useState<Set<string>>(new Set());
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [syncToAWS, setSyncToAWS] = useState(false);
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
            // Si está marcado sincronizar a AWS, lo hacemos
            if (syncToAWS && result.tempPasswords.length > 0) {
                try {
                    const tempPassword = result.tempPasswords[0].pass; // Usar primera contraseña temporal
                    const syncResult = await awsSyncService.updatePassword(user.id, tempPassword);
                    if (!syncResult.success) {
                        console.warn('⚠️ Error en sincronización de contraseña AWS:', syncResult.error);
                    }
                } catch (error) {
                    console.warn('⚠️ Error en sincronización de contraseña AWS:', error);
                }
            }

            const passwordsToShow = result.tempPasswords.map(p => ({ systemName: p.systemName, pass: p.pass }));
            setPasswordDialogInfo({ open: true, email: result.userEmail, passwords: passwordsToShow });
            onOpenChange(false); // Close selection dialog
        } else {
            showErrorToast('Error', result.error || 'Error al resetear contraseña');
        }

        setIsSubmitting(false);
        setSelectedSystems(new Set());
    };

    return (
        <>
            <Dialog open={isOpen} onOpenChange={(open) => { if (!open) { setSelectedSystems(new Set()); setSyncToAWS(false); } onOpenChange(open); }}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Resetear Contraseña para {user?.firstName}</DialogTitle>
                        <DialogDescription>
                            Seleccione los sistemas para los cuales desea generar una nueva contraseña temporal.
                        </DialogDescription>
                    </DialogHeader>
                    <div className="max-h-96 overflow-y-auto space-y-4 kt-scrollable kt-scrollable-y">
                        {userSystems.map(system => (
                            <div key={system.id} className="flex items-center space-x-3.5">
                                <Checkbox
                                    id={`system-${system.id}`}
                                    checked={selectedSystems.has(system.id)}
                                    onCheckedChange={(checked) => handleSystemSelect(system.id, !!checked)}
                                />
                                <label htmlFor={`system-${system.id}`} className="text-sm font-medium cursor-pointer">
                                    {system.name}
                                </label>
                            </div>
                        ))}
                        {userSystems.length === 0 && <p className="text-sm text-muted-foreground">Este usuario no tiene acceso a ningún sistema.</p>}
                    </div>
                    <div className="flex items-center space-x-2 pt-4 border-t">
                        <Checkbox
                            id="syncToAWS"
                            checked={syncToAWS}
                            onCheckedChange={(checked) => setSyncToAWS(checked as boolean)}
                        />
                        <label
                            htmlFor="syncToAWS"
                            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                        >
                            Also reset password on AWS System
                        </label>
                    </div>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => onOpenChange(false)}>Cancelar</Button>
                        <Button onClick={handleReset} disabled={isSubmitting || selectedSystems.size === 0}>
                            {isSubmitting ? 'Reseteando...' : `Resetear (${selectedSystems.size})`}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>

            <AlertDialog open={passwordDialogInfo.open} onOpenChange={(open) => setPasswordDialogInfo(prev => ({...prev, open}))}>
                <AlertDialogContent className="sm:max-w-lg">
                    <AlertDialogHeader>
                        <AlertDialogTitle>Contraseñas Reseteadas Exitosamente</AlertDialogTitle>
                        <AlertDialogDescription>
                            Se han generado nuevas contraseñas temporales para <span className='font-semibold text-foreground'>{passwordDialogInfo.email}</span>.
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <div className="space-y-4">
                        {passwordDialogInfo.passwords.map(p => (
                            <div key={p.systemName} className="space-y-2">
                                <p className="text-sm text-muted-foreground font-medium">{p.systemName}</p>
                                <div className="p-4 bg-muted rounded-md text-center">
                                    <p className="text-2xl font-mono tracking-widest text-primary">{p.pass}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                    <AlertDialogFooter>
                        <AlertDialogAction onClick={() => setPasswordDialogInfo({open: false, email: '', passwords: []})}>
                            Entendido
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </>
    );
}

export function UserList({ users, roles, accesses, categories, roleFilter: externalRoleFilter = 'all', addUserButton, onRoleFilterChange, onExport }: UserListProps) {
  
  const { user, canManageUsers, isSuperAdmin } = useAuthContext();
  const [searchTerm, setSearchTerm] = useState('');
  const roleFilter = externalRoleFilter || 'all';
  const [statusFilter, setStatusFilter] = useState('all');
  const [puestoFilter, setPuestoFilter] = useState('all');
  const [checkedUsers, setCheckedUsers] = useState<Set<string>>(new Set());
  const [isRoleDropdownOpen, setIsRoleDropdownOpen] = useState(false);
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportRoleFilter, setExportRoleFilter] = useState('all');
  const [exportFormat, setExportFormat] = useState('');
  const [displayedUsers, setDisplayedUsers] = useState<User[]>(users);

  const [passwordDialogInfo, setPasswordDialogInfo] = useState<{ open: boolean, email: string, pass: string }>({ open: false, email: '', pass: '' });

  const [resetTargetUser, setResetTargetUser] = useState<User | null>(null);
  const [deleteConfirmDialog, setDeleteConfirmDialog] = useState<{ open: boolean, userId: string, userName: string }>({ open: false, userId: '', userName: '' });
  const [deletedUserIds, setDeletedUserIds] = useState<Set<string>>(new Set());
  const [savedSearchTerm, setSavedSearchTerm] = useState<string>('');

  // Sincronizar displayedUsers con users cuando cambien (actualización desde Firestore)
  // Pero mantener los cambios optimistas que ya hicimos
  useEffect(() => {
    // Filtrar los usuarios que ya fueron eliminados optimistamente
    const usersToDisplay = users.filter(u => !deletedUserIds.has(u.id));
    setDisplayedUsers(usersToDisplay);
    // Resetear página cuando cambian los usuarios
    setCurrentPage(1);
  }, [users, deletedUserIds]);

  const filteredUsers = useMemo(() => {
    return displayedUsers.filter(user => {
        const matchesSearch = searchTerm === '' ||
            `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.email.toLowerCase().includes(searchTerm.toLowerCase());
        
        const matchesRole = roleFilter === 'all' || user.roleId === roleFilter;
        
        const matchesPuesto = puestoFilter === 'all' || user.puesto === puestoFilter;
        
        const matchesStatus = statusFilter === 'all' || 
            (statusFilter === 'active' && user.isActive && !user.isLocked) ||
            (statusFilter === 'inactive' && !user.isActive) ||
            (statusFilter === 'locked' && user.isLocked);


        return matchesSearch && matchesRole && matchesPuesto && matchesStatus;
    });
  }, [displayedUsers, searchTerm, roleFilter, puestoFilter, statusFilter]);

  const handleDeactivate = async (userIdToDeactivate: string) => {
    if (!canManageUsers() || !user) {
        showErrorToast("Permiso Denegado");
        return;
    }
    const result = await deactivateUser(user.uid, user.email!, userIdToDeactivate);
    if (result.success) {
        showSuccessToast('Desactivación en proceso', 'El estado del usuario se actualizará en breve.');
    } else {
        showErrorToast("Error", result.error);
    }
  };

  const handleReactivate = async (userIdToReactivate: string) => {
    if (!canManageUsers() || !user) {
        showErrorToast("Permiso Denegado");
        return;
    }
    const result = await reactivateUser(user.uid, user.email!, userIdToReactivate);
    if (result.success) {
        showSuccessToast('Reactivación en proceso', 'El estado del usuario se actualizará en breve.');
    } else {
        showErrorToast("Error", result.error);
    }
  };

  const handleUnlock = async (userIdToUnlock: string) => {
    if (!canManageUsers() || !user) {
        showErrorToast("Permiso Denegado");
        return;
    }
    const result = await unlockUser(user.uid, user.email!, userIdToUnlock);
    if (result.success) {
        showSuccessToast('Usuario Desbloqueado', 'El usuario ahora puede intentar iniciar sesión de nuevo.');
    } else {
        showErrorToast("Error", result.error);
    }
  };
  
  const handleDelete = async (userIdToDelete: string, userName: string) => {
    if (!isSuperAdmin() || !user) {
      showErrorToast('Permiso Denegado');
      return;
    };
    
    const result = await deleteUser(user.uid, user.email!, userIdToDelete);

    if (result.success) {
        // Registrar que este usuario fue eliminado
        setDeletedUserIds(prev => new Set(prev).add(userIdToDelete));
        showSuccessToast("Usuario Eliminado", `El usuario ${userName} ha sido eliminado permanentemente del sistema.`);
    } else {
        showErrorToast("Error al Eliminar", result.error);
    }
  }

  const handleBulkDelete = async () => {
    if (!isSuperAdmin() || !user) {
      showErrorToast('Permiso Denegado');
      return;
    }

    const selectedUsersList = filteredUsers.filter(u => checkedUsers.has(u.id) && u.id !== user.uid);
    
    if (selectedUsersList.length === 0) {
      showErrorToast('Error', 'No puedes eliminar tu propio usuario');
      setCheckedUsers(new Set());
      return;
    }

    let deletedCount = 0;
    const deletedIds: string[] = [];
    
    for (const userItem of selectedUsersList) {
      const result = await deleteUser(user.uid, user.email!, userItem.id);
      if (result.success) {
        deletedCount++;
        deletedIds.push(userItem.id);
      } else {
        showErrorToast("Error al Eliminar", `Error eliminando ${userItem.firstName}: ${result.error}`);
      }
    }

    if (deletedCount > 0) {
      // Registrar que estos usuarios fueron eliminados
      setDeletedUserIds(prev => {
        const newSet = new Set(prev);
        deletedIds.forEach(id => newSet.add(id));
        return newSet;
      });
      showSuccessToast("Usuarios Eliminados", `${deletedCount} usuario(s) han sido eliminados permanentemente.`);
    }

    setCheckedUsers(new Set());
  }

  // Generate dynamic avatar gradient based on user ID
  const getAvatarGradient = (userId: string) => {
    const gradients = [
      '#667eea 0%, #764ba2 100%', // Purple
      '#f093fb 0%, #f5576c 100%', // Pink
      '#4facfe 0%, #00f2fe 100%', // Blue
      '#43e97b 0%, #38f9d7 100%', // Green
      '#fa709a 0%, #fee140 100%', // Orange
      '#30cfd0 0%, #330867 100%', // Teal
      '#a8edea 0%, #fed6e3 100%', // Pastel
      '#ff9a9e 0%, #fecfef 100%', // Light Pink
    ];
    const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return gradients[hash % gradients.length];
  };
  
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
        {/* Card with search, filters and table */}
        <Card className="mx-4 lg:mx-6">
            {/* Card Header with Search and Filters */}
            <CardHeader className="flex-col flex-wrap sm:flex-row items-stretch sm:items-center py-5">
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                        {/* Search Input */}
                        <div className="relative">
                            <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                            <Input 
                                placeholder="Buscar usuarios"
                                value={searchTerm}
                                onChange={(e) => {
                                    // No permitir cambios en el input mientras el diálogo de eliminación está abierto
                                    if (!deleteConfirmDialog.open) {
                                        setSearchTerm(e.target.value);
                                    }
                                }}
                                className="ps-9 w-full sm:w-40 md:w-64"
                                disabled={deleteConfirmDialog.open}
                            />
                        </div>
                        
                        {/* Role Filter */}
                        <Select value={roleFilter} onValueChange={onRoleFilterChange}>
                            <SelectTrigger className="w-full sm:w-36">
                                <SelectValue placeholder="Rol IAM" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Rol IAM</SelectItem>
                                {roles.map(role => (
                                    <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        
                        {/* Puesto Filter */}
                        <Select value={puestoFilter} onValueChange={setPuestoFilter}>
                            <SelectTrigger className="w-full sm:w-36">
                                <SelectValue placeholder="Puesto" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Puesto</SelectItem>
                                {PUESTO_OPTIONS.map((puesto) => (
                                    <SelectItem key={puesto} value={puesto}>{puesto}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        
                        {/* Status Filter */}
                        <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger className="w-full sm:w-36">
                                <SelectValue placeholder="Usuarios" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">Usuarios</SelectItem>
                                <SelectItem value="active">Activos</SelectItem>
                                <SelectItem value="inactive">Inactivos</SelectItem>
                                <SelectItem value="locked">Bloqueados</SelectItem>
                            </SelectContent>
                        </Select>
                        
                        {/* Export Button */}
                        {onExport && (
                            <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
                                <DialogTrigger asChild>
                                    <Button variant="outline" size="sm" className="w-full sm:w-auto">
                                        <FileDown className="me-2" size={16} />
                                        Exportar
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="sm:max-w-md">
                                    <DialogHeader>
                                        <DialogTitle>Exportar Usuarios</DialogTitle>
                                    </DialogHeader>
                                    <div className="grid gap-4 py-4">
                                        <div className="grid gap-2">
                                            <Label htmlFor="export-role-select">Seleccionar roles</Label>
                                            <Select value={exportRoleFilter} onValueChange={setExportRoleFilter}>
                                                <SelectTrigger id="export-role-select">
                                                    <SelectValue placeholder="Seleccionar rol" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="all">Todos los Roles</SelectItem>
                                                    {roles.map(role => (
                                                        <SelectItem key={role.id} value={role.id}>
                                                            {role.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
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
                                        <Button variant="outline" onClick={() => setExportDialogOpen(false)}>
                                            Cancelar
                                        </Button>
                                        <Button onClick={() => {
                                            if (!exportFormat) {
                                                showErrorToast('Error', 'Por favor selecciona un formato de exportación.');
                                                return;
                                            }
                                            onExport(exportRoleFilter, exportFormat as 'csv' | 'excel' | 'pdf');
                                            setExportDialogOpen(false);
                                            setExportRoleFilter('all');
                                            setExportFormat('');
                                        }}>
                                            Exportar
                                        </Button>
                                    </DialogFooter>
                                </DialogContent>
                            </Dialog>
                        )}
                    </div>
                    
                    {/* Add User Button */}
                    {addUserButton && (
                        <div className="flex items-center">
                            {addUserButton}
                        </div>
                    )}
                </div>
            </CardHeader>

            {/* Card Table */}
            <CardTable>
                <Table>
                    <TableHeader>
                        <TableRow className="border-b border-gray-200">
                            <TableHead className="w-12 py-4 text-xs font-semibold text-muted-foreground uppercase">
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
                            <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Usuario</TableHead>
                            <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Rol IAM</TableHead>
                            <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Último Acceso</TableHead>
                            <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Estado</TableHead>
                            <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Fecha Creación</TableHead>
                            <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Fecha Baja/Bloqueo</TableHead>
                            <TableHead className="text-end py-4 text-xs font-semibold text-muted-foreground uppercase">Acciones</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {filteredUsers.length === 0 ? (
                            <TableRow>
                                <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                                    No se encontraron usuarios
                                </TableCell>
                            </TableRow>
                        ) : (
                            filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((userItem) => (
                                <TableRow key={userItem.id} className="border-b border-gray-100">
                                    <TableCell className="py-4">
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
                                    <TableCell className="py-4">
                                        <div className="flex items-center gap-3">
                                            <Avatar className="size-9">
                                                <AvatarFallback style={{ background: `linear-gradient(135deg, ${getAvatarGradient(userItem.id)})` }}>
                                                    {userItem.firstName[0]}{userItem.lastName[0]}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="space-y-px">
                                                <div className="font-medium text-sm">
                                                    {`${userItem.firstName} ${userItem.lastName}`}
                                                </div>
                                                <div className="text-muted-foreground text-xs">
                                                    {userItem.email}
                                                </div>
                                            </div>
                                        </div>
                                    </TableCell>
                                    <TableCell className="py-4 text-sm text-gray-800">
                                        {getRoleName(userItem.roleId)}
                                    </TableCell>
                                    <TableCell className="py-4">
                                        <Badge variant="secondary" className="text-xs font-normal">
                                            {formatLastSignIn(userItem.lastSignInTime)}
                                        </Badge>
                                    </TableCell>
                                    <TableCell className="py-4">
                                        <UserStatusDisplay user={userItem} />
                                    </TableCell>
                                    <TableCell className="py-4 text-sm text-gray-800">
                                        {formatDate(userItem.createdAt)}
                                    </TableCell>
                                    <TableCell className="py-4 text-sm text-gray-600">
                                        {userItem.deactivatedAt ? formatDate(userItem.deactivatedAt) : '-'}
                                    </TableCell>
                                    <TableCell className="text-end py-4">
                                        <div onClick={(e) => e.stopPropagation()}>
                                            <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button variant="ghost" size="sm" mode="icon" className="size-7">
                                                    <MoreVertical className="size-3.5" />
                                                </Button>
                                            </DropdownMenuTrigger>
                                            <DropdownMenuContent align="end" className="w-44">
                                                <EditUserWrapper user={userItem}>
                                                    <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                                                        Editar
                                                    </DropdownMenuItem>
                                                </EditUserWrapper>
                                                <DropdownMenuItem onSelect={(e) => { e.preventDefault(); setResetTargetUser(userItem); }} disabled={!canManageUsers() || !!(user && userItem.id === user.uid)}>
                                                    Resetear contraseña
                                                </DropdownMenuItem>
                                                <DropdownMenuSeparator />
                                                {userItem.isLocked ? (
                                                    <DropdownMenuItem onSelect={(e) => { e.preventDefault(); e.stopPropagation(); handleUnlock(userItem.id); }} disabled={!canManageUsers()}>
                                                        Desbloquear
                                                    </DropdownMenuItem>
                                                ) : userItem.isActive ? (
                                                    <DropdownMenuItem onSelect={(e) => { e.preventDefault(); e.stopPropagation(); handleDeactivate(userItem.id); }} disabled={!canManageUsers() || !!(user && userItem.id === user.uid)}>
                                                        Desactivar
                                                    </DropdownMenuItem>
                                                ) : (
                                                    <DropdownMenuItem onSelect={(e) => { e.preventDefault(); e.stopPropagation(); handleReactivate(userItem.id); }} disabled={!canManageUsers()}>
                                                        Reactivar
                                                    </DropdownMenuItem>
                                                )}
                                                {isSuperAdmin() && (
                                                    <>
                                                        <DropdownMenuSeparator />
                                                        <DropdownMenuItem 
                                                            variant="destructive"
                                                            disabled={!!(user && userItem.id === user.uid)}
                                                            onSelect={(e) => {
                                                                e.preventDefault();
                                                                e.stopPropagation();
                                                                // Guardar el search term actual
                                                                setSavedSearchTerm(searchTerm);
                                                                setTimeout(() => {
                                                                    setDeleteConfirmDialog({ open: true, userId: userItem.id, userName: `${userItem.firstName} ${userItem.lastName}` });
                                                                }, 0);
                                                            }}
                                                        >
                                                            Eliminar
                                                        </DropdownMenuItem>
                                                    </>
                                                )}
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </CardTable>

            {/* Card Footer with Pagination */}
            <CardFooter className="border-t py-3">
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
            </CardFooter>
        </Card>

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

        {/* Delete Confirmation Dialog - Controlled */}
        <DeleteConfirmationDialog
          isOpen={deleteConfirmDialog.open}
          onOpenChange={(open) => {
            if (!open) {
              // Restaurar el search term cuando se cierra el diálogo
              setSearchTerm(savedSearchTerm);
            }
            setDeleteConfirmDialog(prev => ({...prev, open}));
          }}
          userName={deleteConfirmDialog.userName}
          onConfirm={async () => {
            await handleDelete(deleteConfirmDialog.userId, deleteConfirmDialog.userName);
            setDeleteConfirmDialog({ open: false, userId: '', userName: '' });
            // Restaurar el search term después de eliminar
            setSearchTerm(savedSearchTerm);
          }}
        />
    </>
  );
}
