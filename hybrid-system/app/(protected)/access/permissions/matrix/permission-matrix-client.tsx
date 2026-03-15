/**
 * Cliente de Matriz de Permisos - Metronic Design
 * Visualización de 91 permisos agrupados por recurso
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
  exportPermissionsCSV,
  exportPermissionsExcel,
  exportPermissionsPDF,
} from '@/lib/export-utils';

// ======================== INTERFACES ========================

interface Permission {
  id: string;
  code: string;
  name: string;
  description: string;
  systemId: string;
  resource: string;
  action: string;
  category: 'read' | 'write' | 'admin';
  isPrivileged: boolean;
  createdAt: string;
}

interface Resource {
  id: string;
  code: string;
  name: string;
  description: string;
  systemId: string;
  createdAt: string;
}

interface System {
  id: string;
  code: string;
  name: string;
  description: string;
  createdAt: string;
}

interface PermissionMatrixClientProps {
  initialPermissions: Permission[];
  initialResources: Resource[];
  initialSystems: System[];
}

// ======================== COMPONENT ========================

export function PermissionMatrixClient({
  initialPermissions,
  initialResources,
  initialSystems,
}: PermissionMatrixClientProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();

  // ======================== STATE ========================
  
  const [permissions] = useState<Permission[]>(initialPermissions);
  const [resources] = useState<Resource[]>(initialResources);
  const [systems] = useState<System[]>(initialSystems);
  
  const [selectedSystem, setSelectedSystem] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('');
  const [exportSystemId, setExportSystemId] = useState('all');
  const [expandedResources, setExpandedResources] = useState<string[]>([]);
  
  // Paginación
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  // ======================== COMPUTED VALUES ========================
  
  // Filtrar permisos por sistema, categoría y búsqueda
  const filteredPermissions = permissions.filter(perm => {
    const matchesSystem = selectedSystem === 'all' || perm.systemId === selectedSystem;
    const matchesCategory = selectedCategory === 'all' || perm.category === selectedCategory;
    const matchesSearch = searchTerm === '' || 
      perm.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      perm.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      perm.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSystem && matchesCategory && matchesSearch;
  });

  // Filtrar recursos que tienen permisos filtrados
  const filteredResources = resources.filter(resource => {
    const hasPermissions = filteredPermissions.some(perm => perm.resource === resource.code);
    return hasPermissions;
  });

  // Paginación de recursos
  const totalPages = Math.ceil(filteredResources.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedResources = filteredResources.slice(startIndex, endIndex);

  // Agrupar permisos por código de recurso
  const permissionsByResource = filteredPermissions.reduce((acc, perm) => {
    if (!acc[perm.resource]) {
      acc[perm.resource] = [];
    }
    acc[perm.resource].push(perm);
    return acc;
  }, {} as Record<string, Permission[]>);

  // ======================== STATS ========================
  
  const totalPermissions = filteredPermissions.length;
  const readPermissions = filteredPermissions.filter(p => p.category === 'read').length;
  const writePermissions = filteredPermissions.filter(p => p.category === 'write').length;
  const adminPermissions = filteredPermissions.filter(p => p.category === 'admin').length;
  const privilegedPermissions = filteredPermissions.filter(p => p.isPrivileged).length;

  // ======================== HANDLERS ========================
  
  const getCategoryColor = (category: string) => {
    switch (category) {
      case 'read':
        return 'bg-info-light text-info border-info';
      case 'write':
        return 'bg-success-light text-success border-success';
      case 'admin':
        return 'bg-danger-light text-danger border-danger';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-300';
    }
  };

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case 'read': return 'eye';
      case 'write': return 'pencil';
      case 'admin': return 'setting-2';
      default: return 'shield';
    }
  };

  const toggleResource = (resourceCode: string) => {
    setExpandedResources(prev => 
      prev.includes(resourceCode)
        ? prev.filter(code => code !== resourceCode)
        : [...prev, resourceCode]
    );
  };

  const toggleAllResources = () => {
    if (expandedResources.length === filteredResources.length) {
      setExpandedResources([]);
    } else {
      setExpandedResources(filteredResources.map(r => r.code));
    }
  };

  const handleExport = async () => {
    if (!exportFormat) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Por favor selecciona un formato de exportación.',
      });
      return;
    }

    startTransition(async () => {
      try {
        // Filtrar permisos por sistema si no es "all"
        const permissionsToExport = exportSystemId === 'all'
          ? permissions
          : permissions.filter(p => p.systemId === exportSystemId);

        // Obtener nombre del sistema para el mensaje
        const systemName = exportSystemId === 'all'
          ? 'Todos los Sistemas'
          : systems.find(s => s.id === exportSystemId)?.name || 'Sistema';

        // Exportar según el formato
        if (exportFormat === 'csv') {
          exportPermissionsCSV(permissionsToExport, resources, systems);
          toast({
            title: 'Exportado a CSV',
            description: `Matriz de permisos (${systemName}) exportada exitosamente.`,
          });
        } else if (exportFormat === 'excel') {
          exportPermissionsExcel(permissionsToExport, resources, systems);
          toast({
            title: 'Exportado a Excel',
            description: `Matriz de permisos (${systemName}) exportada exitosamente.`,
          });
        } else if (exportFormat === 'pdf') {
          exportPermissionsPDF(permissionsToExport, resources, systems);
          toast({
            title: 'Exportado a PDF',
            description: `Matriz de permisos (${systemName}) exportada exitosamente.`,
          });
        }

        setExportDialogOpen(false);
        setExportFormat('');
        setExportSystemId('all');
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error instanceof Error ? error.message : 'Error al exportar matriz de permisos',
        });
      }
    });
  };

  // ======================== RENDER ========================

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Matriz de Permisos</ToolbarTitle>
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
                  <BreadcrumbPage>Matriz de Permisos</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setExportDialogOpen(true)}
            >
              <KeenIcon icon="exit-down" className="text-base me-2" />
              Exportar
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
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-2">Total Permisos</p>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{totalPermissions}</p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20">
                  <KeenIcon icon="shield-tick" className="text-2xl text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-cyan-50 to-teal-50 dark:from-cyan-950/30 dark:to-teal-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-cyan-700 dark:text-cyan-400 mb-2">Lectura</p>
                  <p className="text-3xl font-bold text-cyan-900 dark:text-cyan-100">{readPermissions}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="h-1.5 w-16 bg-cyan-200 dark:bg-cyan-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-cyan-600 dark:bg-cyan-400 rounded-full transition-all"
                        style={{ width: `${totalPermissions > 0 ? (readPermissions / totalPermissions) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-cyan-700 dark:text-cyan-400">
                      {totalPermissions > 0 ? Math.round((readPermissions / totalPermissions) * 100) : 0}%
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-cyan-500/10 dark:bg-cyan-500/20">
                  <KeenIcon icon="eye" className="text-2xl text-cyan-600 dark:text-cyan-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">Escritura</p>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-100">{writePermissions}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="h-1.5 w-16 bg-green-200 dark:bg-green-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-green-600 dark:bg-green-400 rounded-full transition-all"
                        style={{ width: `${totalPermissions > 0 ? (writePermissions / totalPermissions) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-green-700 dark:text-green-400">
                      {totalPermissions > 0 ? Math.round((writePermissions / totalPermissions) * 100) : 0}%
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                  <KeenIcon icon="pencil" className="text-2xl text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-2">Administración</p>
                  <p className="text-3xl font-bold text-amber-900 dark:text-amber-100">{adminPermissions}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="h-1.5 w-16 bg-amber-200 dark:bg-amber-900 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-amber-600 dark:bg-amber-400 rounded-full transition-all"
                        style={{ width: `${totalPermissions > 0 ? (adminPermissions / totalPermissions) * 100 : 0}%` }}
                      />
                    </div>
                    <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                      {totalPermissions > 0 ? Math.round((adminPermissions / totalPermissions) * 100) : 0}%
                    </span>
                  </div>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20">
                  <KeenIcon icon="setting-2" className="text-2xl text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700 dark:text-purple-400 mb-2">Privilegiados</p>
                  <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{privilegedPermissions}</p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-purple-500/10 dark:bg-purple-500/20">
                  <KeenIcon icon="shield-cross" className="text-2xl text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Permissions List */}
        <div className="mt-5">
        <Card className="shadow-lg border-0">
          <CardHeader className="border-b bg-gradient-to-r from-gray-50 to-gray-100/50 dark:from-gray-900 dark:to-gray-800/50">
            <div className="flex flex-col gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {/* System Filter */}
                <Select value={selectedSystem} onValueChange={setSelectedSystem}>
                  <SelectTrigger className="w-[200px] h-10">
                    <SelectValue placeholder="Sistema" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los Sistemas</SelectItem>
                    {systems.map(system => (
                      <SelectItem key={system.id} value={system.code}>
                        {system.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                {/* Category Filter */}
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-[200px] h-10">
                    <SelectValue placeholder="Categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las Categorías</SelectItem>
                    <SelectItem value="read">Lectura</SelectItem>
                    <SelectItem value="write">Escritura</SelectItem>
                    <SelectItem value="admin">Administración</SelectItem>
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
                    placeholder="Buscar permisos..."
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
            {paginatedResources.length === 0 ? (
              <div className="p-12 text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-4 bg-gray-100 dark:bg-gray-800 rounded-full">
                    <KeenIcon icon="search-list" className="text-4xl text-gray-400" />
                  </div>
                </div>
                <p className="text-lg font-medium text-gray-600 dark:text-gray-400">
                  {searchTerm ? 'No se encontraron permisos' : 'No hay permisos disponibles'}
                </p>
                <p className="text-sm text-gray-500 dark:text-gray-500 mt-1">
                  {searchTerm ? 'Intenta con otros términos de búsqueda' : 'Los permisos aparecerán aquí una vez configurados'}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100 dark:divide-gray-800">
                {paginatedResources.map((resource) => {
                  const resourcePerms = permissionsByResource[resource.code] || [];
                  const isExpanded = expandedResources.includes(resource.code);

                  return (
                    <div key={resource.id} className="hover:bg-gray-50 dark:hover:bg-gray-900/50 transition-colors">
                      <div 
                        className="p-4 cursor-pointer flex items-center justify-between"
                        onClick={() => toggleResource(resource.code)}
                      >
                        <div className="flex items-center gap-4">
                          <div className="relative">
                            <div className="size-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold text-sm shadow-lg">
                              <KeenIcon icon="element-11" className="text-xl text-white" />
                            </div>
                          </div>
                          <div>
                            <p className="font-semibold text-gray-900 dark:text-gray-100">
                              {resource.name}
                            </p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">{resource.code}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <Badge variant="secondary" className="font-semibold">
                            {resourcePerms.length} permisos
                          </Badge>
                          <KeenIcon 
                            icon={isExpanded ? "up" : "down"} 
                            className="text-lg text-gray-400" 
                          />
                        </div>
                      </div>

                      {isExpanded && (
                        <div className="px-4 pb-4 pt-2 bg-gray-50/50 dark:bg-gray-900/20">
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {resourcePerms.map((perm) => {
                              const categoryColors = {
                                read: 'from-cyan-50 to-teal-50 dark:from-cyan-950/30 dark:to-teal-950/30 border-cyan-200 dark:border-cyan-800',
                                write: 'from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30 border-green-200 dark:border-green-800',
                                admin: 'from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30 border-amber-200 dark:border-amber-800',
                              };

                              return (
                                <div
                                  key={perm.id}
                                  className={`flex items-start gap-3 p-3 rounded-lg border bg-gradient-to-br ${categoryColors[perm.category as keyof typeof categoryColors]} hover:shadow-md transition-all group`}
                                >
                                  <div className="flex items-center justify-center size-8 rounded flex-shrink-0">
                                    <KeenIcon 
                                      icon={getCategoryIcon(perm.category)} 
                                      className={`text-lg ${
                                        perm.category === 'read' ? 'text-cyan-600 dark:text-cyan-400' :
                                        perm.category === 'write' ? 'text-green-600 dark:text-green-400' :
                                        'text-amber-600 dark:text-amber-400'
                                      }`}
                                    />
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-start justify-between gap-2 mb-1">
                                      <p className="text-sm font-semibold leading-tight text-gray-900 dark:text-gray-100">{perm.name}</p>
                                      {perm.isPrivileged && (
                                        <Badge variant="destructive" appearance="light" className="text-xs">
                                          <KeenIcon icon="lock" className="text-xs me-1" />
                                          Privilegiado
                                        </Badge>
                                      )}
                                    </div>
                                    <p className="text-xs text-gray-500 dark:text-gray-400 font-mono mb-2">{perm.code}</p>
                                    {perm.description && (
                                      <p className="text-xs text-gray-600 dark:text-gray-300 line-clamp-2">{perm.description}</p>
                                    )}
                                    <div className="mt-2">
                                      <Badge 
                                        variant={
                                          perm.category === 'read' ? 'info' :
                                          perm.category === 'write' ? 'success' :
                                          'warning'
                                        }
                                        appearance="light"
                                        className="text-xs"
                                      >
                                        <BadgeDot />
                                        {perm.category === 'read' ? 'Lectura' : perm.category === 'write' ? 'Escritura' : 'Administración'}
                                      </Badge>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
          
          {/* Paginación */}
          {filteredResources.length > 0 && (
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
                    {startIndex + 1}-{Math.min(endIndex, filteredResources.length)} de {filteredResources.length}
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

      {/* EXPORT DIALOG */}
      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Exportar Matriz de Permisos</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid gap-2">
              <Label htmlFor="export-system-select">
                Seleccionar Sistema
              </Label>
              <Select value={exportSystemId} onValueChange={setExportSystemId}>
                <SelectTrigger id="export-system-select">
                  <SelectValue placeholder="Seleccionar sistema" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los Sistemas</SelectItem>
                  {systems.map(system => {
                    const systemPermissions = permissions.filter(p => p.systemId === system.id);
                    return (
                      <SelectItem key={system.id} value={system.id}>
                        {system.name} ({systemPermissions.length} permisos)
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>
              {exportSystemId !== 'all' && (
                <p className="text-xs text-muted-foreground mt-1">
                  Se exportará la matriz del sistema con todos sus permisos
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
              setExportSystemId('all');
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
