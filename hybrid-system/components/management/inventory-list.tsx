'use client';

import { useState, useMemo, Fragment, useEffect } from 'react';
import type { User, Role, Access, Category, UserAccessException } from '@/app/lib/definitions';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent, CardFooter } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuthContext } from '@/src/context/auth-context';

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
import { Search, Check, Download, FileText, Sheet, File as FileIcon } from 'lucide-react';
import { exportUserAccessesToCSV, exportUserAccessesToExcel, exportUserAccessesToPDF, exportMultipleUsersAccessesToCSV, exportMultipleUsersAccessesToExcel } from '@/lib/export-utils';
import { recordExport } from '@/app/actions/export-actions';
import { Skeleton } from '@/components/ui/skeleton';
import { useFirestore, useCollection } from '@/src/firebase';
import { collection, getDocs } from 'firebase/firestore';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { PaginationControls } from './pagination-controls';

type InventoryListProps = {
  users: User[];
  roles: Role[];
  accesses: Access[];
  categories: Category[];
  isLoading: boolean;
};

export function InventoryList({ users, roles, accesses, categories, isLoading }: InventoryListProps) {
  const { user: currentUser } = useAuthContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [puestoFilter, setPuestoFilter] = useState('all');
  const [expandedUsers, setExpandedUsers] = useState<Set<string>>(new Set());
  const [cachedExceptions, setCachedExceptions] = useState<Map<string, UserAccessException[]>>(new Map());
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // Preload all exceptions on mount
  const firestore = useFirestore();
  useEffect(() => {
    const loadAllExceptions = async () => {
      if (!firestore) return;
      
      const newCache = new Map<string, UserAccessException[]>();
      
      for (const user of users) {
        try {
          const snapshot = await getDocs(
            collection(firestore, 'users', user.id, 'accessExceptions')
          );
          const exceptions = snapshot.docs.map(doc => ({
            ...doc.data(),
            id: doc.id
          } as UserAccessException));
          newCache.set(user.id, exceptions);
        } catch (error) {
          console.error(`Error loading exceptions for user ${user.id}:`, error);
          newCache.set(user.id, []);
        }
      }
      
      setCachedExceptions(newCache);
    };
    
    loadAllExceptions();
  }, [firestore, users]);

  const filteredUsers = useMemo(() => {
    return users.filter(user => {
      const matchesSearch = searchTerm === '' ||
        `${user.firstName} ${user.lastName}`.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesRole = roleFilter === 'all' || user.roleId === roleFilter;

      const matchesPuesto = puestoFilter === 'all' || user.puesto === puestoFilter;

      return matchesSearch && matchesRole && matchesPuesto;
    });
  }, [users, searchTerm, roleFilter, puestoFilter]);

  const getRoleForUser = (user: User) => roles.find(r => r.id === user.roleId);

  const toggleUserExpanded = (userId: string) => {
    const newExpanded = new Set(expandedUsers);
    // Si el usuario ya está expandido, cerrarlo
    if (newExpanded.has(userId)) {
      newExpanded.delete(userId);
      // Clear cache when closing
      const newCache = new Map(cachedExceptions);
      newCache.delete(userId);
      setCachedExceptions(newCache);
    } else {
      // Si hay otro usuario expandido, cerrarlo primero
      newExpanded.clear();
      // Luego expandir el nuevo usuario
      newExpanded.add(userId);
    }
    setExpandedUsers(newExpanded);
  };

  if (isLoading) {
    return (
      <Card className="mx-4 lg:mx-6">
        <CardHeader>
          <Skeleton className="h-8 w-48" />
          <div className="flex gap-2 mt-4">
            <Skeleton className="h-10 flex-grow" />
            <Skeleton className="h-10 w-36" />
            <Skeleton className="h-10 w-32" />
          </div>
        </CardHeader>
        <CardContent className="space-y-2 mt-6">
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-10 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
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
                onChange={(e) => setSearchTerm(e.target.value)}
                className="ps-9 w-full sm:w-40 md:w-64"
              />
            </div>
            
            {/* Role Filter */}
            <Select value={roleFilter} onValueChange={setRoleFilter}>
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
            
            {/* Export Menu */}
            <DropdownMenu open={exportMenuOpen} onOpenChange={setExportMenuOpen}>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" size="sm" className="w-full sm:w-auto">
                  <Download className="me-2" size={16} />
                  Exportar
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-52">
                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground uppercase">
                  Exportar Masivo
                </div>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={async () => {
                    exportMultipleUsersAccessesToCSV(filteredUsers, roles, accesses, categories);
                    // Log export activity
                    if (currentUser) {
                      await recordExport(currentUser.uid, currentUser.email || '', currentUser.displayName || '', 'CSV', 'Inventario de Accesos', filteredUsers.length);
                    }
                    setExportMenuOpen(false);
                  }}
                >
                  <FileText className="me-2 h-4 w-4" />
                  CSV - Todos los accesos
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={async () => {
                    exportMultipleUsersAccessesToExcel(filteredUsers, roles, accesses, categories);
                    // Log export activity
                    if (currentUser) {
                      await recordExport(currentUser.uid, currentUser.email || '', currentUser.displayName || '', 'Excel', 'Inventario de Accesos', filteredUsers.length);
                    }
                    setExportMenuOpen(false);
                  }}
                >
                  <Sheet className="me-2 h-4 w-4" />
                  Excel - Todos los accesos
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </CardHeader>

      {/* Card Table */}
      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-gray-200">
              <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Usuario</TableHead>
              <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Puesto</TableHead>
              <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Rol IAM</TableHead>
              <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Líder</TableHead>
              <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Estado</TableHead>
              <TableHead className="text-end py-4 text-xs font-semibold text-muted-foreground uppercase">Accesos</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredUsers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                  No se encontraron usuarios
                </TableCell>
              </TableRow>
            ) : (
              filteredUsers.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map((user) => {
                const userRole = getRoleForUser(user);
                const isExpanded = expandedUsers.has(user.id);
                return (
                  <Fragment key={user.id}>
                    <TableRow className="border-b border-gray-100">
                      <TableCell className="py-4">
                        <div className="space-y-px">
                          <div className="font-medium text-sm">{user.email}</div>
                        </div>
                      </TableCell>
                      <TableCell className="py-4 text-sm text-gray-800">{user.puesto || '-'}</TableCell>
                      <TableCell className="py-4 text-sm text-gray-800">{userRole?.name || 'Sin rol'}</TableCell>
                      <TableCell className="py-4 text-sm text-gray-800">
                        {user.leader || '-'}
                      </TableCell>
                      <TableCell className="py-4">
                        <Badge 
                          className={`rounded-full text-xs font-semibold pointer-events-none ${
                            user.isActive 
                              ? 'bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-400' 
                              : 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/40 dark:text-yellow-400'
                          }`}
                        >
                          {user.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-end py-4">
                        <button 
                          onClick={() => toggleUserExpanded(user.id)}
                          className="text-blue-600 hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300 text-sm font-medium"
                        >
                          {isExpanded ? 'Ocultar' : 'Ver'} accesos
                        </button>
                      </TableCell>
                    </TableRow>
                    {isExpanded && (
                      <TableRow className="bg-muted/50 hover:bg-muted/50">
                        <TableCell colSpan={5} className="py-4 px-4">
                          <UserAccessDetailsWrapper 
                            user={user} 
                            roles={roles} 
                            accesses={accesses} 
                            categories={categories}
                            cachedExceptions={cachedExceptions.get(user.id)}
                            onExceptionsCached={(exceptions) => {
                              const newCache = new Map(cachedExceptions);
                              newCache.set(user.id, exceptions);
                              setCachedExceptions(newCache);
                            }}
                          />
                        </TableCell>
                      </TableRow>
                    )}
                  </Fragment>
                );
              })
            )}
          </TableBody>
        </Table>
      </CardContent>

      {/* Card Footer with Pagination */}
      <CardFooter className="border-t py-3">
        <PaginationControls
          currentPage={currentPage}
          totalPages={Math.ceil(filteredUsers.length / itemsPerPage) || 1}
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
  );
}

