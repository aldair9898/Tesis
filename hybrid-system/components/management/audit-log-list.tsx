'use client';

import { useState, useMemo } from 'react';
import type { AuditLog } from '@/app/lib/definitions';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardFooter, CardTable } from '@/components/ui/card';
import { Search, CalendarIcon } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { format, isWithinInterval } from 'date-fns';
import { es } from 'date-fns/locale';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DateRange } from 'react-day-picker';
import { PaginationControls } from './pagination-controls';
import { Button } from '@/components/ui/button';

type AuditLogListProps = {
  auditLogs: AuditLog[];
  isLoading: boolean;
};

const actionColors: Record<AuditLog['action'], string> = {
    CREATE: 'bg-green-100 text-green-800 border-green-200',
    UPDATE: 'bg-blue-100 text-blue-800 border-blue-200',
    DELETE: 'bg-red-100 text-red-800 border-red-200',
    LOGIN: 'bg-gray-100 text-gray-800 border-gray-200',
    LOGOUT: 'bg-gray-100 text-gray-800 border-gray-200',
    DEACTIVATE: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    REACTIVATE: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    PASSWORD_RESET: 'bg-purple-100 text-purple-800 border-purple-200',
    ACCOUNT_LOCKED: 'bg-orange-100 text-orange-800 border-orange-200',
    UNLOCK: 'bg-cyan-100 text-cyan-800 border-cyan-200',
};

