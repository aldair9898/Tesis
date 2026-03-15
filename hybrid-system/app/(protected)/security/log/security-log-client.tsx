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
import { type SecurityLogEntry } from '@/app/actions/security-actions';

interface SecurityLogClientProps {
  initialLogs: SecurityLogEntry[];
}

export function SecurityLogClient({ initialLogs }: SecurityLogClientProps) {
  const { toast } = useToast();
  const [logs] = useState<SecurityLogEntry[]>(initialLogs);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterLevel, setFilterLevel] = useState('all');
  const [filterCategory, setFilterCategory] = useState('all');
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportFormat, setExportFormat] = useState('');
  const [exportFilterLevel, setExportFilterLevel] = useState('all');
  const [exportFilterCategory, setExportFilterCategory] = useState('all');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedLog, setSelectedLog] = useState<SecurityLogEntry | null>(null);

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
      const matchesLevel = exportFilterLevel === 'all' || log.level === exportFilterLevel;
      const matchesCategory = exportFilterCategory === 'all' || log.category === exportFilterCategory;
      return matchesLevel && matchesCategory;
    });

    const filterInfo = [];
    if (exportFilterLevel !== 'all') filterInfo.push(`Nivel: ${exportFilterLevel}`);
    if (exportFilterCategory !== 'all') filterInfo.push(`Categoría: ${exportFilterCategory}`);
    const filterText = filterInfo.length > 0 ? ` (Filtros: ${filterInfo.join(', ')})` : '';

    toast({
      title: `Exportado a ${exportFormat.toUpperCase()}`,
      description: `Se han exportado ${dataToExport.length} de ${logs.length} registros${filterText}.`,
    });

    setExportDialogOpen(false);
    setExportFormat('');
    setExportFilterLevel('all');
    setExportFilterCategory('all');
  };

  const getLevelBadge = (level: string) => {
    const variants: Record<string, 'destructive' | 'secondary' | 'outline' | 'info'> = { 
      debug: 'outline', 
      info: 'info', 
      warning: 'secondary', 
      error: 'destructive', 
      critical: 'destructive' 
    };
    return variants[level] || 'outline';
  };

  const filteredLogs = logs.filter(log => {
    const message = log.message || '';
    const category = log.category || '';
    const userId = log.userId || '';
    
    const matchesSearch = message.toLowerCase().includes(searchTerm.toLowerCase()) || 
      category.toLowerCase().includes(searchTerm.toLowerCase()) ||
      userId.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLevel = filterLevel === 'all' || log.level === filterLevel;
    const matchesCategory = filterCategory === 'all' || log.category === filterCategory;
    return matchesSearch && matchesLevel && matchesCategory;
  });

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Registro de Seguridad Consolidado</ToolbarTitle>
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
                  <BreadcrumbPage>Registro de Seguridad</BreadcrumbPage>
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
                      placeholder="Buscar en logs..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={filterLevel} onValueChange={setFilterLevel}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Nivel" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los niveles</SelectItem>
                    <SelectItem value="debug">Debug</SelectItem>
                    <SelectItem value="info">Info</SelectItem>
                    <SelectItem value="warning">Warning</SelectItem>
                    <SelectItem value="error">Error</SelectItem>
                    <SelectItem value="critical">Critical</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterCategory} onValueChange={setFilterCategory}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="authentication">Autenticación</SelectItem>
                    <SelectItem value="authorization">Autorización</SelectItem>
                    <SelectItem value="data-access">Acceso a Datos</SelectItem>
                    <SelectItem value="system">Sistema</SelectItem>
                    <SelectItem value="audit">Auditoría</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[180px]">Fecha</TableHead>
                    <TableHead>Nivel</TableHead>
                    <TableHead>Categoría</TableHead>
                    <TableHead>Mensaje</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLogs.length > 0 ? (
                    filteredLogs.map((log) => (
                      <TableRow key={log.id}>
                        <TableCell className="font-medium">
                          {new Date(log.timestamp).toLocaleString('es-ES', { 
                            year: 'numeric', 
                            month: '2-digit', 
                            day: '2-digit', 
                            hour: '2-digit', 
                            minute: '2-digit',
                            second: '2-digit'
                          })}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getLevelBadge(log.level)}>{log.level}</Badge>
                        </TableCell>
                        <TableCell>{log.category}</TableCell>
                        <TableCell className="max-w-md truncate">{log.message}</TableCell>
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
                      <TableCell colSpan={5} className="text-center py-12 text-gray-500">
                        {logs.length === 0 
                          ? 'No hay registros de seguridad' 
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
            <DialogTitle>Exportar Registro de Seguridad</DialogTitle>
            <DialogDescription>
              Selecciona los filtros y el formato para exportar los datos.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm font-medium text-blue-900">
                Registros a exportar: {
                  logs.filter(log => {
                    const matchesLevel = exportFilterLevel === 'all' || log.level === exportFilterLevel;
                    const matchesCategory = exportFilterCategory === 'all' || log.category === exportFilterCategory;
                    return matchesLevel && matchesCategory;
                  }).length
                } de {logs.length}
              </p>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="export-level">Filtrar por nivel</Label>
              <Select value={exportFilterLevel} onValueChange={setExportFilterLevel}>
                <SelectTrigger id="export-level">
                  <SelectValue placeholder="Todos" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los niveles</SelectItem>
                  <SelectItem value="debug">Debug</SelectItem>
                  <SelectItem value="info">Info</SelectItem>
                  <SelectItem value="warning">Warning</SelectItem>
                  <SelectItem value="error">Error</SelectItem>
                  <SelectItem value="critical">Critical</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="grid gap-2">
              <Label htmlFor="export-category">Filtrar por categoría</Label>
              <Select value={exportFilterCategory} onValueChange={setExportFilterCategory}>
                <SelectTrigger id="export-category">
                  <SelectValue placeholder="Todas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas</SelectItem>
                  <SelectItem value="authentication">Autenticación</SelectItem>
                  <SelectItem value="authorization">Autorización</SelectItem>
                  <SelectItem value="data-access">Acceso a Datos</SelectItem>
                  <SelectItem value="system">Sistema</SelectItem>
                  <SelectItem value="audit">Auditoría</SelectItem>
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
              setExportFilterLevel('all');
              setExportFilterCategory('all');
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
            <DialogTitle>Detalles del Log</DialogTitle>
            <DialogDescription>
              Información completa del registro de seguridad.
            </DialogDescription>
          </DialogHeader>
          {selectedLog && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-gray-600 text-sm">Nivel</Label>
                  <Badge variant={getLevelBadge(selectedLog.level)} className="mt-1">
                    {selectedLog.level}
                  </Badge>
                </div>
                <div>
                  <Label className="text-gray-600 text-sm">Categoría</Label>
                  <p className="font-medium mt-1">{selectedLog.category}</p>
                </div>
                <div className="col-span-2">
                  <Label className="text-gray-600 text-sm">Mensaje</Label>
                  <p className="font-medium mt-1">{selectedLog.message}</p>
                </div>
                {selectedLog.userId && (
                  <div className="col-span-2">
                    <Label className="text-gray-600 text-sm">Usuario ID</Label>
                    <p className="font-medium mt-1 font-mono text-sm">{selectedLog.userId}</p>
                  </div>
                )}
                {selectedLog.metadata && (
                  <div className="col-span-2">
                    <Label className="text-gray-600 text-sm">Metadata</Label>
                    <pre className="font-mono text-xs mt-1 p-3 bg-gray-50 rounded border overflow-x-auto">
                      {JSON.stringify(selectedLog.metadata, null, 2)}
                    </pre>
                  </div>
                )}
                <div className="col-span-2">
                  <Label className="text-gray-600 text-sm">Fecha y Hora</Label>
                  <p className="font-medium mt-1">
                    {new Date(selectedLog.timestamp).toLocaleString('es-ES', { 
                      weekday: 'long', 
                      year: 'numeric', 
                      month: 'long', 
                      day: 'numeric', 
                      hour: '2-digit', 
                      minute: '2-digit',
                      second: '2-digit'
                    })}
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
