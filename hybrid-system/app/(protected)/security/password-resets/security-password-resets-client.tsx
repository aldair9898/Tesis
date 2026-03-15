'use client';

import { useState, useMemo } from 'react';
import { Container } from '@/components/common/container';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { KeenIcon } from '@/components/keenicons';
import { useToast } from '@/hooks/use-toast';
import { type PasswordReset, getPasswordResets } from '@/app/actions/security-actions';
import { Key, Clock, TrendingUp, AlertCircle } from 'lucide-react';

interface SecurityPasswordResetsClientProps {
  initialResets: PasswordReset[];
}

export function SecurityPasswordResetsClient({ initialResets }: SecurityPasswordResetsClientProps) {
  const { toast } = useToast();
  const [resets, setResets] = useState<PasswordReset[]>(initialResets);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedReset, setSelectedReset] = useState<PasswordReset | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedResetId, setExpandedResetId] = useState<string | null>(null);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('csv');
  const [exportFilterStatus, setExportFilterStatus] = useState('all');

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const newResets = await getPasswordResets(100, true);
      setResets(newResets);
      toast({
        title: 'Actualizado',
        description: `Se cargaron ${newResets.length} cambios de contraseña.`,
      });
    } catch (error) {
      console.error('Error al refrescar:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudieron cargar los cambios de contraseña.',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'destructive' | 'secondary' | 'outline' | 'success'> = {
      completed: 'success',
      initiated: 'secondary',
      failed: 'destructive',
      expired: 'outline',
    };
    return variants[status] || 'secondary';
  };

  const handleViewDetails = (reset: PasswordReset) => {
    setSelectedReset(reset);
    setViewDialogOpen(true);
  };

  const filteredResets = resets.filter((reset) => {
    const email = reset.userEmail || '';
    const name = reset.userName || '';

    const matchesSearch =
      email.toLowerCase().includes(searchTerm.toLowerCase()) ||
      name.toLowerCase().includes(searchTerm.toLowerCase());
    
    // Map 'initiated' and 'expired' to 'pending' for filtering display
    const statusForFilter = reset.status === 'initiated' || reset.status === 'expired' ? 'pending' : reset.status;
    const matchesStatus = filterStatus === 'all' || statusForFilter === filterStatus;

    return matchesSearch && matchesStatus;
  });

  const handleExport = () => {
    // Filter resets based on export settings
    const resetsToExport = resets.filter((reset) => {
      const statusForFilter = reset.status === 'initiated' || reset.status === 'expired' ? 'pending' : reset.status;
      const matchesStatus = exportFilterStatus === 'all' || statusForFilter === exportFilterStatus;
      return matchesStatus;
    });

    if (resetsToExport.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Sin datos',
        description: 'No hay registros para exportar con los filtros seleccionados.',
      });
      return;
    }

    if (exportFormat === 'csv') {
      const headers = ['Usuario', 'Email', 'Tipo', 'Estado', 'Iniciado por', 'Fecha', 'Sistemas Afectados'];
      const rows = resetsToExport.map((reset) => ([
        reset.userName || '',
        reset.userEmail || '',
        reset.type || '',
        reset.status || '',
        reset.initiatedByName || reset.initiatedBy || '',
        formatDateTime(reset.timestamp),
        reset.systemsAffected?.join('; ') || '',
      ]));

      const csvContent = [
        headers.join(','),
        ...rows.map((row) =>
          row
            .map((cell) => `"${String(cell).replace(/"/g, '""')}"`)
            .join(',')
        ),
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', `cambios-contrasena-${new Date().getTime()}.csv`);
      link.click();
      URL.revokeObjectURL(url);
    }

    toast({
      title: 'Exportado',
      description: `Se exportaron ${resetsToExport.length} registros en formato ${exportFormat.toUpperCase()}.`,
    });

    setExportDialogOpen(false);
    setExportFormat('csv');
    setExportFilterStatus('all');
  };

  // Memoized statistics for filtered resets
  const stats = useMemo(() => {
    const totalResets = filteredResets.length;
    const completedCount = filteredResets.filter((r) => r.status === 'completed').length;
    const pendingCount = filteredResets.filter((r) => r.status === 'initiated' || r.status === 'expired').length;
    const failedCount = filteredResets.filter((r) => r.status === 'failed').length;
    const lastResetTime = filteredResets[0]?.timestamp ? new Date(filteredResets[0].timestamp) : null;

    return {
      totalResets,
      completedCount,
      pendingCount,
      failedCount,
      lastResetTime,
    };
  }, [filteredResets]);

  const formatDateTime = (date: Date | undefined) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('es-ES', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDateTimeLong = (date: Date | undefined) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString('es-ES', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      {/* Statistics Cards */}
      <Container>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-7.5">
          {/* Total Resets Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-primary">Total de Cambios</p>
                  <p className="text-2xl font-bold mt-2">{stats.totalResets}</p>
                  <p className="text-xs text-gray-500 mt-1">Registros completos</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary">
                  <Key className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Completed Resets Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-success">Completados</p>
                  <p className="text-2xl font-bold mt-2">{stats.completedCount}</p>
                  <p className="text-xs text-gray-500 mt-1">Exitosos</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-success/10 text-success">
                  <KeenIcon icon="check-circle" className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Initiated Resets Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-warning">Pendientes</p>
                  <p className="text-2xl font-bold mt-2">{stats.pendingCount}</p>
                  <p className="text-xs text-gray-500 mt-1">No completados</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-warning/10 text-warning">
                  <Clock className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Failed Resets Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-danger">Fallidos</p>
                  <p className="text-2xl font-bold mt-2">{stats.failedCount}</p>
                  <p className="text-xs text-gray-500 mt-1">Con errores</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-danger/10 text-danger">
                  <AlertCircle className="w-5 h-5" />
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
                      placeholder="Buscar por usuario, email..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="completed">Completado</SelectItem>
                    <SelectItem value="pending">Pendiente</SelectItem>
                    <SelectItem value="failed">Fallido</SelectItem>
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
                <Button
                  onClick={() => setExportDialogOpen(true)}
                  variant="outline"
                  className="gap-2"
                >
                  <KeenIcon icon="file-down" className="w-4 h-4" />
                  Exportar
                </Button>
              </div>
            </div>

            {/* Reset Cards - Accordion Style */}
            <div className="space-y-2">
              {filteredResets.length > 0 ? (
                filteredResets.map((reset) => {
                  const isExpanded = expandedResetId === reset.id;

                  return (
                    <div
                      key={reset.id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-900 transition-all"
                    >
                      {/* Collapsed Header - Always Visible */}
                      <div
                        onClick={() => setExpandedResetId(isExpanded ? null : reset.id)}
                        className="px-4 py-3 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between cursor-pointer hover:from-gray-100 hover:to-gray-200 dark:hover:from-gray-700 dark:hover:to-gray-800 transition-colors"
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-info/10 text-info flex-shrink-0">
                            <KeenIcon icon="refresh-cw" className="text-sm" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <KeenIcon icon="user" className="text-gray-600 dark:text-gray-400 text-sm flex-shrink-0" />
                              <p className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">{reset.userName || reset.userEmail}</p>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <Badge variant="secondary" className="text-xs flex-shrink-0">Reinicio</Badge>
                              <p className="text-xs text-gray-600 dark:text-gray-400">
                                {formatDateTime(reset.timestamp)}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={getStatusBadge(reset.status)}>{reset.status}</Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewDetails(reset);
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
                        <div className="px-4 py-3 space-y-4 border-t border-gray-200 dark:border-gray-700 animate-in fade-in slide-in-from-top-2">
                          {/* Status and Initiated By */}
                          <div className="flex items-center gap-4 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                            <div>
                              <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-1">Estado</p>
                              <Badge variant={getStatusBadge(reset.status)}>{reset.status}</Badge>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-1">Realizado por</p>
                              <p className="text-sm font-medium">{reset.initiatedByName || reset.initiatedBy || 'Sistema'}</p>
                            </div>
                          </div>

                          {/* User Info */}
                          <div className="flex items-start gap-3 bg-blue-50 dark:bg-blue-900/10 p-4 rounded-lg border border-blue-200/50 dark:border-blue-800/30">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-500/20 text-blue-600 dark:text-blue-400 flex-shrink-0">
                              <KeenIcon icon="user" className="text-base" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide">Usuario Afectado</p>
                              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-1">{reset.userName || 'N/A'}</p>
                              <p className="text-xs text-gray-600 dark:text-gray-400 truncate">{reset.userEmail}</p>
                            </div>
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
                    {resets.length === 0
                      ? 'No hay cambios de contraseña registrados en la base de datos'
                      : 'No se encontraron registros que coincidan con los filtros'}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-6 pt-6 border-t">
              <div className="text-sm text-gray-600">
                Mostrando {filteredResets.length} de {resets.length} registros
              </div>
            </div>
          </CardContent>
        </Card>
      </Container>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-hidden flex flex-col p-0 gap-0">
          <DialogTitle className="sr-only">Detalles de Cambio de Contraseña</DialogTitle>

          {/* Compact Header */}
          <div className="px-6 py-5 bg-gradient-to-r from-primary/5 to-primary/10 dark:from-primary/20 dark:to-primary/30 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Cambio de Contraseña</p>
                <h2 className="text-xl font-bold text-gray-900 dark:text-gray-100 mt-1">
                  {selectedReset && selectedReset.type === 'reset'
                    ? 'Reinicio'
                    : selectedReset && selectedReset.type === 'force-reset'
                    ? 'Reinicio Forzado'
                    : 'Cambio'}
                </h2>
              </div>
              {selectedReset && (
                <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-info/10 text-info">
                  <KeenIcon icon="refresh-cw" className="text-lg" />
                </div>
              )}
            </div>
          </div>

          {selectedReset && (
            <div className="flex-1 overflow-y-auto">
              <div className="px-6 py-5 space-y-4">
                {/* User Affected - Featured */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg border border-blue-200 dark:border-blue-700/50 p-4">
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide mb-2">Usuario Afectado</p>
                  <p className="text-base font-bold text-gray-900 dark:text-gray-100">
                    {selectedReset.userName || 'Usuario Desconocido'}
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 truncate">{selectedReset.userEmail}</p>
                </div>

                {/* Initiated By - Featured */}
                {(selectedReset.initiatedByName || selectedReset.initiatedBy) && (
                  <div className="bg-gradient-to-br from-indigo-50 to-indigo-100/50 dark:from-indigo-900/20 dark:to-indigo-800/20 rounded-lg border border-indigo-200 dark:border-indigo-700/50 p-4">
                    <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400 uppercase tracking-wide mb-2">Realizó el Cambio</p>
                    <p className="text-base font-bold text-gray-900 dark:text-gray-100">
                      {selectedReset.initiatedByName || selectedReset.initiatedBy}
                    </p>
                    <p className="text-xs text-gray-600 dark:text-gray-400 mt-1 truncate">{selectedReset.initiatedBy || 'N/A'}</p>
                  </div>
                )}

                {/* Status - Grid */}
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                  <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-2">Estado</p>
                  <Badge variant={getStatusBadge(selectedReset.status)} className="inline-flex">
                    {selectedReset.status}
                  </Badge>
                </div>

                {/* Systems Affected - Featured */}
                {selectedReset.systemsAffected && selectedReset.systemsAffected.length > 0 && (
                  <div className="bg-gradient-to-br from-amber-50 to-amber-100/50 dark:from-amber-900/20 dark:to-amber-800/20 rounded-lg border border-amber-200 dark:border-amber-800/30 p-4">
                    <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide mb-3">
                      Sistemas Afectados ({selectedReset.systemsAffected.length})
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {selectedReset.systemsAffected.map((system, idx) => (
                        <Badge key={idx} variant="outline" className="bg-white dark:bg-gray-800 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/50">
                          <KeenIcon icon="server" className="text-xs mr-1" />
                          {system}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                {/* Timeline */}
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="flex items-center justify-center w-6 h-6 rounded-full bg-primary/20 border border-primary text-primary flex-shrink-0 mt-0.5">
                      <KeenIcon icon="clock" className="text-xs" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Iniciado</p>
                      <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mt-1">
                        {formatDateTimeLong(selectedReset.timestamp)}
                      </p>
                    </div>
                  </div>

                  {selectedReset.completedAt && (
                    <div className="flex items-start gap-3">
                      <div className="flex items-center justify-center w-6 h-6 rounded-full bg-success/20 border border-success text-success flex-shrink-0 mt-0.5">
                        <KeenIcon icon="check-circle" className="text-xs" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase">Completado</p>
                        <p className="text-sm font-medium text-gray-900 dark:text-gray-100 mt-1">
                          {formatDateTimeLong(selectedReset.completedAt)}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="px-6 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
            <Button variant="outline" size="sm" onClick={() => setViewDialogOpen(false)}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Export Dialog */}
      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Exportar Cambios de Contraseña</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800/30 rounded-lg">
              <p className="text-sm font-medium text-blue-900 dark:text-blue-300">
                Registros a exportar: {
                  resets.filter((reset) => {
                    const statusForFilter = reset.status === 'initiated' || reset.status === 'expired' ? 'pending' : reset.status;
                    return exportFilterStatus === 'all' || statusForFilter === exportFilterStatus;
                  }).length
                } de {resets.length}
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="export-status">Filtrar por estado</Label>
              <Select value={exportFilterStatus} onValueChange={setExportFilterStatus}>
                <SelectTrigger id="export-status">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="completed">Completado</SelectItem>
                  <SelectItem value="pending">Pendiente</SelectItem>
                  <SelectItem value="failed">Fallido</SelectItem>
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
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setExportDialogOpen(false);
              setExportFormat('csv');
              setExportFilterStatus('all');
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
    </div>
  );
}
