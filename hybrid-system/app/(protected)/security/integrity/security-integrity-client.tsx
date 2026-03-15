'use client';

import { useState, useMemo } from 'react';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { KeenIcon } from '@/components/keenicons';
import { useToast } from '@/hooks/use-toast';
import { type IntegrityCheck } from '@/app/actions/security-actions';

interface SecurityIntegrityClientProps {
  initialChecks: IntegrityCheck[];
}

export function SecurityIntegrityClient({ initialChecks }: SecurityIntegrityClientProps) {
  const { toast } = useToast();
  const [checks, setChecks] = useState<IntegrityCheck[]>(initialChecks);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedCheck, setSelectedCheck] = useState<IntegrityCheck | null>(null);
  const [expandedCheckId, setExpandedCheckId] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('csv');
  const [exportFilterStatus, setExportFilterStatus] = useState('all');

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      // Simulate data refresh - in real app, fetch from API
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      toast({
        title: 'Actualizado',
        description: 'Verificaciones de integridad actualizadas.',
      });
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudieron actualizar las verificaciones.',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleExport = () => {
    const checksToExport = checks.filter((check) => {
      const matchesStatus = exportFilterStatus === 'all' || check.status === exportFilterStatus;
      return matchesStatus;
    });

    if (checksToExport.length === 0) {
      toast({
        variant: 'destructive',
        title: 'Sin datos',
        description: 'No hay registros para exportar con los filtros seleccionados.',
      });
      return;
    }

    if (exportFormat === 'csv') {
      const headers = ['Objetivo', 'Tipo Objetivo', 'Tipo Verificación', 'Estado', 'Valor Esperado', 'Valor Actual', 'Fecha'];
      const rows = checksToExport.map((check) => ([
        check.targetName || '',
        check.targetType || '',
        check.checkType || '',
        check.status || '',
        check.expectedValue || '',
        check.actualValue || '',
        formatDateTime(check.checkedAt),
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
      link.setAttribute('download', `verificaciones-integridad-${new Date().getTime()}.csv`);
      link.click();
      URL.revokeObjectURL(url);
    }

    toast({
      title: 'Exportado',
      description: `Se exportaron ${checksToExport.length} registros en formato ${exportFormat.toUpperCase()}.`,
    });

    setExportDialogOpen(false);
    setExportFormat('csv');
    setExportFilterStatus('all');
  };

  const getCheckTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      hash: 'fingerprint',
      signature: 'shield-check',
      consistency: 'sync',
      permissions: 'lock',
    };
    return icons[type] || 'check-circle';
  };

  const getCheckTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      hash: 'Hash',
      signature: 'Firma',
      consistency: 'Consistencia',
      permissions: 'Permisos',
    };
    return labels[type] || type;
  };

  const getTargetTypeIcon = (type: string) => {
    const icons: Record<string, string> = {
      user: 'user',
      role: 'people',
      system: 'server',
      access: 'lock-open',
      configuration: 'setting',
    };
    return icons[type] || 'file';
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'destructive' | 'secondary' | 'outline' | 'success'> = {
      valid: 'success',
      invalid: 'destructive',
      warning: 'secondary',
      error: 'destructive',
    };
    return variants[status] || 'outline';
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      valid: 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300',
      invalid: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300',
      warning: 'bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-300',
      error: 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300',
    };
    return colors[status] || 'bg-gray-50 dark:bg-gray-800/50';
  };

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

  const filteredChecks = checks.filter((check) => {
    const targetName = check.targetName || '';
    const targetType = check.targetType || '';

    const matchesSearch =
      targetName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      targetType.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesStatus = filterStatus === 'all' || check.status === filterStatus;

    return matchesSearch && matchesStatus;
  });

  // Memoized statistics
  const stats = useMemo(() => {
    const totalChecks = filteredChecks.length;
    const validCount = filteredChecks.filter((c) => c.status === 'valid').length;
    const invalidCount = filteredChecks.filter((c) => c.status === 'invalid').length;
    const warningCount = filteredChecks.filter((c) => c.status === 'warning').length;
    const errorCount = filteredChecks.filter((c) => c.status === 'error').length;

    return {
      totalChecks,
      validCount,
      invalidCount,
      warningCount,
      errorCount,
    };
  }, [filteredChecks]);

  const handleViewDetails = (check: IntegrityCheck) => {
    setSelectedCheck(check);
    setViewDialogOpen(true);
  };

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Verificación de Integridad</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="/security/overview">Seguridad</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Verificación de Integridad</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" onClick={() => setExportDialogOpen(true)}>
              <KeenIcon icon="file-down" className="text-base me-1.5" />
              Exportar
            </Button>
            <Button onClick={handleRefresh} disabled={isRefreshing}>
              <KeenIcon icon="arrows-loop" className={`text-base me-1.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              {isRefreshing ? 'Actualizando...' : 'Actualizar'}
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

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
                      placeholder="Buscar por objetivo o tipo..."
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
                    <SelectItem value="valid">Válido</SelectItem>
                    <SelectItem value="invalid">Inválido</SelectItem>
                    <SelectItem value="warning">Advertencia</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Accordions List */}
            <div className="mt-6 space-y-3">
              {filteredChecks.length > 0 ? (
                filteredChecks.map((check) => {
                  const isExpanded = expandedCheckId === check.id;

                  return (
                    <div
                      key={check.id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-900 transition-all"
                    >
                      {/* Collapsed Header */}
                      <div
                        onClick={() => setExpandedCheckId(isExpanded ? null : check.id)}
                        className="px-4 py-3 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between cursor-pointer hover:from-gray-100 hover:to-gray-200 dark:hover:from-gray-700 dark:hover:to-gray-800 transition-colors"
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-info/10 text-info flex-shrink-0">
                            <KeenIcon icon={getCheckTypeIcon(check.checkType)} className="text-sm" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <KeenIcon icon={getTargetTypeIcon(check.targetType)} className="text-gray-600 dark:text-gray-400 text-sm flex-shrink-0" />
                              <p className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">{check.targetName || 'N/A'}</p>
                            </div>
                            <div className="flex items-center gap-2 mt-0.5">
                              <Badge variant="secondary" className="text-xs flex-shrink-0">{getCheckTypeLabel(check.checkType)}</Badge>
                              <p className="text-xs text-gray-600 dark:text-gray-400">
                                {formatDateTime(check.checkedAt)}
                              </p>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={getStatusBadge(check.status)}>{check.status}</Badge>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleViewDetails(check);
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
                          {/* Status and Type */}
                          <div className="flex items-center gap-4 bg-gray-50 dark:bg-gray-800/50 p-4 rounded-lg border border-gray-200 dark:border-gray-700">
                            <div>
                              <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-1">Estado</p>
                              <Badge variant={getStatusBadge(check.status)}>{check.status}</Badge>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-1">Tipo de Verificación</p>
                              <p className="text-sm font-medium">{getCheckTypeLabel(check.checkType)}</p>
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-1">Tipo de Objetivo</p>
                              <p className="text-sm font-medium capitalize">{check.targetType}</p>
                            </div>
                          </div>

                          {/* Target Info */}
                          <div className="flex items-start gap-3 bg-blue-50 dark:bg-blue-900/10 p-4 rounded-lg border border-blue-200/50 dark:border-blue-800/30">
                            <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-500/20 text-blue-600 dark:text-blue-400 flex-shrink-0">
                              <KeenIcon icon={getTargetTypeIcon(check.targetType)} className="text-base" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide">Objetivo</p>
                              <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 mt-1">{check.targetName || 'N/A'}</p>
                              <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">ID: {check.targetId}</p>
                            </div>
                          </div>

                          {/* Differences */}
                          {check.differences && check.differences.length > 0 && (
                            <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-200 dark:border-red-800/30">
                              <p className="text-xs font-semibold text-red-700 dark:text-red-400 uppercase mb-2">Diferencias Detectadas</p>
                              <ul className="space-y-1">
                                {check.differences.map((diff, idx) => (
                                  <li key={idx} className="text-xs text-red-700 dark:text-red-300">
                                    • {diff}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12">
                  <KeenIcon icon="search" className="text-gray-300 dark:text-gray-600 text-5xl mx-auto mb-3" />
                  <p className="text-gray-500 dark:text-gray-400 font-medium">
                    {checks.length === 0
                      ? 'No hay verificaciones de integridad registradas'
                      : 'No se encontraron verificaciones que coincidan con los filtros'}
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-6 pt-6 border-t">
              <div className="text-sm text-gray-600">
                Mostrando {filteredChecks.length} de {checks.length} verificaciones
              </div>
            </div>
          </CardContent>
        </Card>
      </Container>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-0">
          <DialogHeader className="px-6 py-4 bg-gradient-to-r from-primary/5 to-primary/10 dark:from-primary/20 dark:to-primary/30 border-b border-gray-200 dark:border-gray-700">
            <DialogTitle className="text-lg">Detalles de Verificación</DialogTitle>
          </DialogHeader>

          {selectedCheck && (
            <div className="px-6 py-5 space-y-4">
              {/* Info Cards Grid - Top Row */}
              <div className="grid grid-cols-2 gap-3">
                {/* Objetivo */}
                <div className="bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-700/50 p-3">
                  <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide mb-1">Objetivo</p>
                  <p className="text-sm font-bold text-gray-900 dark:text-gray-100 truncate">{selectedCheck.targetName || 'N/A'}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5 truncate">ID: {selectedCheck.targetId}</p>
                </div>

                {/* Tipo Verificación */}
                <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg border border-indigo-200 dark:border-indigo-700/50 p-3">
                  <p className="text-xs font-semibold text-indigo-700 dark:text-indigo-400 uppercase tracking-wide mb-1">Tipo</p>
                  <p className="text-sm font-bold text-gray-900 dark:text-gray-100">{getCheckTypeLabel(selectedCheck.checkType)}</p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5 capitalize">{selectedCheck.targetType}</p>
                </div>
              </div>

              {/* Estado */}
              <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 p-3">
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-2">Estado</p>
                <Badge variant={getStatusBadge(selectedCheck.status)}>
                  {selectedCheck.status}
                </Badge>
              </div>

              {/* Values - Compact */}
              {(selectedCheck.expectedValue || selectedCheck.actualValue) && (
                <div className="grid grid-cols-2 gap-3">
                  {selectedCheck.expectedValue && (
                    <div className="p-3 bg-green-50 dark:bg-green-900/10 rounded-lg border border-green-200 dark:border-green-800/30">
                      <p className="text-xs font-semibold text-green-700 dark:text-green-400 uppercase mb-1">Esperado</p>
                      <p className="text-xs font-mono text-gray-900 dark:text-gray-100 break-all bg-white dark:bg-gray-900 p-1.5 rounded">{selectedCheck.expectedValue}</p>
                    </div>
                  )}
                  {selectedCheck.actualValue && (
                    <div className={`p-3 rounded-lg border ${getStatusColor(selectedCheck.status)}`}>
                      <p className="text-xs font-semibold uppercase mb-1">Actual</p>
                      <p className="text-xs font-mono break-all bg-white dark:bg-gray-900 p-1.5 rounded">{selectedCheck.actualValue}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Differences */}
              {selectedCheck.differences && selectedCheck.differences.length > 0 && (
                <div className="p-3 bg-red-50 dark:bg-red-900/10 rounded-lg border border-red-200 dark:border-red-800/30">
                  <p className="text-xs font-semibold text-red-700 dark:text-red-400 uppercase mb-2">
                    Diferencias ({selectedCheck.differences.length})
                  </p>
                  <ul className="space-y-1">
                    {selectedCheck.differences.map((diff, idx) => (
                      <li key={idx} className="text-xs text-red-700 dark:text-red-300 flex gap-2">
                        <span className="text-red-500 flex-shrink-0">•</span>
                        <span className="flex-1">{diff}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Timeline - Compact */}
              <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 p-3 space-y-2">
                <div className="flex items-start gap-2">
                  <KeenIcon icon="clock" className="text-primary text-sm flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400">Verificado</p>
                    <p className="text-xs text-gray-900 dark:text-gray-100">{formatDateTime(selectedCheck.checkedAt)}</p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <KeenIcon icon="user" className="text-primary text-sm flex-shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-gray-600 dark:text-gray-400">Por</p>
                    <p className="text-xs text-gray-900 dark:text-gray-100">{selectedCheck.checkedBy || 'Sistema'}</p>
                  </div>
                </div>
                {selectedCheck.lastModifiedAt && (
                  <div className="flex items-start gap-2">
                    <KeenIcon icon="history" className="text-primary text-sm flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400">Última Mod.</p>
                      <p className="text-xs text-gray-900 dark:text-gray-100">{formatDateTime(selectedCheck.lastModifiedAt)}</p>
                      <p className="text-xs text-gray-600 dark:text-gray-400">por {selectedCheck.lastModifiedBy || 'N/A'}</p>
                    </div>
                  </div>
                )}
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
            <DialogTitle>Exportar Verificaciones de Integridad</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="p-3 bg-blue-50 dark:bg-blue-900/10 border border-blue-200 dark:border-blue-800/30 rounded-lg">
              <p className="text-sm font-medium text-blue-900 dark:text-blue-300">
                Registros a exportar: {
                  checks.filter((check) => {
                    return exportFilterStatus === 'all' || check.status === exportFilterStatus;
                  }).length
                } de {checks.length}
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
                  <SelectItem value="valid">Válido</SelectItem>
                  <SelectItem value="invalid">Inválido</SelectItem>
                  <SelectItem value="warning">Advertencia</SelectItem>
                  <SelectItem value="error">Error</SelectItem>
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
