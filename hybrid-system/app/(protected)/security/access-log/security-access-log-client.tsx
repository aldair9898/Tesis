'use client';

import { useState } from 'react';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarActions, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar';
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbSeparator, BreadcrumbPage } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { KeenIcon } from '@/components/keenicons';
import { useToast } from '@/hooks/use-toast';
import { type AccessLog } from '@/app/actions/security-actions';

interface SecurityAccessLogClientProps {
  initialLogs: AccessLog[];
}

export function SecurityAccessLogClient({ initialLogs }: SecurityAccessLogClientProps) {
  const { toast } = useToast();
  const [logs] = useState<AccessLog[]>(initialLogs);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterAction, setFilterAction] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('');
  const [exportFilterAction, setExportFilterAction] = useState('all');
  const [exportFilterStatus, setExportFilterStatus] = useState('all');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AccessLog | null>(null);

  const handleExport = () => {
    if (!exportFormat) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Por favor selecciona un formato de exportación.',
      });
      return;
    }

    const dataToExport = logs.filter(log => {
      const matchesAction = exportFilterAction === 'all' || log.action === exportFilterAction;
      const matchesStatus = exportFilterStatus === 'all' || log.status === exportFilterStatus;
      return matchesAction && matchesStatus;
    });

    const filterInfo = [];
    if (exportFilterAction !== 'all') filterInfo.push(`Acción: ${exportFilterAction}`);
    if (exportFilterStatus !== 'all') filterInfo.push(`Estado: ${exportFilterStatus}`);
    const filterText = filterInfo.length > 0 ? ` (Filtros: ${filterInfo.join(', ')})` : '';

    toast({
      title: `Exportado a ${exportFormat.toUpperCase()}`,
      description: `Se han exportado ${dataToExport.length} de ${logs.length} registros${filterText}.`,
    });

    setExportDialogOpen(false);
    setExportFormat('');
    setExportFilterAction('all');
    setExportFilterStatus('all');
  };

  const filteredLogs = logs.filter(log => {
    const userName = log.userName || '';
    const userEmail = log.userEmail || '';
    const systemName = log.systemName || '';
    const resourceName = log.resourceName || '';
    
    const matchesSearch = 
      userName.toLowerCase().includes(searchTerm.toLowerCase()) || 
      userEmail.toLowerCase().includes(searchTerm.toLowerCase()) || 
      systemName.toLowerCase().includes(searchTerm.toLowerCase()) || 
      resourceName.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesAction = filterAction === 'all' || log.action === filterAction;
    const matchesStatus = filterStatus === 'all' || log.status === filterStatus;
    return matchesSearch && matchesAction && matchesStatus;
  });

  const getActionBadge = (action: string) => {
    const variants: Record<string, 'destructive' | 'outline' | 'secondary' | 'success'> = { grant: 'success', revoke: 'destructive', modify: 'secondary', access: 'outline', denied: 'destructive' };
    return variants[action] || 'secondary';
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'destructive' | 'secondary' | 'success'> = { success: 'success', failed: 'destructive', pending: 'secondary' };
    return variants[status] || 'secondary';
  };

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Control de Accesos</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink href="/">Inicio</BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbLink href="/security/overview">Seguridad</BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Control de Accesos</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" onClick={() => setExportDialogOpen(true)}>
              <KeenIcon icon="file-down" className="text-base me-1.5" />
              Exportar
            </Button>
            <Button onClick={() => { window.location.reload(); }}><KeenIcon icon="arrows-circle" className="text-base me-1.5" />Actualizar</Button>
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
                      placeholder="Buscar por usuario, sistema o recurso..." 
                      value={searchTerm} 
                      onChange={(e) => setSearchTerm(e.target.value)} 
                      className="pl-10" 
                    />
                  </div>
                </div>
                <Select value={filterAction} onValueChange={setFilterAction}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Acción" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas las acciones</SelectItem>
                    <SelectItem value="grant">Concedido</SelectItem>
                    <SelectItem value="revoke">Revocado</SelectItem>
                    <SelectItem value="modify">Modificado</SelectItem>
                    <SelectItem value="access">Acceso</SelectItem>
                    <SelectItem value="denied">Denegado</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[160px]">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="success">Exitoso</SelectItem>
                    <SelectItem value="failed">Fallido</SelectItem>
                    <SelectItem value="pending">Pendiente</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[180px]">Fecha y Hora</TableHead>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Sistema</TableHead>
                    <TableHead>Recurso</TableHead>
                    <TableHead>Acción</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.length > 0 ? (
                    filteredLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">{new Date(log.timestamp).toLocaleString('es-ES', { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}</TableCell>
                        <TableCell><div className="flex flex-col"><span className="font-medium">{log.userName}</span><span className="text-sm text-gray-500">{log.userEmail}</span></div></TableCell>
                        <TableCell>{log.systemName}</TableCell>
                        <TableCell>{log.resourceName || '-'}</TableCell>
                        <TableCell><Badge variant={getActionBadge(log.action)}>{log.action}</Badge></TableCell>
                        <TableCell><Badge variant={getStatusBadge(log.status)}>{log.status}</Badge></TableCell>
                        <TableCell className="text-right"><Button variant="ghost" size="sm" onClick={() => { setSelectedLog(log); setViewDialogOpen(true); }}><KeenIcon icon="eye" className="text-base" /></Button></TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow><TableCell colSpan={7} className="text-center py-12 text-gray-500">{logs.length === 0 ? 'No hay registros de control de accesos en la base de datos' : 'No se encontraron registros que coincidan con los filtros'}</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between mt-6 pt-6 border-t">
              <div className="text-sm text-gray-600">Mostrando {filteredLogs.length} de {logs.length} registros</div>
            </div>
          </CardContent>
        </Card>
      </Container>

      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Exportar Control de Accesos</DialogTitle>
            <DialogDescription>
              Selecciona los filtros y el formato para exportar los datos.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-medium text-blue-900">
                Registros a exportar: {
                  logs.filter(log => {
                    const matchesAction = exportFilterAction === 'all' || log.action === exportFilterAction;
                    const matchesStatus = exportFilterStatus === 'all' || log.status === exportFilterStatus;
                    return matchesAction && matchesStatus;
                  }).length
                } de {logs.length}
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="export-action">Filtrar por acción</Label>
              <Select value={exportFilterAction} onValueChange={setExportFilterAction}>
                <SelectTrigger id="export-action">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las acciones</SelectItem>
                  <SelectItem value="grant">Concedido</SelectItem>
                  <SelectItem value="revoke">Revocado</SelectItem>
                  <SelectItem value="modify">Modificado</SelectItem>
                  <SelectItem value="access">Acceso</SelectItem>
                  <SelectItem value="denied">Denegado</SelectItem>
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
                  <SelectItem value="success">Exitoso</SelectItem>
                  <SelectItem value="failed">Fallido</SelectItem>
                  <SelectItem value="pending">Pendiente</SelectItem>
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
            <DialogTitle>Detalles del Registro de Acceso</DialogTitle>
            <DialogDescription>Información completa del registro de control de accesos.</DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label className="text-gray-600 text-sm">Usuario</Label><p className="font-medium mt-1">{selectedLog.userName}</p></div>
                <div><Label className="text-gray-600 text-sm">Email</Label><p className="font-medium mt-1">{selectedLog.userEmail}</p></div>
                <div><Label className="text-gray-600 text-sm">Sistema</Label><p className="font-medium mt-1">{selectedLog.systemName}</p></div>
                <div><Label className="text-gray-600 text-sm">Recurso</Label><p className="font-medium mt-1">{selectedLog.resourceName || 'N/A'}</p></div>
                <div><Label className="text-gray-600 text-sm">Acción</Label><Badge variant={getActionBadge(selectedLog.action)} className="mt-1">{selectedLog.action}</Badge></div>
                <div><Label className="text-gray-600 text-sm">Estado</Label><Badge variant={getStatusBadge(selectedLog.status)} className="mt-1">{selectedLog.status}</Badge></div>
                {selectedLog.grantedByName && <div className="col-span-2"><Label className="text-gray-600 text-sm">Concedido por</Label><p className="font-medium mt-1">{selectedLog.grantedByName}</p></div>}
                {selectedLog.reason && <div className="col-span-2"><Label className="text-gray-600 text-sm">Razón</Label><p className="font-medium mt-1">{selectedLog.reason}</p></div>}
                <div className="col-span-2"><Label className="text-gray-600 text-sm">Fecha y Hora</Label><p className="font-medium mt-1">{new Date(selectedLog.timestamp).toLocaleString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</p></div>
              </div>
            </div>
          )}
          <DialogFooter><Button onClick={() => setViewDialogOpen(false)}>Cerrar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
