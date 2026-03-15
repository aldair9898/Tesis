
'use client';

import { useState } from 'react';
import type { Access, Category } from '@/app/lib/definitions';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardTable, CardFooter } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { showSuccessToast, showErrorToast } from '@/lib/toast-helper';
import { Folder, KeyRound, Pencil, Trash2, Plus, Search, MoreVertical } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthContext } from '@/src/context/auth-context';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
} from '@/components/ui/alert-dialog';
import { createAccess, createCategory, deleteAccess, deleteCategory, updateAccess, updateCategory } from '@/app/actions/management-actions';
import { PasswordConfirmDialog } from './password-confirm-dialog';


type SettingsManagerProps = {
  accesses: Access[];
  categories: Category[];
  isLoading: boolean;
};

function EditCategoryDialog({ category, onSave }: { category: Category, onSave: (id: string, newName: string) => void }) {
    const [name, setName] = useState(category.name);
    const { canManageSettings } = useAuthContext();

    return (
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Editar Categoría</AlertDialogTitle>
                <AlertDialogDescription>
                </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!canManageSettings()}
            />
            <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => onSave(category.id, name)} disabled={!canManageSettings() || name.trim() === ""}>
                    Guardar Cambios
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    )
}

function EditAccessDialog({ access, onSave }: { access: Access, onSave: (id: string, newName: string) => void }) {
    const [name, setName] = useState(access.name);
    const { canManageSettings } = useAuthContext();

    return (
        <AlertDialogContent>
            <AlertDialogHeader>
                <AlertDialogTitle>Editar Acceso</AlertDialogTitle>
                <AlertDialogDescription>
                    Cambie el nombre del acceso. Este cambio se reflejará en toda la aplicación.
                </AlertDialogDescription>
            </AlertDialogHeader>
            <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                disabled={!canManageSettings()}
            />
            <AlertDialogFooter>
                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                <AlertDialogAction onClick={() => onSave(access.id, name)} disabled={!canManageSettings() || name.trim() === ""}>
                    Guardar Cambios
                </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
    )
}

