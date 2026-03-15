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
import { type SecurityAnomaly } from '@/app/actions/security-actions';
import { formatDateTime, formatDateTimeLong, translateAnomalyType, translateSeverity } from '@/lib/security-utils';

interface SecurityAnomaliesClientProps {
  initialAnomalies: SecurityAnomaly[];
}

export function SecurityAnomaliesClient({ initialAnomalies }: SecurityAnomaliesClientProps) {
  const [anomalies] = useState<SecurityAnomaly[]>(initialAnomalies);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterSeverity, setFilterSeverity] = useState('all');
  const [filterStatus, setFilterStatus] = useState('all');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedAnomaly, setSelectedAnomaly] = useState<SecurityAnomaly | null>(null);

  const filteredAnomalies = anomalies.filter(anomaly => {
    const userName = anomaly.userName || '';
    const userEmail = anomaly.userEmail || '';
    const type = anomaly.type || '';
    const description = anomaly.description || '';
    
    const matchesSearch = userName.toLowerCase().includes(searchTerm.toLowerCase()) || userEmail.toLowerCase().includes(searchTerm.toLowerCase()) || type.toLowerCase().includes(searchTerm.toLowerCase()) || description.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || anomaly.type === filterType;
    const matchesSeverity = filterSeverity === 'all' || anomaly.severity === filterSeverity;
    const matchesStatus = filterStatus === 'all' || anomaly.status === filterStatus;
    return matchesSearch && matchesType && matchesSeverity && matchesStatus;
  });

  const getSeverityBadge = (severity: string) => {
    const variants: Record<string, 'destructive' | 'secondary' | 'outline' | 'warning'> = { low: 'outline', medium: 'secondary', high: 'warning', critical: 'destructive' };
    return variants[severity] || 'secondary';
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'destructive' | 'secondary' | 'outline' | 'success'> = { open: 'destructive', investigating: 'secondary', resolved: 'success', 'false-positive': 'outline' };
    return variants[status] || 'secondary';
  };

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Detección de Anomalías</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink href="/">Inicio</BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbLink href="/security/overview">Seguridad</BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Detección de Anomalías</BreadcrumbPage></BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions>
            <Button onClick={() => { window.location.reload(); }}><KeenIcon icon="arrows-circle" className="text-base me-1.5" />Actualizar</Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-5">
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-2">Total Anomalías</p>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{anomalies.length}</p>
                </div>
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20">
                  <KeenIcon icon="information-5" className="text-3xl text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-red-50 to-rose-50 dark:from-red-950/30 dark:to-rose-950/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-red-700 dark:text-red-400 mb-2">Críticas</p>
                  <p className="text-3xl font-bold text-red-900 dark:text-red-100">{anomalies.filter(a => a.severity === 'critical').length}</p>
                </div>
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-red-500/10 dark:bg-red-500/20">
                  <KeenIcon icon="danger" className="text-3xl text-red-600 dark:text-red-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-2">Abiertas</p>
                  <p className="text-3xl font-bold text-amber-900 dark:text-amber-100">{anomalies.filter(a => a.status === 'open').length}</p>
                </div>
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20">
                  <KeenIcon icon="notification-status" className="text-3xl text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">Resueltas</p>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-100">{anomalies.filter(a => a.status === 'resolved').length}</p>
                </div>
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                  <KeenIcon icon="check-circle" className="text-3xl text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>

      <Container>
        <Card className="border-0 shadow-lg">
          <CardContent className="p-7.5">
            <div className="flex flex-col gap-4 mb-6">
              <div className="flex gap-2">
                <div className="flex-1">
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none"><KeenIcon icon="magnifier" className="text-gray-400" /></div>
                    <Input placeholder="Buscar por tipo, usuario o descripción..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
                  </div>
                </div>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-[200px]"><SelectValue placeholder="Tipo" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="unusual-location">Ubicación Inusual</SelectItem>
                    <SelectItem value="unusual-time">Hora Inusual</SelectItem>
                    <SelectItem value="multiple-failed-logins">Múltiples Fallos</SelectItem>
                    <SelectItem value="suspicious-activity">Actividad Sospechosa</SelectItem>
                    <SelectItem value="privilege-escalation">Escalada de Privilegios</SelectItem>
                    <SelectItem value="brute-force">Fuerza Bruta</SelectItem>
                    <SelectItem value="data-exfiltration">Exfiltración de Datos</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterSeverity} onValueChange={setFilterSeverity}>
                  <SelectTrigger className="w-[150px]"><SelectValue placeholder="Severidad" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="low">Baja</SelectItem>
                    <SelectItem value="medium">Media</SelectItem>
                    <SelectItem value="high">Alta</SelectItem>
                    <SelectItem value="critical">Crítica</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[150px]"><SelectValue placeholder="Estado" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="open">Abierta</SelectItem>
                    <SelectItem value="investigating">Investigando</SelectItem>
                    <SelectItem value="resolved">Resuelta</SelectItem>
                    <SelectItem value="false-positive">Falso Positivo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-[180px]">Detectada</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Severidad</TableHead>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Descripción</TableHead>
                    <TableHead>Estado</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredAnomalies.length > 0 ? (
                    filteredAnomalies.map((anomaly) => (
                      <TableRow key={anomaly.id}>
                        <TableCell className="font-medium">{formatDateTime(anomaly.detectedAt)}</TableCell>
                        <TableCell>{anomaly.type}</TableCell>
                        <TableCell><Badge variant={getSeverityBadge(anomaly.severity)}>{anomaly.severity}</Badge></TableCell>
                        <TableCell><div className="flex flex-col">{anomaly.userName ? <><span className="font-medium">{anomaly.userName}</span><span className="text-sm text-gray-500">{anomaly.userEmail}</span></> : <span className="text-gray-500">-</span>}</div></TableCell>
                        <TableCell className="max-w-xs truncate">{anomaly.description}</TableCell>
                        <TableCell><Badge variant={getStatusBadge(anomaly.status)}>{anomaly.status}</Badge></TableCell>
                        <TableCell className="text-right"><Button variant="ghost" size="sm" onClick={() => { setSelectedAnomaly(anomaly); setViewDialogOpen(true); }}><KeenIcon icon="eye" className="text-base" /></Button></TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow><TableCell colSpan={7} className="text-center py-12 text-gray-500">{anomalies.length === 0 ? 'No se han detectado anomalías de seguridad' : 'No se encontraron registros que coincidan con los filtros'}</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between mt-6 pt-6 border-t">
              <div className="text-sm text-gray-600">Mostrando {filteredAnomalies.length} de {anomalies.length} registros</div>
            </div>
          </CardContent>
        </Card>
      </Container>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalles de la Anomalía</DialogTitle>
            <DialogDescription>Información completa de la anomalía de seguridad detectada.</DialogDescription>
          </DialogHeader>
          {selectedAnomaly && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label className="text-gray-600 text-sm">Tipo</Label><p className="font-medium mt-1">{selectedAnomaly.type}</p></div>
                <div><Label className="text-gray-600 text-sm">Severidad</Label><Badge variant={getSeverityBadge(selectedAnomaly.severity)} className="mt-1">{selectedAnomaly.severity}</Badge></div>
                <div><Label className="text-gray-600 text-sm">Usuario</Label><p className="font-medium mt-1">{selectedAnomaly.userName || 'N/A'}</p></div>
                <div><Label className="text-gray-600 text-sm">Email</Label><p className="font-medium mt-1">{selectedAnomaly.userEmail || 'N/A'}</p></div>
                <div><Label className="text-gray-600 text-sm">IP</Label><p className="font-medium mt-1 font-mono">{selectedAnomaly.ipAddress || 'N/A'}</p></div>
                <div><Label className="text-gray-600 text-sm">Estado</Label><Badge variant={getStatusBadge(selectedAnomaly.status)} className="mt-1">{selectedAnomaly.status}</Badge></div>
                <div className="col-span-2"><Label className="text-gray-600 text-sm">Descripción</Label><p className="font-medium mt-1">{selectedAnomaly.description}</p></div>
                <div className="col-span-2"><Label className="text-gray-600 text-sm">Detectada</Label><p className="font-medium mt-1">{formatDateTimeLong(selectedAnomaly.detectedAt)}</p></div>
                {selectedAnomaly.resolvedAt && <div className="col-span-2"><Label className="text-gray-600 text-sm">Resuelta</Label><p className="font-medium mt-1">{formatDateTimeLong(selectedAnomaly.resolvedAt)}</p></div>}
                {selectedAnomaly.notes && <div className="col-span-2"><Label className="text-gray-600 text-sm">Notas</Label><p className="font-medium mt-1">{selectedAnomaly.notes}</p></div>}
              </div>
            </div>
          )}
          <DialogFooter><Button onClick={() => setViewDialogOpen(false)}>Cerrar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
