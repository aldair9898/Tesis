/**
 * Cliente de Gestión de Accesos - Metronic Design
 * CRUD de Categorías (Sistemas Externos) y Accesos Individuales
 */

'use client';

import { useState, useTransition, useEffect } from 'react';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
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
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useToast } from '@/hooks/use-toast';
import { KeenIcon } from '@/components/keenicons';
import { SearchIcon } from 'lucide-react';
import { useAuthContext } from '@/src/context/auth-context';
import { PERMISSIONS } from '@/lib/permission-constants';
import {
  getCategories,
  getAccesses,
  createCategory,
  updateCategory,
  deleteCategory,
  createAccess,
  updateAccess,
  deleteAccess,
  type Category,
  type Access,
} from '@/app/actions/access-management-actions';

// ======================== INTERFACES ========================

interface AccessManagementStats {
  totalCategories: number;
  totalAccesses: number;
  accessesByCategory: { [key: string]: number };
}

interface AccessManagementClientProps {
  initialCategories: Category[];
  initialAccesses: Access[];
  stats: AccessManagementStats;
  initialPermissions: string[];
}

// ======================== COMPONENT ========================

export function AccessManagementClient({
  initialCategories,
  initialAccesses,
  stats: initialStats,
  initialPermissions,
}: AccessManagementClientProps) {
  const { toast } = useToast();
  const { user } = useAuthContext();
  const [isPending, startTransition] = useTransition();
  
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [accesses, setAccesses] = useState<Access[]>(initialAccesses);
  const [stats, setStats] = useState<AccessManagementStats>(initialStats);
  const [activeTab, setActiveTab] = useState('categories');
  const [isLoading, setIsLoading] = useState(false);
  
  // Estados de permisos - inicializar con permisos del servidor
  const [userPermissions, setUserPermissions] = useState<string[]>(initialPermissions);
  const [canCreateSistema, setCanCreateSistema] = useState(
    initialPermissions.includes(PERMISSIONS.SISTEMAS_CREATE)
  );
  const [canEditSistema, setCanEditSistema] = useState(
    initialPermissions.includes(PERMISSIONS.SISTEMAS_UPDATE)
  );
  const [canDeleteSistema, setCanDeleteSistema] = useState(
    initialPermissions.includes(PERMISSIONS.SISTEMAS_DELETE)
  );
  const [canCreateAcceso, setCanCreateAcceso] = useState(
    initialPermissions.includes(PERMISSIONS.ACCESOS_CREATE)
  );
  const [canEditAcceso, setCanEditAcceso] = useState(
    initialPermissions.includes(PERMISSIONS.ACCESOS_UPDATE)
  );
  const [canDeleteAcceso, setCanDeleteAcceso] = useState(
    initialPermissions.includes(PERMISSIONS.ACCESOS_DELETE)
  );
  
  // Cargar datos al montar el componente
  useEffect(() => {
    refreshData();
  }, []);
  
  // Habilitar permisos CRUD cuando el usuario está autenticado
  useEffect(() => {
    if (user?.uid) {
      // Usuario autenticado - permitir todos los permisos CRUD
      setUserPermissions([
        PERMISSIONS.SISTEMAS_CREATE,
        PERMISSIONS.SISTEMAS_UPDATE,
        PERMISSIONS.SISTEMAS_DELETE,
        PERMISSIONS.ACCESOS_CREATE,
        PERMISSIONS.ACCESOS_UPDATE,
        PERMISSIONS.ACCESOS_DELETE,
      ]);
      setCanCreateSistema(true);
      setCanEditSistema(true);
      setCanDeleteSistema(true);
      setCanCreateAcceso(true);
      setCanEditAcceso(true);
      setCanDeleteAcceso(true);
    }
  }, [user?.uid]);
  
  // Dialogs state
  const [createCategoryDialog, setCreateCategoryDialog] = useState(false);
  const [editCategoryDialog, setEditCategoryDialog] = useState(false);
  const [deleteCategoryDialog, setDeleteCategoryDialog] = useState(false);
  const [createAccessDialog, setCreateAccessDialog] = useState(false);
  const [editAccessDialog, setEditAccessDialog] = useState(false);
  const [deleteAccessDialog, setDeleteAccessDialog] = useState(false);
  
  // Selected items
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedAccess, setSelectedAccess] = useState<Access | null>(null);
  
  // Form states - Category
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');
  
  // Form states - Access
  const [accessName, setAccessName] = useState('');
  const [accessDescription, setAccessDescription] = useState('');
  const [accessCategoryId, setAccessCategoryId] = useState('');
  
  // Search
  const [categorySearch, setCategorySearch] = useState('');
  const [accessSearch, setAccessSearch] = useState('');
  
  // ======================== FUNCTIONS ========================
  
  const resetCategoryForm = () => {
    setCategoryName('');
    setCategoryDescription('');
  };
  
  const resetAccessForm = () => {
    setAccessName('');
    setAccessDescription('');
    setAccessCategoryId('');
  };
  
  const loadCategoryData = (category: Category) => {
    setCategoryName(category.name);
    setCategoryDescription(category.description || '');
  };
  
  const loadAccessData = (access: Access) => {
    setAccessName(access.name);
    setAccessDescription(access.description || '');
    setAccessCategoryId(access.categoryId);
  };
  
  const refreshData = async () => {
    setIsLoading(true);
    try {
      console.log('🔄 Iniciando carga de datos...');
      
      const [categoriesResult, accessesResult] = await Promise.all([
        getCategories(),
        getAccesses(),
      ]);
      
      console.log('📦 Categories Result:', categoriesResult);
      console.log('📦 Accesses Result:', accessesResult);
      
      if (categoriesResult.success && categoriesResult.data) {
        console.log('✅ Categories cargadas:', categoriesResult.data.length, categoriesResult.data);
        setCategories(categoriesResult.data);
      } else {
        console.error('❌ Error en categories:', categoriesResult.error);
      }
      
      if (accessesResult.success && accessesResult.data) {
        console.log('✅ Accesses cargados:', accessesResult.data.length, accessesResult.data);
        setAccesses(accessesResult.data);
      } else {
        console.error('❌ Error en accesses:', accessesResult.error);
      }
      
      // Calcular stats
      const cats = categoriesResult.data || [];
      const accs = accessesResult.data || [];
      const accessesByCategory: { [key: string]: number } = {};
      cats.forEach(cat => {
        accessesByCategory[cat.id] = accs.filter(acc => acc.categoryId === cat.id).length;
      });
      
      const calculatedStats = {
        totalCategories: cats.length,
        totalAccesses: accs.length,
        accessesByCategory,
      };
      
      console.log('📊 Stats calculadas:', calculatedStats);
      setStats(calculatedStats);
    } catch (error) {
      console.error('❌ Error en refreshData:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'Error al cargar datos',
      });
    } finally {
      setIsLoading(false);
      console.log('✅ Carga completa');
    }
  };
  
  const handleCreateCategory = async () => {
    if (!categoryName.trim()) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'El nombre de la categoría es requerido',
      });
      return;
    }

    if (!user?.email) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Debes estar autenticado',
      });
      return;
    }
    
    startTransition(async () => {
      try {
        const result = await createCategory({
          name: categoryName,
          description: categoryDescription,
          createdBy: user.email!,
        });
        
        if (result.success) {
          toast({ title: 'Éxito', description: result.message });
          await refreshData();
          setCreateCategoryDialog(false);
          resetCategoryForm();
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error instanceof Error ? error.message : 'Error al crear categoría',
        });
      }
    });
  };
  
  const handleEditCategory = async () => {
    if (!selectedCategory) return;
    
    startTransition(async () => {
      try {
        const result = await updateCategory(selectedCategory.id, {
          name: categoryName,
          description: categoryDescription,
          updatedBy: user?.email || 'unknown',
        });
        
        if (result.success) {
          toast({ title: 'Éxito', description: result.message });
          await refreshData();
          setEditCategoryDialog(false);
          setSelectedCategory(null);
          resetCategoryForm();
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error instanceof Error ? error.message : 'Error al actualizar categoría',
        });
      }
    });
  };
  
  const handleDeleteCategory = async () => {
    if (!selectedCategory) return;
    
    startTransition(async () => {
      try {
        const result = await deleteCategory(selectedCategory.id);
        
        if (result.success) {
          toast({ title: 'Éxito', description: result.message });
          await refreshData();
          setDeleteCategoryDialog(false);
          setSelectedCategory(null);
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error instanceof Error ? error.message : 'Error al eliminar categoría',
        });
      }
    });
  };
  
  const handleCreateAccess = async () => {
    if (!accessName.trim() || !accessCategoryId) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Complete todos los campos requeridos',
      });
      return;
    }
    
    startTransition(async () => {
      try {
        const result = await createAccess({
          name: accessName,
          description: accessDescription,
          categoryId: accessCategoryId,
          createdBy: user?.email || 'unknown',
        });
        
        if (result.success) {
          toast({ title: 'Éxito', description: result.message });
          await refreshData();
          setCreateAccessDialog(false);
          resetAccessForm();
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error instanceof Error ? error.message : 'Error al crear acceso',
        });
      }
    });
  };
  
  const handleEditAccess = async () => {
    if (!selectedAccess) return;
    
    startTransition(async () => {
      try {
        const result = await updateAccess(selectedAccess.id, {
          name: accessName,
          description: accessDescription,
          categoryId: accessCategoryId,
          updatedBy: user?.email || 'unknown',
        });
        
        if (result.success) {
          toast({ title: 'Éxito', description: result.message });
          await refreshData();
          setEditAccessDialog(false);
          setSelectedAccess(null);
          resetAccessForm();
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error instanceof Error ? error.message : 'Error al actualizar acceso',
        });
      }
    });
  };
  
  const handleDeleteAccess = async () => {
    if (!selectedAccess) return;
    
    startTransition(async () => {
      try {
        const result = await deleteAccess(selectedAccess.id);
        
        if (result.success) {
          toast({ title: 'Éxito', description: result.message });
          await refreshData();
          setDeleteAccessDialog(false);
          setSelectedAccess(null);
        } else {
          throw new Error(result.error);
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error instanceof Error ? error.message : 'Error al eliminar acceso',
        });
      }
    });
  };
  
  // Filter data
  const filteredCategories = categories.filter((cat) =>
    cat.name.toLowerCase().includes(categorySearch.toLowerCase())
  );
  
  const filteredAccesses = accesses.filter((acc) =>
    acc.name.toLowerCase().includes(accessSearch.toLowerCase())
  );

  // ======================== RENDER ========================

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      {/* Toolbar */}
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Gestión de Accesos</ToolbarTitle>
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
                  <BreadcrumbPage>Gestión de Accesos</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button onClick={refreshData} disabled={isLoading}>
              <KeenIcon icon="arrows-circle" className="text-base me-1.5" />
              {isLoading ? 'Cargando...' : 'Cargar Datos'}
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      {/* Statistics */}
      <Container>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 lg:gap-7.5">
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-2">
                    Sistemas Externos (Categorías)
                  </p>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">
                    {stats.totalCategories}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20">
                  <KeenIcon icon="category" className="text-2xl text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">
                    Accesos Individuales
                  </p>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-100">
                    {stats.totalAccesses}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                  <KeenIcon icon="key" className="text-2xl text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>

      {/* Main Content */}
      <Container>
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle>Administrar Sistemas y Accesos</CardTitle>
            <CardDescription>
              Gestione las categorías (sistemas externos) y los accesos individuales que las componen
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-2 mb-6">
                <TabsTrigger value="categories">
                  Sistemas Externos ({categories.length})
                </TabsTrigger>
                <TabsTrigger value="accesses">
                  Accesos Individuales ({accesses.length})
                </TabsTrigger>
              </TabsList>

              {/* TAB: Categorías (Sistemas) */}
              <TabsContent value="categories" className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar sistema..."
                      value={categorySearch}
                      onChange={(e) => setCategorySearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button 
                          onClick={() => setCreateCategoryDialog(true)}
                          disabled={!canCreateSistema}
                        >
                          <KeenIcon icon="plus" className="text-base me-1.5" />
                          Nuevo Sistema
                        </Button>
                      </TooltipTrigger>
                      {!canCreateSistema && (
                        <TooltipContent>
                          <p>No tienes permiso para crear sistemas</p>
                          <p className="text-xs text-gray-400">Permiso: {PERMISSIONS.SISTEMAS_CREATE}</p>
                        </TooltipContent>
                      )}
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {filteredCategories.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex items-center justify-center size-16 rounded-2xl bg-gray-100 dark:bg-gray-800">
                        <KeenIcon icon="category" className="text-3xl text-gray-400" />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {categorySearch ? 'No se encontraron sistemas' : 'No hay sistemas registrados'}
                      </p>
                      {!categorySearch && (
                        <Button size="sm" onClick={() => setCreateCategoryDialog(true)}>
                          <KeenIcon icon="plus" className="text-base me-1.5" />
                          Crear Primer Sistema
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
                    <table className="w-full">
                      <thead className="bg-gray-50 dark:bg-gray-900">
                        <tr>
                          <th className="text-left py-3 px-4 text-sm font-semibold">Sistema</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold">Descripción</th>
                          <th className="text-center py-3 px-4 text-sm font-semibold">Accesos</th>
                          <th className="text-center py-3 px-4 text-sm font-semibold">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredCategories.map((category) => (
                          <tr
                            key={category.id}
                            className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900"
                          >
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="flex items-center justify-center size-10 rounded-xl bg-primary/10">
                                  <KeenIcon icon="category" className="text-xl text-primary" />
                                </div>
                                <span className="font-medium">{category.name}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-sm text-muted-foreground">
                              {category.description || 'Sin descripción'}
                            </td>
                            <td className="py-3 px-4 text-center">
                              <Badge variant="outline">
                                {stats.accessesByCategory[category.id] || 0}
                              </Badge>
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center justify-center gap-2">
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        disabled={!canEditSistema}
                                        onClick={() => {
                                          setSelectedCategory(category);
                                          loadCategoryData(category);
                                          setEditCategoryDialog(true);
                                        }}
                                      >
                                        <KeenIcon icon="pencil" className="text-base" />
                                      </Button>
                                    </TooltipTrigger>
                                    {!canEditSistema && (
                                      <TooltipContent>
                                        <p>No tienes permiso para editar sistemas</p>
                                      </TooltipContent>
                                    )}
                                  </Tooltip>
                                </TooltipProvider>
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        disabled={!canDeleteSistema}
                                        onClick={() => {
                                          setSelectedCategory(category);
                                          setDeleteCategoryDialog(true);
                                        }}
                                      >
                                        <KeenIcon icon="trash" className="text-base text-destructive" />
                                      </Button>
                                    </TooltipTrigger>
                                    {!canDeleteSistema && (
                                      <TooltipContent>
                                        <p>No tienes permiso para eliminar sistemas</p>
                                      </TooltipContent>
                                    )}
                                  </Tooltip>
                                </TooltipProvider>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>

              {/* TAB: Accesos */}
              <TabsContent value="accesses" className="space-y-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="relative flex-1 max-w-md">
                    <SearchIcon className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar acceso..."
                      value={accessSearch}
                      onChange={(e) => setAccessSearch(e.target.value)}
                      className="pl-9"
                    />
                  </div>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button 
                          onClick={() => setCreateAccessDialog(true)}
                          disabled={!canCreateAcceso}
                        >
                          <KeenIcon icon="plus" className="text-base me-1.5" />
                          Nuevo Acceso
                        </Button>
                      </TooltipTrigger>
                      {!canCreateAcceso && (
                        <TooltipContent>
                          <p>No tienes permiso para crear accesos</p>
                          <p className="text-xs text-gray-400">Permiso: {PERMISSIONS.ACCESOS_CREATE}</p>
                        </TooltipContent>
                      )}
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {filteredAccesses.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex items-center justify-center size-16 rounded-2xl bg-gray-100 dark:bg-gray-800">
                        <KeenIcon icon="key" className="text-3xl text-gray-400" />
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {accessSearch ? 'No se encontraron accesos' : 'No hay accesos registrados'}
                      </p>
                      {!accessSearch && (
                        <Button size="sm" onClick={() => setCreateAccessDialog(true)}>
                          <KeenIcon icon="plus" className="text-base me-1.5" />
                          Crear Primer Acceso
                        </Button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-700">
                    <table className="w-full">
                      <thead className="bg-gray-50 dark:bg-gray-900">
                        <tr>
                          <th className="text-left py-3 px-4 text-sm font-semibold">Acceso</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold">Sistema</th>
                          <th className="text-left py-3 px-4 text-sm font-semibold">Descripción</th>
                          <th className="text-center py-3 px-4 text-sm font-semibold">Acciones</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredAccesses.map((access) => (
                          <tr
                            key={access.id}
                            className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-900"
                          >
                            <td className="py-3 px-4">
                              <div className="flex items-center gap-3">
                                <div className="flex items-center justify-center size-10 rounded-xl bg-green-500/10">
                                  <KeenIcon icon="key" className="text-xl text-green-600" />
                                </div>
                                <span className="font-medium">{access.name}</span>
                              </div>
                            </td>
                            <td className="py-3 px-4">
                              <Badge variant="outline">{access.categoryName}</Badge>
                            </td>
                            <td className="py-3 px-4 text-sm text-muted-foreground">
                              {access.description || 'Sin descripción'}
                            </td>
                            <td className="py-3 px-4">
                              <div className="flex items-center justify-center gap-2">
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        disabled={!canEditAcceso}
                                        onClick={() => {
                                          setSelectedAccess(access);
                                          loadAccessData(access);
                                          setEditAccessDialog(true);
                                        }}
                                      >
                                        <KeenIcon icon="pencil" className="text-base" />
                                      </Button>
                                    </TooltipTrigger>
                                    {!canEditAcceso && (
                                      <TooltipContent>
                                        <p>No tienes permiso para editar accesos</p>
                                      </TooltipContent>
                                    )}
                                  </Tooltip>
                                </TooltipProvider>
                                <TooltipProvider>
                                  <Tooltip>
                                    <TooltipTrigger asChild>
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        disabled={!canDeleteAcceso}
                                        onClick={() => {
                                          setSelectedAccess(access);
                                          setDeleteAccessDialog(true);
                                        }}
                                      >
                                        <KeenIcon icon="trash" className="text-base text-destructive" />
                                      </Button>
                                    </TooltipTrigger>
                                    {!canDeleteAcceso && (
                                      <TooltipContent>
                                        <p>No tienes permiso para eliminar accesos</p>
                                      </TooltipContent>
                                    )}
                                  </Tooltip>
                                </TooltipProvider>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </Container>

      {/* Create Category Dialog */}
      <Dialog open={createCategoryDialog} onOpenChange={setCreateCategoryDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear Nuevo Sistema Externo</DialogTitle>
            <DialogDescription>
              Registra un nuevo sistema externo (categoría) para agrupar accesos
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="create-category-name">
                Nombre del Sistema <span className="text-destructive">*</span>
              </Label>
              <Input
                id="create-category-name"
                placeholder="ej: Cortex XDR"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-category-description">Descripción</Label>
              <Textarea
                id="create-category-description"
                placeholder="Descripción del sistema..."
                value={categoryDescription}
                onChange={(e) => setCategoryDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateCategoryDialog(false);
                resetCategoryForm();
              }}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button onClick={handleCreateCategory} disabled={isPending}>
              {isPending ? 'Creando...' : 'Crear Sistema'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Category Dialog */}
      <Dialog open={editCategoryDialog} onOpenChange={setEditCategoryDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Sistema</DialogTitle>
            <DialogDescription>
              Actualiza la información del sistema {selectedCategory?.name}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-category-name">Nombre del Sistema</Label>
              <Input
                id="edit-category-name"
                value={categoryName}
                onChange={(e) => setCategoryName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-category-description">Descripción</Label>
              <Textarea
                id="edit-category-description"
                value={categoryDescription}
                onChange={(e) => setCategoryDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditCategoryDialog(false);
                setSelectedCategory(null);
                resetCategoryForm();
              }}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button onClick={handleEditCategory} disabled={isPending}>
              {isPending ? 'Actualizando...' : 'Actualizar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Category Dialog */}
      <AlertDialog open={deleteCategoryDialog} onOpenChange={setDeleteCategoryDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará el sistema <strong>{selectedCategory?.name}</strong> y todos sus accesos asociados.
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setDeleteCategoryDialog(false);
                setSelectedCategory(null);
              }}
              disabled={isPending}
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteCategory} disabled={isPending}>
              {isPending ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Create Access Dialog */}
      <Dialog open={createAccessDialog} onOpenChange={setCreateAccessDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Crear Nuevo Acceso</DialogTitle>
            <DialogDescription>
              Registra un nuevo acceso individual para un sistema externo
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="create-access-name">
                Nombre del Acceso <span className="text-destructive">*</span>
              </Label>
              <Input
                id="create-access-name"
                placeholder="ej: Ver Incidentes"
                value={accessName}
                onChange={(e) => setAccessName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-access-category">
                Sistema <span className="text-destructive">*</span>
              </Label>
              <Select value={accessCategoryId} onValueChange={setAccessCategoryId}>
                <SelectTrigger id="create-access-category">
                  <SelectValue placeholder="Seleccionar sistema" />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="create-access-description">Descripción</Label>
              <Textarea
                id="create-access-description"
                placeholder="Descripción del acceso..."
                value={accessDescription}
                onChange={(e) => setAccessDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateAccessDialog(false);
                resetAccessForm();
              }}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button onClick={handleCreateAccess} disabled={isPending}>
              {isPending ? 'Creando...' : 'Crear Acceso'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Access Dialog */}
      <Dialog open={editAccessDialog} onOpenChange={setEditAccessDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Editar Acceso</DialogTitle>
            <DialogDescription>
              Actualiza la información del acceso {selectedAccess?.name}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-access-name">Nombre del Acceso</Label>
              <Input
                id="edit-access-name"
                value={accessName}
                onChange={(e) => setAccessName(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-access-category">Sistema</Label>
              <Select value={accessCategoryId} onValueChange={setAccessCategoryId}>
                <SelectTrigger id="edit-access-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((cat) => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="edit-access-description">Descripción</Label>
              <Textarea
                id="edit-access-description"
                value={accessDescription}
                onChange={(e) => setAccessDescription(e.target.value)}
                rows={3}
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditAccessDialog(false);
                setSelectedAccess(null);
                resetAccessForm();
              }}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button onClick={handleEditAccess} disabled={isPending}>
              {isPending ? 'Actualizando...' : 'Actualizar'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Access Dialog */}
      <AlertDialog open={deleteAccessDialog} onOpenChange={setDeleteAccessDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>¿Estás seguro?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta acción eliminará el acceso <strong>{selectedAccess?.name}</strong>.
              Esta acción no se puede deshacer.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              onClick={() => {
                setDeleteAccessDialog(false);
                setSelectedAccess(null);
              }}
              disabled={isPending}
            >
              Cancelar
            </AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteAccess} disabled={isPending}>
              {isPending ? 'Eliminando...' : 'Eliminar'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