// Wrapper component to fetch exceptions
function UserAccessDetailsWrapper({ user, roles, accesses, categories, cachedExceptions, onExceptionsCached }: {
  user: User;
  roles: Role[];
  accesses: Access[];
  categories: Category[];
  cachedExceptions?: UserAccessException[];
  onExceptionsCached?: (exceptions: UserAccessException[]) => void;
}) {
  const firestore = useFirestore();
  const exceptionsQuery = useMemo(() => {
    if (!firestore) return null;
    return collection(firestore, 'users', user.id, 'accessExceptions');
  }, [firestore, user.id]);

  const { data: exceptions } = useCollection<UserAccessException>(exceptionsQuery);

  // Use cached exceptions if available, otherwise use real-time data
  const finalExceptions = cachedExceptions ?? exceptions ?? [];

  // Cache exceptions when they first load
  useEffect(() => {
    if (exceptions && !cachedExceptions && onExceptionsCached) {
      onExceptionsCached(exceptions);
    }
  }, [exceptions, cachedExceptions, onExceptionsCached]);

  // Render immediately with data or empty exceptions - no skeleton
  // The component will update smoothly once exceptions load
  return (
    <UserAccessDetails 
      user={user} 
      roles={roles} 
      accesses={accesses} 
      categories={categories}
      exceptions={finalExceptions}
    />
  );
}

