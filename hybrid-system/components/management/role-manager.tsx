
'use client';

import { useState, useEffect, Fragment } from 'react';
import type { Role, Access, Category } from '@/app/lib/definitions';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Card, CardHeader, CardContent, CardTable, CardFooter } from '@/components/ui/card';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { PlusCircle, Save, Pencil, Trash2, Search, MoreVertical, Trash } from 'lucide-react';
import { showSuccessToast, showErrorToast } from '@/lib/toast-helper';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthContext } from '@/src/context/auth-context';
import { createRole, updateRoleAccesses, updateRoleName, deleteRole, bulkDeleteRoles } from '@/app/actions/management-actions';
import { PasswordConfirmDialog } from './password-confirm-dialog';
import { PaginationControls } from './pagination-controls';


type RoleManagerProps = {
  roles: Role[];
  accesses: Access[];
  categories: Category[];
  isLoading: boolean;
};

function EditRoleDialog({ role, onSave }: { role: Role, onSave: (id: string, newName: string) => void }) {
    const [name, setName] = useState(role.name);
    const { canManageRoles } = useAuthContext();

    return (
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Editar Rol IAM</AlertDialogTitle>
                <AlertDialogDescription>
                    Cambie el nombre del Rol IAM. Este cambio se reflejará en toda la aplicación.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!canManageRoles()}
            />
            <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => onSave(role.id, name)} disabled={!canManageRoles() || name.trim() === ""}>
                    Guardar Cambios
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    )
}