function AuditLogDetailDialog({ log, isOpen, onOpenChange }: { log: AuditLog | null, isOpen: boolean, onOpenChange: (open: boolean) => void }) {
    if (!log) return null;
    
    const formatDate = (dateString: string) => {
        try {
        return format(new Date(dateString), "dd MMMM yyyy, HH:mm:ss", { locale: es });
        } catch {
        return 'Fecha inválida';
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-2xl">
                <DialogHeader>
                    <DialogTitle>Detalle del Registro de Auditoría</DialogTitle>
                    <DialogDescription>
                        Evento ocurrido el {formatDate(log.timestamp)}.
                    </DialogDescription>
                </DialogHeader>
                <ScrollArea className="max-h-[60vh] p-4">
                    <div className="space-y-4">
                        <div className="grid grid-cols-3 gap-2 text-sm">
                            <span className="font-semibold text-muted-foreground">Actor:</span>
                            <span className="col-span-2">{log.actorEmail}</span>

                            <span className="font-semibold text-muted-foreground">ID de Actor:</span>
                            <span className="col-span-2 font-mono text-xs">{log.actorId}</span>

                            <span className="font-semibold text-muted-foreground">Acción:</span>
                            <span className="col-span-2"><Badge className={actionColors[log.action]}>{log.action}</Badge></span>

                            <span className="font-semibold text-muted-foreground">Entidad:</span>
                            <span className="col-span-2">{log.targetType}</span>

                            <span className="font-semibold text-muted-foreground">ID de Entidad:</span>
                            <span className="col-span-2 font-mono text-xs">{log.targetId}</span>
                        </div>
                        <div>
                            <h4 className="font-semibold text-muted-foreground mb-2 text-sm">Detalles del Evento</h4>
                            <pre className="bg-muted p-3 rounded-md text-xs whitespace-pre-wrap">
                                {JSON.stringify(log.details, null, 2)}
                            </pre>
                        </div>
                    </div>
                </ScrollArea>
            </DialogContent>
        </Dialog>
    )
}


export function AuditLogList({ auditLogs, isLoading }: AuditLogListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [dateRange, setDateRange] = useState<DateRange | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);

  const filteredLogs = useMemo(() => {
    return auditLogs.filter(log => {
      const matchesSearch = searchTerm === '' ||
        log.actorEmail.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.targetId.toLowerCase().includes(searchTerm.toLowerCase());

      const matchesAction = actionFilter === 'all' || log.action === actionFilter;

      const logDate = new Date(log.timestamp);
      const matchesDate = !dateRange?.from || (dateRange.from && isWithinInterval(logDate, {
        start: dateRange.from,
        end: dateRange.to || new Date(),
      }));

      return matchesSearch && matchesAction && matchesDate;
    });
  }, [auditLogs, searchTerm, actionFilter, dateRange]);

  const formatDate = (dateString: string) => {
    try {
      return format(new Date(dateString), "dd/MM/yyyy HH:mm:ss", { locale: es });
    } catch {
      return 'Fecha inválida';
    }
  };

  const handleRowClick = (log: AuditLog) => {
      setSelectedLog(log);
  }

  if (isLoading) {
    return (
      <Card className="mx-4 lg:mx-6">
        <CardHeader className="flex-col flex-wrap sm:flex-row items-stretch sm:items-center py-5">
          <div className="flex gap-2">
            <Skeleton className="h-10 w-64" />
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-32" />
            <Skeleton className="h-10 w-32" />
          </div>
        </CardHeader>
        <CardTable>
          <div className="space-y-2">
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
            <Skeleton className="h-10 w-full" />
          </div>
        </CardTable>
      </Card>
    );
  }

  return (
    <>
      <Card className="mx-4 lg:mx-6">
        {/* Card Header with Search and Filters */}
        <CardHeader className="flex-col flex-wrap sm:flex-row items-stretch sm:items-center py-5">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 w-full">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Search Input */}
              <div className="relative">
                <Search className="size-4 text-muted-foreground absolute start-3 top-1/2 -translate-y-1/2" />
                <Input 
                  placeholder="Buscar en registros"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="ps-9 w-full sm:w-40 md:w-64"
                />
              </div>
              
              {/* Action Filter */}
              <Select value={actionFilter} onValueChange={setActionFilter}>
                <SelectTrigger className="w-full sm:w-48">
                  <SelectValue placeholder="Todas las Acciones" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las Acciones</SelectItem>
                  <SelectItem value="CREATE">Crear</SelectItem>
                  <SelectItem value="UPDATE">Actualizar</SelectItem>
                  <SelectItem value="DELETE">Eliminar</SelectItem>
                  <SelectItem value="PASSWORD_RESET">Resetear Contraseña</SelectItem>
                  <SelectItem value="ACCOUNT_LOCKED">Bloqueo de Cuenta</SelectItem>
                  <SelectItem value="UNLOCK">Desbloquear Cuenta</SelectItem>
                  <SelectItem value="LOGIN">Login</SelectItem>
                  <SelectItem value="LOGOUT">Logout</SelectItem>
                  <SelectItem value="DEACTIVATE">Desactivar</SelectItem>
                  <SelectItem value="REACTIVATE">Reactivar</SelectItem>
                </SelectContent>
              </Select>
              
              {/* Date Range Filters */}
              <div className="flex gap-2.5">
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="justify-start text-left font-normal">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateRange?.from ? format(dateRange.from, 'dd/MM/yyyy') : 'Fecha inicio'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={dateRange?.from}
                      onSelect={(day) => setDateRange({ from: day, to: dateRange?.to })}
                      locale={es}
                      disabled={(date) => dateRange?.to ? date > dateRange.to : false}
                    />
                  </PopoverContent>
                </Popover>

                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="justify-start text-left font-normal">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {dateRange?.to ? format(dateRange.to, 'dd/MM/yyyy') : 'Fecha fin'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="single"
                      selected={dateRange?.to}
                      onSelect={(day) => setDateRange({ from: dateRange?.from, to: day })}
                      locale={es}
                      disabled={(date) => dateRange?.from ? date < dateRange.from : false}
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>
          </div>
        </CardHeader>

        {/* Card Table */}
        <CardTable>
          <Table>
            <TableHeader>
              <TableRow className="border-b border-gray-200">
                <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Fecha</TableHead>
                <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Actor</TableHead>
                <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Acción</TableHead>
                <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">Entidad</TableHead>
                <TableHead className="py-4 text-xs font-semibold text-muted-foreground uppercase">ID de Entidad</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                    No se encontraron registros de auditoría que coincidan con los filtros.
                  </TableCell>
                </TableRow>
              ) : (
                filteredLogs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage).map(log => (
                  <TableRow key={log.id} onClick={() => handleRowClick(log)} className="border-b border-gray-100 cursor-pointer hover:bg-muted/20 transition-colors">
                    <TableCell className="py-4 text-xs">{formatDate(log.timestamp)}</TableCell>
                    <TableCell className="py-4 text-sm">{log.actorEmail}</TableCell>
                    <TableCell className="py-4 text-sm">
                      <Badge className={actionColors[log.action]}>{log.action}</Badge>
                    </TableCell>
                    <TableCell className="py-4 text-sm">{log.targetType}</TableCell>
                    <TableCell className="py-4 text-xs font-mono">{log.targetId}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardTable>

        {/* Card Footer with Pagination */}
        <CardFooter className="border-t py-3">
          <PaginationControls
            currentPage={currentPage}
            totalPages={Math.ceil(filteredLogs.length / itemsPerPage)}
            itemsPerPage={itemsPerPage}
            totalItems={filteredLogs.length}
            onPageChange={setCurrentPage}
            onItemsPerPageChange={(newItemsPerPage) => {
              setItemsPerPage(newItemsPerPage);
              setCurrentPage(1);
            }}
          />
        </CardFooter>
      </Card>

      <AuditLogDetailDialog log={selectedLog} isOpen={!!selectedLog} onOpenChange={(open) => !open && setSelectedLog(null)} />
    </>
  );
}