function UserAccessDetails({ user, roles, accesses, categories, exceptions = [] }: {
  user: User;
  roles: Role[];
  accesses: Access[];
  categories: Category[];
  exceptions?: UserAccessException[];
}) {
  const userRole = roles.find(r => r.id === user.roleId);
  
  // Calculate final access IDs considering exceptions
  const userAccessIds = useMemo(() => {
    const baseAccessIds = new Set(userRole?.accessIds || []);
    
    // Apply exceptions
    exceptions.forEach(ex => {
      if (ex.isGranted) {
        baseAccessIds.add(ex.accessId);
      } else {
        baseAccessIds.delete(ex.accessId);
      }
    });
    
    return baseAccessIds;
  }, [userRole, exceptions]);

  return (
    <div className="space-y-4">
      <div className="px-4 flex items-center justify-between">
        <h4 className="font-semibold text-sm">Accesos de {user.firstName} {user.lastName}</h4>
        <div className="flex gap-2">
          <button
            onClick={async () => {
              exportUserAccessesToCSV(user, userRole, accesses, categories);
              if (currentUser) {
                await recordExport(currentUser.uid, currentUser.email || '', currentUser.displayName || '', 'CSV', `Accesos de ${user.firstName} ${user.lastName}`, 1);
              }
            }}
            className="flex items-center gap-1 px-2 py-1 bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400 rounded text-xs font-medium hover:bg-emerald-200 dark:hover:bg-emerald-900/50 transition-colors"
          >
            <FileText className="h-3 w-3" />
            CSV
          </button>
          <button
            onClick={async () => {
              exportUserAccessesToExcel(user, userRole, accesses, categories);
              if (currentUser) {
                await recordExport(currentUser.uid, currentUser.email || '', currentUser.displayName || '', 'Excel', `Accesos de ${user.firstName} ${user.lastName}`, 1);
              }
            }}
            className="flex items-center gap-1 px-2 py-1 bg-primary/10 text-primary rounded text-xs font-medium hover:bg-primary/20 transition-colors"
          >
            <Sheet className="h-3 w-3" />
            Excel
          </button>
          <button
            onClick={async () => {
              exportUserAccessesToPDF(user, userRole, accesses, categories);
              if (currentUser) {
                await recordExport(currentUser.uid, currentUser.email || '', currentUser.displayName || '', 'PDF', `Accesos de ${user.firstName} ${user.lastName}`, 1);
              }
            }}
            className="flex items-center gap-1 px-2 py-1 bg-destructive/10 text-destructive rounded text-xs font-medium hover:bg-destructive/20 transition-colors"
          >
            <FileIcon className="h-3 w-3" />
            PDF
          </button>
        </div>
      </div>
      
      <div className="space-y-2">
        {categories.map(category => {
          // Mostrar TODOS los accesos de la categoría
          const allCategoryAccesses = accesses.filter(a => a.categoryId === category.id);
          
          return (
            <div key={category.id} className="border rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-shadow bg-muted/20">
              {/* Category Header */}
              <div className="bg-muted/30 px-4 py-3 border-b backdrop-blur-sm">
                <h5 className="font-semibold text-sm text-foreground uppercase tracking-wide">
                  {category.name}
                </h5>
              </div>
              
              {/* Access Items */}
              <div className="px-4 py-4 bg-card/50 backdrop-blur-xs space-y-2">
                {allCategoryAccesses.length === 0 ? (
                  <div className="text-xs text-muted-foreground italic">
                    No hay accesos disponibles para este sistema
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-4">
                    {allCategoryAccesses.map((access) => {
                      const hasAccess = userAccessIds.has(access.id);
                      return (
                        <div 
                          key={access.id}
                          className="flex items-center gap-2"
                        >
                          <div className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 transition-colors ${
                            hasAccess
                              ? 'bg-primary/20 border-primary/40'
                              : 'bg-muted border-muted-foreground/20'
                          }`}>
                            {hasAccess && (
                              <Check className="w-3 h-3 text-white" />
                            )}
                          </div>
                          <span className={`text-sm ${
                            hasAccess
                              ? 'text-primary font-medium'
                              : 'text-muted-foreground'
                          }`}>
                            {access.name || access.id}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
