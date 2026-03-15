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
import { type UserDevice } from '@/app/actions/security-actions';
import { formatDateTime, formatDateTimeLong } from '@/lib/security-utils';

interface SecurityDevicesClientProps {
  initialDevices: UserDevice[];
}

export function SecurityDevicesClient({ initialDevices }: SecurityDevicesClientProps) {
  const [devices] = useState<UserDevice[]>(initialDevices);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState('all');
  const [filterTrust, setFilterTrust] = useState('all');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState<UserDevice | null>(null);

  const filteredDevices = devices.filter(device => {
    const userName = device.userName || '';
    const userEmail = device.userEmail || '';
    const deviceName = device.deviceName || '';
    const browser = device.browser || '';
    const os = device.os || '';
    
    const matchesSearch = userName.toLowerCase().includes(searchTerm.toLowerCase()) || userEmail.toLowerCase().includes(searchTerm.toLowerCase()) || deviceName.toLowerCase().includes(searchTerm.toLowerCase()) || browser.toLowerCase().includes(searchTerm.toLowerCase()) || os.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = filterType === 'all' || device.deviceType === filterType;
    const matchesTrust = filterTrust === 'all' || (filterTrust === 'trusted' ? device.isTrusted : !device.isTrusted);
    return matchesSearch && matchesType && matchesTrust;
  });

  const getDeviceIcon = (type: string) => {
    const icons: Record<string, string> = { desktop: 'monitor', mobile: 'phone', tablet: 'tablet', unknown: 'question' };
    return icons[type] || 'question';
  };

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Dispositivos y Navegadores</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem><BreadcrumbLink href="/">Inicio</BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbLink href="/security/overview">Seguridad</BreadcrumbLink></BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem><BreadcrumbPage>Dispositivos y Navegadores</BreadcrumbPage></BreadcrumbItem>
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
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-2">Total Dispositivos</p>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">{devices.length}</p>
                </div>
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20">
                  <KeenIcon icon="devices" className="text-3xl text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">Confiables</p>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-100">{devices.filter(d => d.isTrusted).length}</p>
                </div>
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                  <KeenIcon icon="shield-tick" className="text-3xl text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-2">No Confiables</p>
                  <p className="text-3xl font-bold text-amber-900 dark:text-amber-100">{devices.filter(d => !d.isTrusted).length}</p>
                </div>
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20">
                  <KeenIcon icon="shield-cross" className="text-3xl text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-purple-50 to-violet-50 dark:from-purple-950/30 dark:to-violet-950/30">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700 dark:text-purple-400 mb-2">Últimos 7 días</p>
                  <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">{devices.filter(d => new Date(d.lastSeen).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000).length}</p>
                </div>
                <div className="flex items-center justify-center w-16 h-16 rounded-2xl bg-purple-500/10 dark:bg-purple-500/20">
                  <KeenIcon icon="chart-line-up-2" className="text-3xl text-purple-600 dark:text-purple-400" />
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
                    <Input placeholder="Buscar por dispositivo, navegador o usuario..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-10" />
                  </div>
                </div>
                <Select value={filterType} onValueChange={setFilterType}>
                  <SelectTrigger className="w-[180px]"><SelectValue placeholder="Tipo" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="desktop">Escritorio</SelectItem>
                    <SelectItem value="mobile">Móvil</SelectItem>
                    <SelectItem value="tablet">Tablet</SelectItem>
                    <SelectItem value="unknown">Desconocido</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={filterTrust} onValueChange={setFilterTrust}>
                  <SelectTrigger className="w-[180px]"><SelectValue placeholder="Confianza" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="trusted">Confiables</SelectItem>
                    <SelectItem value="untrusted">No Confiables</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Usuario</TableHead>
                    <TableHead>Dispositivo</TableHead>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Sistema</TableHead>
                    <TableHead>Navegador</TableHead>
                    <TableHead>Última Vez</TableHead>
                    <TableHead>Confiable</TableHead>
                    <TableHead className="text-right">Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredDevices.length > 0 ? (
                    filteredDevices.map((device) => (
                      <TableRow key={device.id}>
                        <TableCell><div className="flex flex-col"><span className="font-medium">{device.userName}</span><span className="text-sm text-gray-500">{device.userEmail}</span></div></TableCell>
                        <TableCell>{device.deviceName}</TableCell>
                        <TableCell><div className="flex items-center gap-2"><KeenIcon icon={getDeviceIcon(device.deviceType)} className="text-base" /><span>{device.deviceType}</span></div></TableCell>
                        <TableCell>{device.os} {device.osVersion && `${device.osVersion}`}</TableCell>
                        <TableCell>{device.browser} {device.browserVersion && `${device.browserVersion}`}</TableCell>
                        <TableCell className="text-sm">{formatDateTime(device.lastSeen)}</TableCell>
                        <TableCell>{device.isTrusted ? <Badge variant="success">Sí</Badge> : <Badge variant="secondary">No</Badge>}</TableCell>
                        <TableCell className="text-right"><Button variant="ghost" size="sm" onClick={() => { setSelectedDevice(device); setViewDialogOpen(true); }}><KeenIcon icon="eye" className="text-base" /></Button></TableCell>
                      </TableRow>
                    ))
                  ) : (
                    <TableRow><TableCell colSpan={8} className="text-center py-12 text-gray-500">{devices.length === 0 ? 'No hay dispositivos registrados' : 'No se encontraron registros que coincidan con los filtros'}</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between mt-6 pt-6 border-t">
              <div className="text-sm text-gray-600">Mostrando {filteredDevices.length} de {devices.length} registros</div>
            </div>
          </CardContent>
        </Card>
      </Container>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalles del Dispositivo</DialogTitle>
            <DialogDescription>Información completa del dispositivo registrado.</DialogDescription>
          </DialogHeader>
          {selectedDevice && (
            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div><Label className="text-gray-600 text-sm">Usuario</Label><p className="font-medium mt-1">{selectedDevice.userName}</p></div>
                <div><Label className="text-gray-600 text-sm">Email</Label><p className="font-medium mt-1">{selectedDevice.userEmail}</p></div>
                <div><Label className="text-gray-600 text-sm">Dispositivo</Label><p className="font-medium mt-1">{selectedDevice.deviceName}</p></div>
                <div><Label className="text-gray-600 text-sm">Tipo</Label><p className="font-medium mt-1">{selectedDevice.deviceType}</p></div>
                <div><Label className="text-gray-600 text-sm">Sistema Operativo</Label><p className="font-medium mt-1">{selectedDevice.os} {selectedDevice.osVersion}</p></div>
                <div><Label className="text-gray-600 text-sm">Navegador</Label><p className="font-medium mt-1">{selectedDevice.browser} {selectedDevice.browserVersion}</p></div>
                <div><Label className="text-gray-600 text-sm">Última IP</Label><p className="font-medium mt-1 font-mono">{selectedDevice.lastIpAddress}</p></div>
                <div><Label className="text-gray-600 text-sm">Veces Usado</Label><p className="font-medium mt-1">{selectedDevice.loginCount}</p></div>
                <div><Label className="text-gray-600 text-sm">Confiable</Label><p className="font-medium mt-1">{selectedDevice.isTrusted ? 'Sí' : 'No'}</p></div>
                <div><Label className="text-gray-600 text-sm">Ubicación</Label><p className="font-medium mt-1">{selectedDevice.location?.city && selectedDevice.location?.country ? `${selectedDevice.location.city}, ${selectedDevice.location.country}` : 'No disponible'}</p></div>
                <div className="col-span-2"><Label className="text-gray-600 text-sm">Visto por Primera Vez</Label><p className="font-medium mt-1">{formatDateTimeLong(selectedDevice.firstSeen)}</p></div>
                <div className="col-span-2"><Label className="text-gray-600 text-sm">Última Vez Visto</Label><p className="font-medium mt-1">{formatDateTimeLong(selectedDevice.lastSeen)}</p></div>
              </div>
            </div>
          )}
          <DialogFooter><Button onClick={() => setViewDialogOpen(false)}>Cerrar</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