export function SettingsManager({ accesses, categories, isLoading }: SettingsManagerProps) {
    const { user, canManageSettings, isSuperAdmin } = useAuthContext();
    const [newCategoryName, setNewCategoryName] = useState("");
    const [newAccessName, setNewAccessName] = useState("");
    const [newAccessCategory, setNewAccessCategory] = useState("");
    const [searchCategoryQuery, setSearchCategoryQuery] = useState("");
    const [searchAccessQuery, setSearchAccessQuery] = useState("");

    const handleCreateCategory = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canManageSettings() || !user) {
             showErrorToast("Permiso Denegado", "No tiene permisos para crear categorías.");
             return;
        }
        if (newCategoryName.trim() === "") return;
        
        const result = await createCategory(user.uid, user.email!, newCategoryName);
        if (result.success) {
            showSuccessToast('Éxito', 'La nueva categoría se está creando.');
            setNewCategoryName("");
        } else {
            showErrorToast('Error', result.error);
        }
    }

    const handleCreateAccess = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!canManageSettings() || !user) {
             showErrorToast("Permiso Denegado", "No tiene permisos para crear accesos.");
             return;
        }
        if (newAccessName.trim() === "" || newAccessCategory.trim() === "") return;
        
        const result = await createAccess(user.uid, user.email!, newAccessName, newAccessCategory);
        if (result.success) {
            showSuccessToast('Éxito', 'El nuevo acceso se está creando.');
            setNewAccessName("");
            setNewAccessCategory("");
        } else {
            showErrorToast('Error', result.error);
        }
    }

    const handleDeleteCategory = async (id: string) => {
        if (!canManageSettings() || !user) {
            showErrorToast('Permiso Denegado');
            return;
        }
        const result = await deleteCategory(user.uid, user.email!, id);
        if (result.success) {
            showSuccessToast('Éxito', 'La categoría se está eliminando.');
        } else {
            showErrorToast('Error', result.error);
        }
    };

    const handleDeleteAccess = async (id: string) => {
        if (!canManageSettings() || !user) {
            showErrorToast('Permiso Denegado');
            return;
        }
        const result = await deleteAccess(user.uid, user.email!, id);
        if (result.success) {
            showSuccessToast('Éxito', 'El acceso se está eliminando.');
        } else {
            showErrorToast('Error', result.error);
        }
    };

    const handleUpdateCategory = async (id: string, newName: string) => {
        if (!canManageSettings() || !user) {
            showErrorToast('Permiso Denegado');
            return;
        }
        const category = categories.find(c => c.id === id);
        if (!category) return;
        
        const result = await updateCategory(user.uid, user.email!, id, category.name, newName);
        if (result.success) {
            showSuccessToast('Éxito', 'La categoría se está actualizando.');
        } else {
            showErrorToast('Error', result.error);
        }
    };    const handleUpdateAccess = async (id: string, newLabel: string) => {
        if (!canManageSettings() || !user) {
            showErrorToast('Permiso Denegado');
            return;
        }
        const access = accesses.find(a => a.id === id);
        if (!access) return;

        const result = await updateAccess(user.uid, user.email!, id, access.label, newLabel);
        if (result.success) {
            showSuccessToast('Éxito', 'El acceso se está actualizando.');
        } else {
            showErrorToast('Error', result.error);
        }
    };

    if (isLoading) {
        return (
            <Card>
                <CardHeader>
                    <Skeleton className="h-10 w-52" />
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-10 w-full mb-6" />
                    <div className="space-y-2">
                        <Skeleton className="h-12 w-full" />
                        <Skeleton className="h-12 w-full" />
                    </div>
                </CardContent>
            </Card>
        )
    }

  return (
    <Tabs defaultValue="categories" className="w-full">
      <TabsList className="grid w-full grid-cols-2">
        <TabsTrigger value="categories" className="text-xs">Categorías de Acceso</TabsTrigger>
        <TabsTrigger value="accesses" className="text-xs">Accesos Individuales</TabsTrigger>
      </TabsList>
      <TabsContent value="categories">
        <Card className="mx-4 lg:mx-6">
          <CardHeader className="flex-col flex-wrap sm:flex-row items-stretch sm:items-center py-5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative">
                  <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="Buscar categoría..."
                    value={searchCategoryQuery}
                    onChange={(e) => setSearchCategoryQuery(e.target.value)}
                    className="ps-9 w-full sm:w-40 md:w-64"
                  />
                </div>
              </div>
              {canManageSettings() && (
                <div className="flex items-center">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Plus className="me-2" size={16} />
                        Crear Categoría
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle className="text-base">Crear nueva categoría</AlertDialogTitle>
                        <AlertDialogDescription className="text-sm">
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <Input 
                        placeholder="Nombre de la categoría"
                        className="text-sm"
                        value={newCategoryName}
                        onChange={(e) => setNewCategoryName(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleCreateCategory(e as unknown as React.FormEvent)}
                        disabled={!canManageSettings()}
                      />
                      <AlertDialogFooter className="flex justify-center gap-3 mt-6">
                        <AlertDialogCancel className="text-sm">Cancelar</AlertDialogCancel>
                        <AlertDialogAction className="text-sm bg-primary text-primary-foreground hover:bg-primary/90" onClick={(e) => handleCreateCategory(e as unknown as React.FormEvent)} disabled={!canManageSettings() || newCategoryName.trim() === ""}>Crear</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}
            </div>
          </CardHeader>
          <CardTable>
            <Table>
              <TableHeader>
                <TableRow className="border-b border-gray-200">
                  <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Nombre de Categoría</TableHead>
                  <TableHead className="text-end py-4 text-xs font-semibold text-muted-foreground uppercase">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {categories.filter(cat => cat.name.toLowerCase().includes(searchCategoryQuery.toLowerCase())).map(cat => (
                  <TableRow key={cat.id} className="border-b border-gray-100">
                    <TableCell className='py-4'>
                      <div className="flex items-center gap-2">
                        <Folder className="size-4 text-muted-foreground" />
                        <span className="text-sm">{cat.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-end py-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" mode="icon" className="size-7">
                            <MoreVertical className="size-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={!canManageSettings()}>
                                Editar
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                            <EditCategoryDialog category={cat} onSave={handleUpdateCategory} />
                          </AlertDialog>
                          <DropdownMenuSeparator />
                          <PasswordConfirmDialog
                            onConfirm={() => handleDeleteCategory(cat.id)}
                            trigger={
                              <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()} disabled={!isSuperAdmin()}>
                                Eliminar
                              </DropdownMenuItem>
                            }
                            title={`¿Eliminar Categoría "${cat.name}"?`}
                            description="Esta acción es permanente. Se eliminará la categoría y todos los accesos que contiene."
                          />
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardTable>
        </Card>
      </TabsContent>
      <TabsContent value="accesses">
        <Card className="mx-4 lg:mx-6">
          <CardHeader className="flex-col flex-wrap sm:flex-row items-stretch sm:items-center py-5">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative">
                  <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                  <Input
                    placeholder="Buscar acceso..."
                    value={searchAccessQuery}
                    onChange={(e) => setSearchAccessQuery(e.target.value)}
                    className="ps-9 w-full sm:w-40 md:w-64"
                  />
                </div>
              </div>
              {canManageSettings() && (
                <div className="flex items-center">
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="outline" size="sm">
                        <Plus className="me-2" size={16} />
                        Crear Acceso
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle className="text-base">Crear nuevo acceso</AlertDialogTitle>
                        <AlertDialogDescription className="text-sm">
                          Ingrese el nombre del acceso y seleccione la categoría.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <Input 
                        placeholder="Nombre del acceso (ej. Ver Reportes)"
                        className="text-sm"
                        value={newAccessName}
                        onChange={(e) => setNewAccessName(e.target.value)}
                        disabled={!canManageSettings()}
                      />
                      <Select value={newAccessCategory} onValueChange={setNewAccessCategory} disabled={!canManageSettings()}>
                        <SelectTrigger className="filter-select text-sm">
                          <SelectValue placeholder="Seleccionar categoría" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map(cat => (
                            <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <AlertDialogFooter className="flex justify-center gap-3 mt-6">
                        <AlertDialogCancel className="text-sm">Cancelar</AlertDialogCancel>
                        <AlertDialogAction className="text-sm bg-primary text-primary-foreground hover:bg-primary/90" onClick={(e) => handleCreateAccess(e as unknown as React.FormEvent)} disabled={!canManageSettings() || newAccessName.trim() === "" || newAccessCategory.trim() === ""}>Crear</AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </div>
              )}
            </div>
          </CardHeader>
          <CardTable>
            <Table>
              <TableHeader>
                <TableRow className="border-b border-gray-200">
                  <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Nombre de Acceso</TableHead>
                  <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Categoría</TableHead>
                  <TableHead className="text-end py-4 text-xs font-semibold text-muted-foreground uppercase">Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {accesses.filter(acc => acc.name.toLowerCase().includes(searchAccessQuery.toLowerCase())).map(acc => (
                  <TableRow key={acc.id} className="border-b border-gray-100">
                    <TableCell className='py-4'>
                      <div className="flex items-center gap-2">
                        <KeyRound className="size-4 text-muted-foreground" />
                        <span className="text-sm">{acc.name}</span>
                      </div>
                    </TableCell>
                    <TableCell className="py-4 text-sm">{categories.find(c => c.id === acc.categoryId)?.name || 'N/A'}</TableCell>
                    <TableCell className="text-end py-4">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="sm" mode="icon" className="size-7">
                            <MoreVertical className="size-3.5" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end" className="w-44">
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <DropdownMenuItem onSelect={(e) => e.preventDefault()} disabled={!canManageSettings()}>
                                Editar
                              </DropdownMenuItem>
                            </AlertDialogTrigger>
                            <EditAccessDialog access={acc} onSave={handleUpdateAccess} />
                          </AlertDialog>
                          <DropdownMenuSeparator />
                          <PasswordConfirmDialog
                            onConfirm={() => handleDeleteAccess(acc.id)}
                            trigger={
                              <DropdownMenuItem variant="destructive" onSelect={(e) => e.preventDefault()} disabled={!isSuperAdmin()}>
                                Eliminar
                              </DropdownMenuItem>
                            }
                            title={`¿Eliminar Acceso "${acc.name}"?`}
                            description="Esta acción es permanente y eliminará el acceso de todos los roles que lo contengan."
                          />
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardTable>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
