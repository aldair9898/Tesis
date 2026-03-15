/**
 * Asignación de Permisos por Nivel - Cliente
 * Tabla interactiva para asignar permisos a cada nivel (Diseño réplica de Matriz de Permisos)
 */

'use client';

import { useState, useTransition, useEffect } from 'react';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions } from '@/components/common/toolbar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { saveLevelPermissions, getAllLevelPermissions } from '@/app/actions/access-control-actions';

interface Permission {
  id: string;
  code: string;
  name: string;
  description: string;
  resource: string;
  systemId: string;
  category: 'read' | 'write' | 'admin';
}

interface System {
  id: string;
  code: string;
  name: string;
  description: string;
}

interface LevelPermissionsClientProps {
  initialPermissions: Permission[];
  initialSystems: System[];
  initialLevelPermissions?: Record<string, string[]>;
}

// Niveles de acceso con colores
const ACCESS_LEVELS = [
  { code: 'SA', name: 'Super Administrador', color: 'bg-danger-light text-danger', icon: 'star' },
  { code: 'A', name: 'Administrador', color: 'bg-warning-light text-warning', icon: 'shield-star' },
  { code: 'RW', name: 'Lectura/Escritura', color: 'bg-success-light text-success', icon: 'pencil' },
  { code: 'R', name: 'Lectura', color: 'bg-info-light text-info', icon: 'eye' },
  { code: 'AU', name: 'Auditor', color: 'bg-secondary-light text-secondary', icon: 'magnifier' },
  { code: 'X', name: 'Sin Acceso', color: 'bg-gray-light text-gray-700', icon: 'lock' },
];

