'use client';

import { useState, useMemo } from 'react';
import { Container } from '@/components/common/container';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { KeenIcon } from '@/components/keenicons';
import { useToast } from '@/hooks/use-toast';
import { type UserActivity, getUserActivity } from '@/app/actions/security-actions';
import { formatDateTime, formatDateTimeLong, translateAction, getActionIcon, getActionColor } from '@/lib/security-utils';
import {
  Activity,
  Clock,
  TrendingUp,
  AlertCircle,
} from 'lucide-react';
import { ACTIVITY_ACTION_OPTIONS, MAX_ACTIVITY_RECORDS, MESSAGES } from './constants';

// Mapeo de acciones reales a categorías de filtro
// Solo actividades de gestión de usuarios: crear, actualizar, eliminar
// Los intentos de login van al módulo "Intentos de Acceso"
const ACTION_CATEGORY_MAP: Record<string, string> = {
  'USER_CREATED': 'crear',
  'USER_UPDATED': 'actualizar',
  'USER_DEACTIVATED': 'actualizar',
  'USER_REACTIVATED': 'actualizar',
  'USER_DELETED': 'eliminar',
  'PASSWORD_RESET': 'actualizar',
  'MFA_ENABLED': 'actualizar',
  'MFA_DISABLED': 'actualizar',
  'USER_UNLOCKED': 'actualizar',
  'SYSTEM_UNLOCKED': 'actualizar',
  'SYSTEM_PASSWORD_CHANGED': 'actualizar',
};

function getActionCategory(action: string): string {
  return ACTION_CATEGORY_MAP[action] || 'ver';
}

interface SecurityActivityClientProps {
  initialActivities: UserActivity[];
}