export function RoleManager({ roles, accesses, categories, isLoading }: RoleManagerProps) {
  const [selectedAccesses, setSelectedAccesses] = useState<Record<string, string[]>>({});
  const [newRoleName, setNewRoleName] = useState("");
  const [expandedRole, setExpandedRole] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<Set<string>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const { user, canManageRoles, isSuperAdmin } = useAuthContext();

  useEffect(() => {
     if (roles.length > 0) {
        setSelectedAccesses(roles.reduce((acc, role) => ({ ...acc, [role.id]: role.accessIds || [] }), {}));
     }
  }, [roles]);

  const handleAccessChange = (roleId: string, accessId: string, checked: boolean) => {
    setSelectedAccesses(prev => {
      const currentAccesses = prev[roleId] || [];
      const newAccesses = checked
        ? [...currentAccesses, accessId]
        : currentAccesses.filter(id => id !== accessId);
      return { ...prev, [roleId]: newAccesses };
    });
  };

  const handleSave = async (roleId: string, oldAccessIds: string[]) => {
    if (!canManageRoles() || !user) {
        showErrorToast("Permiso Denegado", "No tiene permisos para modificar puestos.");
        return;
    };
    const newAccessIds = selectedAccesses[roleId] || [];
    const result = await updateRoleAccesses(user.uid, user.email!, roleId, oldAccessIds, newAccessIds);
     if (result.success) {
        showSuccessToast("Éxito", "La actualización de permisos para el puesto se ha completado.");
        setExpandedRole(null);
    } else {
        showErrorToast("Error", result.error);
    }
  };

  const handleUpdateRoleName = async (id: string, newName: string) => {
    if (!canManageRoles() || !user) {
        showErrorToast('Permiso Denegado');
        return;
    }
    const role = roles.find(r => r.id === id);
    if (!role) return;

    const result = await updateRoleName(user.uid, user.email!, id, role.name, newName);
    if (result.success) {
        showSuccessToast('Éxito', 'El nombre del Rol IAM se ha actualizado.');
    } else {
        showErrorToast('Error', result.error);
    }
  };

  const handleDeleteRole = async (id: string) => {
    if (!isSuperAdmin() || !user) {
        showErrorToast('Permiso Denegado');
        return;
    }
    const result = await deleteRole(user.uid, user.email!, id);
    if (result.success) {
        showSuccessToast('Éxito', 'El Rol IAM se está eliminando.');
    } else {
        showErrorToast('Error', result.error);
    }
  };

  const handleCreateRole = async () => {
    if (!canManageRoles() || !user) {
        showErrorToast("Permiso Denegado", "No tiene permisos para crear Roles IAM.");
        return;
    }
    if (newRoleName.trim() === "") {
        showErrorToast("Error", "El nombre del Rol IAM no puede estar vacío.");
        return;
    }
    
    const result = await createRole(user.uid, user.email!, newRoleName);
    if (result.success) {
        setNewRoleName("");
        showSuccessToast("Éxito", "El nuevo Rol IAM se ha creado.");
    } else {
        showErrorToast("Error", result.error);
    }
  }

  const handleSelectRole = (roleId: string, checked: boolean) => {
    const newSelected = new Set(selectedRoles);
    if (checked) {
      newSelected.add(roleId);
    } else {
      newSelected.delete(roleId);
    }
    setSelectedRoles(newSelected);
  };

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      const filteredRoles = roles.filter(role =>
        role.name.toLowerCase().includes(searchQuery.toLowerCase())
      );
      setSelectedRoles(new Set(filteredRoles.map(r => r.id)));
    } else {
      setSelectedRoles(new Set());
    }
  };

  const handleBulkDelete = async () => {
    if (!isSuperAdmin() || !user) {
      showErrorToast("Permiso Denegado", "Solo administradores pueden eliminar Roles IAM en lote.");
      return;
    }

    if (selectedRoles.size === 0) {
      showErrorToast("Error", "Selecciona al menos un Rol IAM para eliminar.");
      return;
    }

    setIsDeleting(true);
    try {
      const result = await bulkDeleteRoles(user.uid, user.email!, Array.from(selectedRoles));
      if (result.success) {
        showSuccessToast("Éxito", result.message);
        setSelectedRoles(new Set());
      } else {
        showErrorToast("Error", result.error);
      }
    } catch (error) {
      showErrorToast("Error", "Error al eliminar Roles IAM en lote");
    } finally {
      setIsDeleting(false);
    }
  };
  
  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-32" />
        <Skeleton className="h-12 w-full" />
        <Skeleton className="h-12 w-full" />
      </div>
    )
  }

  return (
    <Card className="mx-4 lg:mx-6">
      {/* Card Header with Search and Create Button */}
      <CardHeader className="flex-col flex-wrap sm:flex-row items-stretch sm:items-center py-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            {/* Search Input */}
            <div className="relative">
              <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
              <Input
                placeholder="Buscar Rol IAM..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCurrentPage(1);
                }}
                className="ps-9 w-full sm:w-40 md:w-64"
              />
            </div>
          </div>
          
          {/* Create Role Button */}
          {canManageRoles() && (
            <div className="flex items-center">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <PlusCircle className="me-2" size={16} />
                    Crear Rol IAM
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle className="text-base">Crear un nuevo Rol IAM</AlertDialogTitle>
                    <AlertDialogDescription className="text-sm">
                      Ingrese el nombre del nuevo Rol IAM
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <Input 
                    placeholder="Rol IAM"
                    className="text-sm"
                    value={newRoleName}
                    onChange={(e) => setNewRoleName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleCreateRole()}
                  />
                  <AlertDialogFooter>
                    <AlertDialogCancel className="text-sm">Cancelar</AlertDialogCancel>
                    <AlertDialogAction className="text-sm" onClick={handleCreateRole}>Crear</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          )}
        </div>
      </CardHeader>

      {/* Bulk Delete Section */}
      {selectedRoles.size > 0 && isSuperAdmin() && (
        <div className="px-6 py-3 border-b bg-red-50 flex items-center justify-between">
          <div className="text-sm font-medium">
            {selectedRoles.size} puesto(s) seleccionado(s)
          </div>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button 
                variant="destructive" 
                size="sm"
                disabled={isDeleting}
              >
                <Trash className="me-2" size={16} />
                Eliminar Seleccionados ({selectedRoles.size})
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle className="text-red-600">
                  ⚠️ Eliminar {selectedRoles.size} Rol IAM(es)
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Esta acción es PERMANENTE. Se eliminarán {selectedRoles.size} Roles IAM y se desasignarán de los usuarios. No se puede deshacer.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={isDeleting}>Cancelar</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleBulkDelete}
                  disabled={isDeleting}
                  className="bg-red-600 hover:bg-red-700"
                >
                  {isDeleting ? "Eliminando..." : "Sí, Eliminar Todos"}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}

      {/* Card Table */}
      <CardTable>
        <Table>
          <TableHeader>
            <TableRow className="border-b border-gray-200">
              <TableHead className="py-4 w-12">
                {isSuperAdmin() && (
                  <Checkbox
                    checked={selectedRoles.size > 0 && selectedRoles.size === roles.filter(r => r.name.toLowerCase().includes(searchQuery.toLowerCase())).length}
                    onCheckedChange={(checked) => handleSelectAll(!!checked)}
                  />
                )}
              </TableHead>
              <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Rol IAM</TableHead>
              <TableHead className="text-end py-4 text-xs font-semibold text-muted-foreground uppercase">Acciones</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(() => {
              const filteredRoles = roles.filter(role => 
                role.name.toLowerCase().includes(searchQuery.toLowerCase())
              );
              const paginatedRoles = filteredRoles.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
              
              if (paginatedRoles.length === 0) {
                return (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center py-8 text-muted-foreground">
                      No se encontraron Puestos
                    </TableCell>
                  </TableRow>
                );
              }
              
              return paginatedRoles.map(role => (
                <Fragment key={role.id}>
                  <TableRow className="border-b border-gray-100 hover:bg-muted/20 transition-colors" onClick={() => setExpandedRole(expandedRole === role.id ? null : role.id)}>
                    <TableCell className="py-4 w-12" onClick={(e) => e.stopPropagation()}>
                      {isSuperAdmin() && (
                        <Checkbox
                          checked={selectedRoles.has(role.id)}
                          onCheckedChange={(checked) => handleSelectRole(role.id, !!checked)}
                        />
                      )}
                    </TableCell>
                    <TableCell className="py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{role.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-end py-4" onClick={(e) => e.stopPropagation()}>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" mode="icon" className="size-7">
                            <MoreVertical className="size-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={!canManageRoles()}>
                                Editar
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                            <EditRoleDialog role={role} onSave={handleUpdateRoleName} />
                          </AlertDialog>
                          {isSuperAdmin() && (
                            <>
                              <DropdownMenuSeparator />
                              <PasswordConfirmDialog
                                onConfirm={() => handleDeleteRole(role.id)}
                                trigger={
                                  <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()}>
                                    Eliminar
                                  </DropdownMenuItem>
                                }
                                title={`¿Eliminar Rol IAM "${role.name}"?`}
                                description="Esta acción es permanente. Se eliminará el Rol IAM y puede afectar a los usuarios que lo tengan asignado."
                              />
                            </>
                          )}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                  {expandedRole === role.id && (
                    <TableRow className="border-b border-gray-100">
                      <TableCell colSpan={3} className="py-4">
                        <div className="space-y-4">
                          <h4 className="text-sm font-semibold">Acceso por área</h4>
                          <ScrollArea className="h-72 rounded-xl border">
                            <div className="p-4 space-y-4">
                              {categories.map(category => (
                                <div key={category.id}>
                                  <h5 className="text-xs font-semibold text-muted-foreground uppercase mb-3">{category.name}</h5>
                                  <div className="space-y-2 ml-2">
                                    {accesses.filter(a => a.categoryId === category.id).map(access => (
                                      <div key={access.id} className="flex items-center space-x-2">
                                        <Checkbox
                                          id={`${role.id}-${access.id}`}
                                          checked={(selectedAccesses[role.id] || []).includes(access.id)}
                                          onCheckedChange={(checked) => handleAccessChange(role.id, access.id, !!checked)}
                                          disabled={!canManageRoles()}
                                        />
                                        <Label htmlFor={`${role.id}-${access.id}`} className="text-sm font-normal cursor-pointer">
                                          {access.name}
                                        </Label>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              ))}
                            </div>
                          </ScrollArea>
                          <div className="flex justify-end">
                            <Button onClick={() => handleSave(role.id, role.accessIds)} disabled={!canManageRoles()} size="sm">
                              <Save className="mr-2 h-4 w-4" />
                              Guardar
                            </Button>
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </Fragment>
              ));
            })()}
          </TableBody>
        </Table>
      </CardTable>

      {/* Card Footer with Pagination */}
      <CardFooter className="border-t py-3">
        <PaginationControls
          currentPage={currentPage}
          totalPages={Math.ceil(roles.filter(role => role.name.toLowerCase().includes(searchQuery.toLowerCase())).length / itemsPerPage)}
          itemsPerPage={itemsPerPage}
          totalItems={roles.filter(role => role.name.toLowerCase().includes(searchQuery.toLowerCase())).length}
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

