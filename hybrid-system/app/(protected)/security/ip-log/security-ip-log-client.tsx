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
import { type IPLog } from '@/app/actions/security-actions';
import { formatDateTime, formatDateTimeLong } from '@/lib/security-utils';

interface SecurityIPLogClientProps {
  initialLogs: IPLog[];
}

export function SecurityIPLogClient({ initialLogs }: SecurityIPLogClientProps) {
  const { toast } = useToast();
  const [logs] = useState<IPLog[]>(initialLogs);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSuspicious, setFilterSuspicious] = useState('all');
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('');
  const [exportFilterSuspicious, setExportFilterSuspicious] = useState('all');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<IPLog | null>(null);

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
      const matchesSuspicious = exportFilterSuspicious === 'all' || (exportFilterSuspicious === 'suspicious' ? log.isSuspicious : !log.isSuspicious);
      return matchesSuspicious;
    });

    const filterInfo = [];
    if (exportFilterSuspicious !== 'all') filterInfo.push(`Sospechosas: ${exportFilterSuspicious === 'suspicious' ? 'Sí' : 'No'}`);
    const filterText = filterInfo.length > 0 ? ` (Filtros: ${filterInfo.join(', ')})` : '';

    toast({
      title: `Exportado a ${exportFormat.toUpperCase()}`,
      description: `Se han exportado ${dataToExport.length} de ${logs.length} registros${filterText}.`,
    });

    setExportDialogOpen(false);
    setExportFormat('');
    setExportFilterSuspicious('all');
  };

  const filteredLogs = logs.filter(log => {
    const userName = log.userName || '';
    const userEmail = log.userEmail || '';
    const action = log.action || '';
    
    const matchesSearch = log.ipAddress.includes(searchTerm) || 
      userName.toLowerCase().includes(searchTerm.toLowerCase()) || 
      userEmail.toLowerCase().includes(searchTerm.toLowerCase()) || 
      action.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesSuspicious = filterSuspicious === 'all' || (filterSuspicious === 'suspicious' ? log.isSuspicious : !log.isSuspicious);
    return matchesSearch && matchesSuspicious;
  });

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Registro de Direcciones IP</ToolbarTitle>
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
                  <BreadcrumbPage>Registro de Direcciones IP</BreadcrumbPage>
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
                      placeholder="Buscar por IP, usuario o acción..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={filterSuspicious} onValueChange={setFilterSuspicious}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="suspicious">Sospechosas</SelectItem>
                    <SelectItem value="normal">Normales</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[180px]">Fecha</TableHead>
                    <TableHead>IP</TableHead>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Acción</TableHead>
                    <TableHead>Ubicación</TableHead>
                    <TableHead>Sospechosa</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.length > 0 ? (
                    filteredLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">
                          {formatDateTime(log.timestamp)}
                        </TableCell>
                        <TableCell className="font-mono text-sm">{log.ipAddress}</TableCell>
                        <TableCell>
                          <div className="flex flex-col">
                            {log.userName ? (
                              <>
                                <span className="font-medium">{log.userName}</span>
                                <span className="text-sm text-gray-500">{log.userEmail}</span>
                              </>
                            ) : (
                              <span className="text-gray-500">-</span>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{log.action}</TableCell>
                        <TableCell>
                          {log.location?.city && log.location?.country 
                            ? `${log.location.city}, ${log.location.country}` 
                            : '-'}
                        </TableCell>
                        <TableCell>
                          {log.isSuspicious ? (
                            <Badge variant="destructive">Sí</Badge>
                          ) : (
                            <Badge variant="outline">No</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={() => { 
                              setSelectedLog(log); 
                              setViewDialogOpen(true); 
                            }}
                          >
                            <KeenIcon icon="eye" className="text-base" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-12 text-gray-500">
                        {logs.length === 0 
                          ? 'No hay registro de IPs' 
                          : 'No se encontraron registros que coincidan con los filtros'}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between mt-6 pt-6 border-t">
              <div className="text-sm text-gray-600">
                Mostrando {filteredLogs.length} de {logs.length} registros
              </div>
            </div>
          </CardContent>
        </Card>
      </Container>

      <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Exportar Registro de IPs</DialogTitle>
            <DialogDescription>
              Selecciona los filtros y el formato para exportar los datos.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-medium text-blue-900">
                Registros a exportar: {
                  logs.filter(log => {
                    const matchesSuspicious = exportFilterSuspicious === 'all' || (exportFilterSuspicious === 'suspicious' ? log.isSuspicious : !log.isSuspicious);
                    return matchesSuspicious;
                  }).length
                } de {logs.length}
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="export-suspicious">Filtrar por estado</Label>
              <Select value={exportFilterSuspicious} onValueChange={setExportFilterSuspicious}>
                <SelectTrigger id="export-suspicious">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="suspicious">Sospechosas</SelectItem>
                  <SelectItem value="normal">Normales</SelectItem>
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
              setExportFilterSuspicious('all');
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
            <DialogTitle>Detalles del Registro de IP</DialogTitle>
            <DialogDescription>
              Información completa del registro de IP.
            </DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-600 text-sm">IP</Label>
                  <p className="font-medium mt-1 font-mono">{selectedLog.ipAddress}</p>
                </div>
                <div>
                  <Label className="text-gray-600 text-sm">Sospechosa</Label>
                  <p className="font-medium mt-1">{selectedLog.isSuspicious ? 'Sí' : 'No'}</p>
                </div>
                <div>
                  <Label className="text-gray-600 text-sm">Lista Negra</Label>
                  <p className="font-medium mt-1">{selectedLog.isBlacklisted ? 'Sí' : 'No'}</p>
                </div>
                <div>
                  <Label className="text-gray-600 text-sm">Acción</Label>
                  <p className="font-medium mt-1">{selectedLog.action}</p>
                </div>
                <div>
                  <Label className="text-gray-600 text-sm">Usuario</Label>
                  <p className="font-medium mt-1">{selectedLog.userName || 'N/A'}</p>
                </div>
                <div>
                  <Label className="text-gray-600 text-sm">Email</Label>
                  <p className="font-medium mt-1">{selectedLog.userEmail || 'N/A'}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-gray-600 text-sm">Ubicación</Label>
                  <p className="font-medium mt-1">
                    {selectedLog.location?.city && selectedLog.location?.country 
                      ? `${selectedLog.location.city}, ${selectedLog.location.country}` 
                      : 'No disponible'}
                  </p>
                </div>
                <div className="col-span-2">
                  <Label className="text-gray-600 text-sm">Fecha y Hora</Label>
                  <p className="font-medium mt-1">
                    {formatDateTimeLong(selectedLog.timestamp)}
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