export function SecurityActivityClient({ initialActivities }: SecurityActivityClientProps) {
  const { toast } = useToast();
  const [activities, setActivities] = useState<UserActivity[]>(initialActivities);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('');
  const [exportFilterAction, setExportFilterAction] = useState('all');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<UserActivity | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedActivityId, setExpandedActivityId] = useState<string | null>(null);

  // Función para refrescar datos
  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const newActivities = await getUserActivity(MAX_ACTIVITY_RECORDS);
      setActivities(newActivities);
      toast({
        title: 'Actualizado',
        description: MESSAGES.ACTIVITY_UPDATED.replace('{count}', newActivities.length.toString()),
      });
    } catch (error) {
      console.error('Error al refrescar actividades:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: MESSAGES.ERROR_LOADING,
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  // Memoized statistics
  const handleExport = () => {
    if (!exportFormat) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Por favor selecciona un formato de exportación.',
      });
      return;
    }

    const dataToExport = activities.filter(activity => {
      const actionCategory = getActionCategory(activity.action);
      const matchesAction = exportFilterAction === 'all' || actionCategory === exportFilterAction;
      return matchesAction;
    });

    const filterInfo = [];
    if (exportFilterAction !== 'all') {
      filterInfo.push(`Acción: ${exportFilterAction}`);
    }

    const filterText = filterInfo.length > 0 ? ` (Filtros: ${filterInfo.join(', ')})` : '';

    toast({
      title: `Exportado a ${exportFormat.toUpperCase()}`,
      description: `Se han exportado ${dataToExport.length} de ${activities.length} registros${filterText}.`,
    });

    setExportDialogOpen(false);
    setExportFormat('');
    setExportFilterAction('all');
  };

  const handleViewDetails = (activity: UserActivity) => {
    setSelectedActivity(activity);
    setViewDialogOpen(true);
  };

  const filteredActivities = activities.filter(activity => {
    const userName = activity.userName || '';
    const userEmail = activity.userEmail || '';
    const description = activity.description || '';
    const ipAddress = activity.ipAddress || '';
    const action = activity.action || '';
    
    // Excluir acciones que no estén en el mapeo (ej: LOGIN_SUCCESS, LOGIN_FAILED, ACCOUNT_LOCKED)
    if (!ACTION_CATEGORY_MAP[action]) {
      return false;
    }
    
    // Búsqueda de texto: buscar en nombre, email, descripción e IP
    const matchesSearch = 
      userName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      userEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
      description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      ipAddress.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Filtro de acción: usar mapeo exacto de categorías
    const actionCategory = getActionCategory(action);
    const matchesAction = filterAction === 'all' || actionCategory === filterAction;

    return matchesSearch && matchesAction;
  });

  // Update stats to use filtered activities
  const stats = useMemo(() => {
    const totalActivities = filteredActivities.length;
    const createdCount = filteredActivities.filter(a => a.action === 'USER_CREATED').length;
    const uniqueUsers = new Set(filteredActivities.map(a => a.userId)).size;
    const lastActivityTime = filteredActivities[0]?.timestamp ? new Date(filteredActivities[0].timestamp) : null;
    
    return {
      totalActivities,
      createdCount,
      uniqueUsers,
      lastActivityTime
    };
  }, [filteredActivities]);

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      {/* Statistics Cards */}
      <Container>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-7.5">
          {/* Total Activities Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-primary">Total de Actividades</p>
                  <p className="text-2xl font-bold mt-2">{stats.totalActivities}</p>
                  <p className="text-xs text-gray-500 mt-1">Registros completos</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary">
                  <Activity className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Created Users Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-success">Usuarios Creados</p>
                  <p className="text-2xl font-bold mt-2">{stats.createdCount}</p>
                  <p className="text-xs text-gray-500 mt-1">Nuevos usuarios</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-success/10 text-success">
                  <KeenIcon icon="plus-circle" className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Unique Users Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-info">Usuarios Activos</p>
                  <p className="text-2xl font-bold mt-2">{stats.uniqueUsers}</p>
                  <p className="text-xs text-gray-500 mt-1">Usuarios únicos</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-info/10 text-info">
                  <TrendingUp className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Last Activity Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-warning">Última Actividad</p>
                  <p className="text-xl font-bold mt-2">
                    {stats.lastActivityTime ? formatDateTime(stats.lastActivityTime) : 'N/A'}
                  </p>
                  <p className="text-xs text-gray-500 mt-1">Hace poco</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-warning/10 text-warning">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>

      {/* Main Content */}
      <Container>
        <Card className="border-0 shadow-lg">
          <CardContent className="p-7.5">
            <div className="flex flex-col gap-4 mb-6">
              <div className="flex gap-2">
                <div className="flex-1">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none">
                      <KeenIcon icon="magnifier" className="text-gray-400" />
                    </div>
                    <Input
                      placeholder="Buscar por usuario, email, acción o IP..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={filterAction} onValueChange={setFilterAction}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Tipo de acción" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las acciones</SelectItem>
                    <SelectItem value="crear">Crear</SelectItem>
                    <SelectItem value="actualizar">Actualizar</SelectItem>
                    <SelectItem value="eliminar">Eliminar</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  onClick={handleRefresh}
                  disabled={isRefreshing}
                  variant="outline"
                  className="gap-2"
                >
                  <KeenIcon icon="arrows-loop" className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
                  {isRefreshing ? 'Actualizando...' : 'Actualizar'}
                </Button>
              </div>
            </div>

            {/* Activity Cards - Accordion Style */}
            <div className="space-y-2">
              {filteredActivities.length > 0 ? (
                filteredActivities.map((activity) => {
                  const isExpanded = expandedActivityId === activity.id;
                  
                  return (
                    <div 
                      key={activity.id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-900 transition-all"
                    >
                      {/* Collapsed Header - Always Visible */}
                      <div 
                        onClick={() => setExpandedActivityId(isExpanded ? null : activity.id)}
                        className="px-5 py-3 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between cursor-pointer hover:from-gray-100 hover:to-gray-200 dark:hover:from-gray-700 dark:hover:to-gray-800 transition-colors"
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div className={`flex items-center justify-center w-8 h-8 rounded-lg transition-transform ${
                            activity.action === 'USER_CREATED' ? 'bg-success/10' :
                            activity.action === 'USER_DELETED' ? 'bg-danger/10' :
                            'bg-info/10'
                          }`}>
                            <KeenIcon 
                              icon={getActionIcon(activity.action)} 
                              className={`text-sm ${
                                activity.action === 'USER_CREATED' ? 'text-success' :
                                activity.action === 'USER_DELETED' ? 'text-danger' :
                                'text-info'
                              }`}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                              {translateAction(activity.action)}
                            </p>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                              {formatDateTime(activity.timestamp)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewDetails(activity);
                            }}
                            className="hover:bg-blue-100 dark:hover:bg-blue-900/30"
                            title="Ver detalles completos"
                          >
                            <KeenIcon icon="eye" className="text-base" />
                          </Button>
                          <div className={`flex items-center justify-center w-6 h-6 transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
                            <KeenIcon icon="chevron-down" className="text-gray-500 dark:text-gray-400 text-base" />
                          </div>
                        </div>
                      </div>

                      {/* Expanded Content */}
                      {isExpanded && (
                        <div className="px-5 py-4 space-y-4 border-t border-gray-200 dark:border-gray-700 animate-in fade-in slide-in-from-top-2">
                          {/* User Info */}
                          <div className="flex items-start gap-3 bg-blue-50 dark:bg-blue-900/10 p-4 rounded-lg border border-blue-200/50 dark:border-blue-800/30">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-500/20 text-blue-600 dark:text-blue-400 flex-shrink-0">
                              <KeenIcon icon="user" className="text-base" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide">Usuario Afectado</p>
                              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-1">{activity.userName}</p>
                              <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{activity.userEmail}</p>
                            </div>
                          </div>

                          {/* Description */}
                          {activity.description && (
                            <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-900/10 p-4 rounded-lg border border-amber-200/50 dark:border-amber-800/30">
                              <KeenIcon icon="message-text" className="text-amber-600 dark:text-amber-400 text-base flex-shrink-0 mt-0.5" />
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide">Descripción</p>
                                <p className="text-sm text-gray-900 dark:text-gray-100 mt-2 leading-relaxed">{activity.description}</p>
                              </div>
                            </div>
                          )}

                          {/* Footer - Technical Info */}
                          <div className="flex items-center justify-between text-xs bg-gray-50 dark:bg-gray-800/50 p-3 rounded-lg border border-gray-200 dark:border-gray-700">
                            <div className="flex items-center gap-2">
                              <KeenIcon icon="globe" className="text-gray-500 dark:text-gray-400" />
                              <code className="text-gray-700 dark:text-gray-300 font-mono">{activity.ipAddress || 'N/A'}</code>
                            </div>
                            {activity.userAgent && (
                              <span className="text-gray-500 dark:text-gray-400 truncate max-w-[150px] text-xs">
                                {activity.userAgent.substring(0, 20)}...
                              </span>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12">
                  <KeenIcon icon="search" className="text-gray-300 dark:text-gray-600 text-5xl mx-auto mb-3" />
                  <p className="text-gray-500 dark:text-gray-400 font-medium">
                    {activities.length === 0 
                      ? 'No hay registros de actividad disponibles en la base de datos'
                      : 'No se encontraron registros que coincidan con los filtros'
                    }
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-6 pt-6 border-t">
              <div className="text-sm text-gray-600">
                Mostrando {filteredActivities.length} de {activities.length} registros
              </div>
            </div>
          </CardContent>
        </Card>
      </Container>

      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Exportar Registro de Actividad</DialogTitle>
            <DialogDescription>
              Selecciona los filtros y el formato para exportar los datos.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-medium text-blue-900">
                Registros a exportar: {
                  activities.filter(activity => {
                    const actionCategory = getActionCategory(activity.action);
                    const matchesAction = exportFilterAction === 'all' || actionCategory === exportFilterAction;
                    return matchesAction;
                  }).length
                } de {activities.length}
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="export-action">Filtrar por acción</Label>
              <Select value={exportFilterAction} onValueChange={setExportFilterAction}>
                <SelectTrigger id="export-action">
                  <SelectValue placeholder="Todas las acciones" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las acciones</SelectItem>
                  <SelectItem value="crear">Crear</SelectItem>
                  <SelectItem value="actualizar">Actualizar</SelectItem>
                  <SelectItem value="eliminar">Eliminar</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="grid gap-2">
              <Label htmlFor="export-format">Formato de exportación</Label>
              <Select value={exportFormat} onValueChange={setExportFormat}>
                <SelectTrigger id="export-format">
                  <SelectValue placeholder="Selecciona un formato" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="csv">
                    <div className="flex items-center gap-2">
                      <KeenIcon icon="file" className="text-base" />
                      <span>CSV (Valores separados por comas)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="excel">
                    <div className="flex items-center gap-2">
                      <KeenIcon icon="file-sheet" className="text-base" />
                      <span>Excel (XLSX)</span>
                    </div>
                  </SelectItem>
                  <SelectItem value="pdf">
                    <div className="flex items-center gap-2">
                      <KeenIcon icon="file-down" className="text-base" />
                      <span>PDF (Documento)</span>
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setExportDialogOpen(false);
              setExportFormat('');
              setExportFilterAction('all');
            }}>
              Cancelar
            </Button>
            <Button onClick={handleExport}>
              <KeenIcon icon="file-down" className="text-base me-1.5" />
              Exportar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0 gap-0">
          {/* Accessibility: Hidden DialogTitle for screen readers */}
          <DialogTitle className="sr-only">
            Detalles de Actividad de Usuario
          </DialogTitle>
          
          {/* Modern Header with Action Badge */}
          <div className="relative px-6 py-6 bg-gradient-to-r from-primary/5 to-primary/10 dark:from-primary/20 dark:to-primary/30 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Registro de Actividad</p>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                  {selectedActivity && translateAction(selectedActivity.action)}
                </h2>
              </div>
              {selectedActivity && (
                <div className={`flex items-center justify-center w-14 h-14 rounded-full ${
                  selectedActivity.action === 'USER_CREATED' ? 'bg-success/10' :
                  selectedActivity.action === 'USER_DELETED' ? 'bg-danger/10' :
                  'bg-info/10'
                }`}>
                  <KeenIcon 
                    icon={getActionIcon(selectedActivity.action)} 
                    className={`text-2xl ${
                      selectedActivity.action === 'USER_CREATED' ? 'text-success' :
                      selectedActivity.action === 'USER_DELETED' ? 'text-danger' :
                      'text-info'
                    }`}
                  />
                </div>
              )}
            </div>
          </div>
          
          {selectedActivity && (
            <div className="flex-1 overflow-y-auto">
              <div className="px-6 py-6 space-y-6">
                
                {/* Timeline Card */}
                <div className="relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary via-primary to-transparent"></div>
                  <div className="pl-6 space-y-4">
                    <div className="flex items-start gap-4">
                      <div className="flex-shrink-0 mt-1">
                        <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/20 border-2 border-primary">
                          <div className="w-2 h-2 rounded-full bg-primary"></div>
                        </div>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-1">Cuándo</p>
                        <p className="text-base font-semibold text-gray-900 dark:text-gray-100">
                          {formatDateTimeLong(selectedActivity.timestamp)}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* User Card - Featured */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg border border-blue-200 dark:border-blue-700/50 p-5">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-500/20 text-blue-600 dark:text-blue-400">
                      <KeenIcon icon="user" className="text-base" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide">Afectado</p>
                      <h3 className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-0.5">
                        {selectedActivity.userName}
                      </h3>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-2">Correo Electrónico</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 break-all">
                        {selectedActivity.userEmail}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-2">ID de Usuario</p>
                      <code className="text-xs font-mono text-gray-700 dark:text-gray-300 bg-white/50 dark:bg-gray-800/30 px-2 py-1 rounded block truncate">
                        {selectedActivity.userId}
                      </code>
                    </div>
                  </div>
                </div>

                {/* Description Card */}
                <div className="bg-amber-50 dark:bg-amber-900/20 rounded-lg border border-amber-200 dark:border-amber-700/50 p-5">
                  <div className="flex items-start gap-3">
                    <KeenIcon icon="message-text" className="text-amber-600 dark:text-amber-400 text-lg flex-shrink-0 mt-0.5" />
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide mb-2">Descripción de la Actividad</p>
                      <p className="text-sm text-gray-900 dark:text-gray-100 leading-relaxed">
                        {selectedActivity.description || '(Sin descripción disponible)'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Changes Section - Only for updates */}
                {selectedActivity.metadata?.cambios && Object.keys(selectedActivity.metadata.cambios).length > 0 && (
                  <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 p-5">
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-500/20 text-purple-600 dark:text-purple-400">
                        <KeenIcon icon="flow" className="text-base" />
                      </div>
                      <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100">Cambios Realizados</h3>
                    </div>
                    <div className="space-y-3">
                      {Object.entries(selectedActivity.metadata.cambios).map(([field, change]: any) => (
                        <div key={field} className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-700 p-4 overflow-hidden">
                          <div className="flex items-center justify-between mb-3">
                            <p className="text-xs font-bold text-gray-900 dark:text-gray-100 uppercase tracking-wide">
                              {field}
                            </p>
                            <KeenIcon icon="arrow-right" className="text-gray-400 text-sm" />
                          </div>
                          <div className="grid sm:grid-cols-2 gap-3">
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 rounded-full bg-red-400"></div>
                                <p className="text-xs font-semibold text-red-700 dark:text-red-400">Valor Anterior</p>
                              </div>
                              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800/50 rounded px-3 py-2">
                                <code className="text-xs font-mono text-red-800 dark:text-red-300 break-all">
                                  {JSON.stringify(change.antes)}
                                </code>
                              </div>
                            </div>
                            <div>
                              <div className="flex items-center gap-2 mb-2">
                                <div className="w-2 h-2 rounded-full bg-green-400"></div>
                                <p className="text-xs font-semibold text-green-700 dark:text-green-400">Valor Nuevo</p>
                              </div>
                              <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800/50 rounded px-3 py-2">
                                <code className="text-xs font-mono text-green-800 dark:text-green-300 break-all">
                                  {JSON.stringify(change.despues)}
                                </code>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Audit Info Footer */}
                <div className="bg-gray-100 dark:bg-gray-800/30 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    <span className="font-semibold">ID de Registro:</span> {selectedActivity.id}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                    <span className="font-semibold">Hora de Registro:</span> {new Date(selectedActivity.timestamp).toISOString()}
                  </p>
                </div>

              </div>
            </div>
          )}
          
          <DialogFooter className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
            <Button variant="outline" onClick={() => setViewDialogOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
