'use client';

import { useState } from 'react';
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
import { type SecurityAlert } from '@/app/actions/security-actions';

interface SecurityAlertsClientProps {
  initialAlerts: SecurityAlert[];
}

export function SecurityAlertsClient({ initialAlerts }: SecurityAlertsClientProps) {
  const { toast } = useToast();
  const [alerts] = useState<SecurityAlert[]>(initialAlerts);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('');
  const [exportFilterSeverity, setExportFilterSeverity] = useState('all');
  const [exportFilterStatus, setExportFilterStatus] = useState('all');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState<SecurityAlert | null>(null);

  const handleExport = () => {
    if (!exportFormat) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Por favor selecciona un formato de exportación.',
      });
      return;
    }

    const dataToExport = alerts.filter(alert => {
      const matchesSeverity = exportFilterSeverity === 'all' || alert.severity === exportFilterSeverity;
      const matchesStatus = exportFilterStatus === 'all' || alert.status === exportFilterStatus;
      return matchesSeverity && matchesStatus;
    });

    const filterInfo = [];
    if (exportFilterSeverity !== 'all') filterInfo.push(`Severidad: ${exportFilterSeverity}`);
    if (exportFilterStatus !== 'all') filterInfo.push(`Estado: ${exportFilterStatus}`);
    const filterText = filterInfo.length > 0 ? ` (Filtros: ${filterInfo.join(', ')})` : '';

    toast({
      title: `Exportado a ${exportFormat.toUpperCase()}`,
      description: `Se han exportado ${dataToExport.length} de ${alerts.length} registros${filterText}.`,
    });

    setExportDialogOpen(false);
    setExportFormat('');
    setExportFilterSeverity('all');
    setExportFilterStatus('all');
  };

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, 'destructive' | 'secondary' | 'outline' | 'warning'> = { low: 'outline', medium: 'secondary', high: 'warning', critical: 'destructive' };
    return variants[severity] || 'secondary';
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'destructive' | 'secondary' | 'outline' | 'success'> = { active: 'destructive', acknowledged: 'secondary', resolved: 'success', dismissed: 'outline' };
    return variants[status] || 'secondary';
  };

  const filteredAlerts = alerts.filter(alert => {
    const matchesSearch = alert.title.toLowerCase().includes(searchTerm.toLowerCase()) || alert.description.toLowerCase().includes(searchTerm.toLowerCase()) || alert.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSeverity = filterSeverity === 'all' || alert.severity === filterSeverity;
    const matchesStatus = filterStatus === 'all' || alert.status === filterStatus;
    return matchesSearch && matchesSeverity && matchesStatus;
  });

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Alertas de Seguridad</ToolbarTitle>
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
                  <BreadcrumbPage>Alertas de Seguridad</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" onClick={() => setExportDialogOpen(true)}>
              <KeenIcon icon="file-down" className="text-base me-1.5" />
              Exportar
            </Button>
            <Button onClick={() => { window.location.reload(); }}>
              <KeenIcon icon="arrows-circle" className="text-base me-1.5" />
              Actualizar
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
                      placeholder="Buscar por título, descripción o categoría..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={filterSeverity} onValueChange={setFilterSeverity}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Severidad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="low">Baja</SelectItem>
                    <SelectItem value="medium">Media</SelectItem>
                    <SelectItem value="high">Alta</SelectItem>
                    <SelectItem value="critical">Crítica</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="active">Activa</SelectItem>
                    <SelectItem value="acknowledged">Reconocida</SelectItem>
                    <SelectItem value="resolved">Resuelta</SelectItem>
                    <SelectItem value="dismissed">Descartada</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[180px]">Fecha</TableHead>
                    <TableHead>Título</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Severidad</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAlerts.length > 0 ? (
                    filteredAlerts.map((alert) => (
                      <TableRow key={alert.id}>
                        <TableCell className="font-medium">
                          {new Date(alert.timestamp).toLocaleString('es-ES', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </TableCell>
                        <TableCell>{alert.title}</TableCell>
                        <TableCell>{alert.category}</TableCell>
                        <TableCell>
                          <Badge variant={getSeverityBadge(alert.severity)}>{alert.severity}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadge(alert.status)}>{alert.status}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button variant="ghost" size="sm" onClick={() => { setSelectedAlert(alert); setViewDialogOpen(true); }}>
                            <KeenIcon icon="eye" className="text-base" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-12 text-gray-500">
                        {alerts.length === 0 ? 'No hay alertas de seguridad' : 'No se encontraron alertas que coincidan con los filtros'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between mt-6 pt-6 border-t">
              <div className="text-sm text-gray-600">
                Mostrando {filteredAlerts.length} de {alerts.length} registros
              </div>
            </div>
          </CardContent>
        </Card>
      </Container>

      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Exportar Alertas de Seguridad</DialogTitle>
            <DialogDescription>
              Selecciona los filtros y el formato para exportar los datos.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-medium text-blue-900">
                Registros a exportar: {
                  alerts.filter(alert => {
                    const matchesSeverity = exportFilterSeverity === 'all' || alert.severity === exportFilterSeverity;
                    const matchesStatus = exportFilterStatus === 'all' || alert.status === exportFilterStatus;
                    return matchesSeverity && matchesStatus;
                  }).length
                } de {alerts.length}
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="export-severity">Filtrar por severidad</Label>
              <Select value={exportFilterSeverity} onValueChange={setExportFilterSeverity}>
                <SelectTrigger id="export-severity">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="low">Baja</SelectItem>
                  <SelectItem value="medium">Media</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                  <SelectItem value="critical">Crítica</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="export-status">Filtrar por estado</Label>
              <Select value={exportFilterStatus} onValueChange={setExportFilterStatus}>
                <SelectTrigger id="export-status">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos</SelectItem>
                  <SelectItem value="active">Activa</SelectItem>
                  <SelectItem value="acknowledged">Reconocida</SelectItem>
                  <SelectItem value="resolved">Resuelta</SelectItem>
                  <SelectItem value="dismissed">Descartada</SelectItem>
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
              setExportFilterSeverity('all');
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

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalles de la Alerta</DialogTitle>
            <DialogDescription>
              Información completa de la alerta de seguridad.
            </DialogDescription>
          </DialogHeader>
          {selectedAlert && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-600 text-sm">Título</Label>
                  <p className="font-medium mt-1">{selectedAlert.title}</p>
                </div>
                <div>
                  <Label className="text-gray-600 text-sm">Categoría</Label>
                  <p className="font-medium mt-1">{selectedAlert.category}</p>
                </div>
                <div>
                  <Label className="text-gray-600 text-sm">Severidad</Label>
                  <Badge variant={getSeverityBadge(selectedAlert.severity)} className="mt-1">{selectedAlert.severity}</Badge>
                </div>
                <div>
                  <Label className="text-gray-600 text-sm">Estado</Label>
                  <Badge variant={getStatusBadge(selectedAlert.status)} className="mt-1">{selectedAlert.status}</Badge>
                </div>
                <div className="col-span-2">
                  <Label className="text-gray-600 text-sm">Descripción</Label>
                  <p className="font-medium mt-1">{selectedAlert.description}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-gray-600 text-sm">Fecha</Label>
                  <p className="font-medium mt-1">
                    {new Date(selectedAlert.timestamp).toLocaleString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                  </p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button onClick={() => setViewDialogOpen(false)}>Cerrar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