export function LevelPermissionsClient({
  initialPermissions,
  initialSystems,
  initialLevelPermissions = {},
}: LevelPermissionsClientProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedSystem, setSelectedSystem] = useState<string>('accessmatrix');
  const [selectedResource, setSelectedResource] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedResources, setExpandedResources] = useState<string[]>([]);

  // Estado para almacenar qué permisos tiene cada nivel (inicializar con datos guardados)
  const [levelPermissions, setLevelPermissions] = useState<Record<string, Set<string>>>(() => {
    return {
      SA: new Set(initialLevelPermissions.SA || []),
      A: new Set(initialLevelPermissions.A || []),
      RW: new Set(initialLevelPermissions.RW || []),
      R: new Set(initialLevelPermissions.R || []),
      AU: new Set(initialLevelPermissions.AU || []),
      X: new Set(initialLevelPermissions.X || []),
    };
  });

  // Recargar permisos cuando cambia el sistema seleccionado
  useEffect(() => {
    const loadLevelPermissions = async () => {
      try {
        const result = await getAllLevelPermissions(selectedSystem);
        if (result.success && result.data) {
          setLevelPermissions({
            SA: new Set(result.data.SA || []),
            A: new Set(result.data.A || []),
            RW: new Set(result.data.RW || []),
            R: new Set(result.data.R || []),
            AU: new Set(result.data.AU || []),
            X: new Set(result.data.X || []),
          });
        }
      } catch (error) {
        console.error('Error loading level permissions:', error);
      }
    };

    loadLevelPermissions();
  }, [selectedSystem]);

  // Filtrar permisos por sistema, recurso, categoría y búsqueda
  const filteredPermissions = initialPermissions.filter(perm => {
    const matchesSystem = selectedSystem === 'all' || perm.systemId === selectedSystem;
    const matchesResource = selectedResource === 'all' || perm.resource === selectedResource;
    const matchesCategory = selectedCategory === 'all' || perm.category === selectedCategory;
    const matchesSearch = searchTerm === '' || 
      perm.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      perm.code.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesSystem && matchesResource && matchesCategory && matchesSearch;
  });

  // Recursos únicos del sistema seleccionado
  const filteredResources = Array.from(new Set(filteredPermissions.map(p => p.resource)));

  // Agrupar permisos por recurso
  const permissionsByResource = filteredPermissions.reduce((acc, perm) => {
    if (!acc[perm.resource]) {
      acc[perm.resource] = [];
    }
    acc[perm.resource].push(perm);
    return acc;
  }, {} as Record<string, Permission[]>);

  // Stats
  const totalPermissions = filteredPermissions.length;
  const readPermissions = filteredPermissions.filter(p => p.category === 'read').length;
  const writePermissions = filteredPermissions.filter(p => p.category === 'write').length;
  const adminPermissions = filteredPermissions.filter(p => p.category === 'admin').length;

  const handlePermissionChange = (permissionId: string, level: string, checked: boolean) => {
    setLevelPermissions(prev => {
      const newSet = new Set(prev[level]);
      if (checked) {
        newSet.add(permissionId);
      } else {
        newSet.delete(permissionId);
      }
      return {
        ...prev,
        [level]: newSet,
      };
    });
  };

  const handleSelectAllForLevel = (level: string) => {
    setLevelPermissions(prev => {
      const newSet = new Set(filteredPermissions.map(p => p.id));
      return {
        ...prev,
        [level]: newSet,
      };
    });
  };

  const handleClearAllForLevel = (level: string) => {
    setLevelPermissions(prev => {
      return {
        ...prev,
        [level]: new Set(),
      };
    });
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
      setExpandedResources(filteredResources);
    }
  };

  const handleSave = async () => {
    startTransition(async () => {
      try {
        const permissionsData = Object.entries(levelPermissions).reduce((acc, [level, permissions]) => {
          acc[level] = Array.from(permissions);
          return acc;
        }, {} as Record<string, string[]>);

        const result = await saveLevelPermissions({
          levelPermissions: permissionsData,
          system: selectedSystem,
        });

        if (result.success) {
          toast({
            title: 'Éxito',
            description: 'Permisos guardados exitosamente',
          });
        } else {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: result.error || 'Error al guardar permisos',
          });
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Error al guardar permisos',
        });
      }
    });
  };

  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Asignación de Permisos por Nivel</ToolbarTitle>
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
                  <BreadcrumbPage>Asignación de Permisos</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button
              onClick={handleSave}
              disabled={isPending}
              size="sm"
            >
              <KeenIcon icon="check" className="text-base me-2" />
              {isPending ? 'Guardando...' : 'Guardar Cambios'}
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

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-cyan-50 to-blue-50 dark:from-cyan-950/30 dark:to-blue-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-cyan-700 dark:text-cyan-400 mb-2">Lectura</p>
                  <p className="text-3xl font-bold text-cyan-900 dark:text-cyan-100">{readPermissions}</p>
                  <p className="text-xs text-cyan-600 dark:text-cyan-500 mt-2">{Math.round(readPermissions / totalPermissions * 100)}%</p>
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
                  <p className="text-xs text-green-600 dark:text-green-500 mt-2">{Math.round(writePermissions / totalPermissions * 100)}%</p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                  <KeenIcon icon="pencil" className="text-2xl text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-orange-50 to-red-50 dark:from-orange-950/30 dark:to-red-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-orange-700 dark:text-orange-400 mb-2">Administración</p>
                  <p className="text-3xl font-bold text-orange-900 dark:text-orange-100">{adminPermissions}</p>
                  <p className="text-xs text-orange-600 dark:text-orange-500 mt-2">{Math.round(adminPermissions / totalPermissions * 100)}%</p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-orange-500/10 dark:bg-orange-500/20">
                  <KeenIcon icon="setting-2" className="text-2xl text-orange-600 dark:text-orange-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700 dark:text-purple-400 mb-2">Niveles Asignados</p>
                  <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{Object.values(levelPermissions).filter(s => s.size > 0).length}</p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-purple-500/10 dark:bg-purple-500/20">
                  <KeenIcon icon="layers" className="text-2xl text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>

      {/* Filtros */}
      <Container>
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle>Filtros</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="system">Sistema</Label>
                <Select value={selectedSystem} onValueChange={setSelectedSystem}>
                  <SelectTrigger id="system">
                    <SelectValue placeholder="Seleccionar sistema" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los Sistemas</SelectItem>
                    <SelectItem value="accessmatrix">Access Matrix</SelectItem>
                    {initialSystems
                      .filter(sys => sys.code !== 'accessmatrix')
                      .map(sys => (
                        <SelectItem key={sys.id} value={sys.code || sys.id}>
                          {sys.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="category">Categoría</Label>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger id="category">
                    <SelectValue placeholder="Todas las Categorías" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las Categorías</SelectItem>
                    <SelectItem value="read">Lectura</SelectItem>
                    <SelectItem value="write">Escritura</SelectItem>
                    <SelectItem value="admin">Administración</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="resource">Recurso</Label>
                <Select value={selectedResource} onValueChange={setSelectedResource}>
                  <SelectTrigger id="resource">
                    <SelectValue placeholder="Todos los Recursos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los Recursos</SelectItem>
                    {filteredResources.map(res => (
                      <SelectItem key={res} value={res}>
                        {res}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="search">Buscar</Label>
                <Input
                  id="search"
                  placeholder="Nombre o código..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </Container>

      {/* Tabla de Permisos */}
      <Container>
        <Card className="border-0 shadow-lg">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>
              Matriz de Permisos por Nivel ({filteredPermissions.length} permisos)
            </CardTitle>
            <Button
              variant="outline"
              size="sm"
              onClick={toggleAllResources}
            >
              <KeenIcon icon={expandedResources.length === filteredResources.length ? 'minimize' : 'maximize'} className="text-base me-2" />
              {expandedResources.length === filteredResources.length ? 'Contraer Todo' : 'Expandir Todo'}
            </Button>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="border-b bg-gray-50 dark:bg-gray-800/50">
                    <th className="text-left p-3 font-semibold text-sm min-w-[250px] text-gray-900 dark:text-gray-100">
                      Permiso
                    </th>
                    {ACCESS_LEVELS.map(level => (
                      <th key={level.code} className="text-center p-3 font-semibold text-sm min-w-[100px]">
                        <div className={`inline-block ${level.color} rounded-full px-2 py-1 text-xs font-semibold`}>
                          {level.code}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(permissionsByResource).length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-6 text-center text-gray-500">
                        <KeenIcon icon="magnifier" className="text-4xl mx-auto mb-2 opacity-50" />
                        <p>No hay permisos disponibles con los filtros seleccionados</p>
                      </td>
                    </tr>
                  ) : (
                    Object.entries(permissionsByResource).map(([resource, perms]) => (
                      <React.Fragment key={resource}>
                        <tr className="bg-gray-50 dark:bg-gray-800/30 border-b hover:bg-gray-100 dark:hover:bg-gray-800/50 cursor-pointer" onClick={() => toggleResource(resource)}>
                          <td colSpan={7} className="p-3">
                            <div className="flex items-center gap-2 font-semibold text-sm text-gray-900 dark:text-gray-100">
                              <KeenIcon 
                                icon={expandedResources.includes(resource) ? 'minus' : 'plus'} 
                                className="text-base text-gray-600 dark:text-gray-400" 
                              />
                              <span>📦 {resource}</span>
                              <span className="text-xs font-normal text-gray-600 dark:text-gray-400">({perms.length})</span>
                            </div>
                          </td>
                        </tr>
                        {expandedResources.includes(resource) && perms.map(perm => (
                          <tr key={perm.id} className="border-b hover:bg-gray-50 dark:hover:bg-gray-800/50">
                            <td className="p-3 text-sm">
                              <div className="space-y-1">
                                <div className="font-medium text-gray-900 dark:text-gray-100">{perm.name}</div>
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-gray-600 dark:text-gray-400">{perm.code}</span>
                                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${perm.category === 'read' ? 'bg-info-light text-info' : perm.category === 'write' ? 'bg-success-light text-success' : 'bg-danger-light text-danger'}`}>
                                    {perm.category}
                                  </span>
                                </div>
                              </div>
                            </td>
                            {ACCESS_LEVELS.map(level => (
                              <td key={`${perm.id}-${level.code}`} className="text-center p-3">
                                <input
                                  type="checkbox"
                                  checked={levelPermissions[level.code].has(perm.id)}
                                  onChange={(e) => handlePermissionChange(perm.id, level.code, e.target.checked)}
                                  className="w-5 h-5 rounded cursor-pointer"
                                />
                              </td>
                            ))}
                          </tr>
                        ))}
                      </React.Fragment>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Botones de acción rápida */}
            {filteredPermissions.length > 0 && (
              <div className="mt-6 p-4 bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700">
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">Acciones Rápidas por Nivel:</p>
                <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
                  {ACCESS_LEVELS.map(level => (
                    <div key={level.code} className="flex gap-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleSelectAllForLevel(level.code)}
                        className="text-xs flex-1"
                      >
                        <KeenIcon icon="check" className="text-base me-1" />
                        {level.code}
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleClearAllForLevel(level.code)}
                        className="text-xs flex-1"
                      >
                        <KeenIcon icon="close" className="text-base" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </Container>
    </>
  );
}

import React from 'react';
