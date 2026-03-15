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
import { type LoginAttempt, getLoginAttempts } from '@/app/actions/security-actions';
import { Activity, Clock, TrendingUp, AlertCircle } from 'lucide-react';

interface SecurityLoginAttemptsClientProps {
  initialAttempts: LoginAttempt[];
}

export function SecurityLoginAttemptsClient({ initialAttempts }: SecurityLoginAttemptsClientProps) {
  const { toast } = useToast();
  const [attempts, setAttempts] = useState<LoginAttempt[]>(initialAttempts);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [viewDialogOpen, setViewDialogOpen] = useState(false);
  const [selectedAttempt, setSelectedAttempt] = useState<LoginAttempt | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [expandedAttemptId, setExpandedAttemptId] = useState<string | null>(null);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      // Pass skipCache: true to bypass the cache
      const newAttempts = await getLoginAttempts(100, true);
      setAttempts(newAttempts);
      toast({
        title: 'Actualizado',
        description: `Se cargaron ${newAttempts.length} intentos de inicio de sesión.`,
      });
    } catch (error) {
      console.error('Error al refrescar:', error);
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudieron cargar los intentos de inicio de sesión.',
      });
    } finally {
      setIsRefreshing(false);
    }
  };

  const filteredAttempts = attempts.filter(attempt => {
    const email = attempt.email || '';
    const ipAddress = attempt.ipAddress || '';
    const country = attempt.location?.country || '';
    
    const matchesSearch = email.toLowerCase().includes(searchTerm.toLowerCase()) || 
      ipAddress.includes(searchTerm) || 
      country.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || attempt.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  // Memoized statistics for filtered attempts
  const stats = useMemo(() => {
    const totalAttempts = filteredAttempts.length;
    const successCount = filteredAttempts.filter(a => a.status === 'success').length;
    const failedCount = filteredAttempts.filter(a => a.status === 'failed').length;
    const blockedCount = filteredAttempts.filter(a => a.status === 'blocked').length;
    const lastAttemptTime = filteredAttempts[0]?.timestamp ? new Date(filteredAttempts[0].timestamp) : null;
    
    return {
      totalAttempts,
      successCount,
      failedCount,
      blockedCount,
      lastAttemptTime
    };
  }, [filteredAttempts]);

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'destructive' | 'secondary' | 'success'> = { success: 'success', failed: 'destructive', blocked: 'destructive' };
    return variants[status] || 'outline';
  };

  const getStatusIcon = (status: string) => {
    switch(status) {
      case 'success': return 'check-circle';
      case 'failed': return 'cross-circle';
      case 'blocked': return 'shield-cross';
      default: return 'question-circle';
    }
  };

  const getStatusColor = (status: string) => {
    switch(status) {
      case 'success': return 'bg-success/10 text-success';
      case 'failed': return 'bg-danger/10 text-danger';
      case 'blocked': return 'bg-warning/10 text-warning';
      default: return 'bg-info/10 text-info';
    }
  };

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      {/* Statistics Cards */}
      <Container>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-7.5">
          {/* Total Attempts Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-primary">Total de Intentos</p>
                  <p className="text-2xl font-bold mt-2">{stats.totalAttempts}</p>
                  <p className="text-xs text-gray-500 mt-1">Registros completos</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10 text-primary">
                  <Activity className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Success Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-success">Exitosos</p>
                  <p className="text-2xl font-bold mt-2">{stats.successCount}</p>
                  <p className="text-xs text-gray-500 mt-1">Autenticaciones válidas</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-success/10 text-success">
                  <KeenIcon icon="check-circle" className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Failed Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-danger">Fallidos</p>
                  <p className="text-2xl font-bold mt-2">{stats.failedCount}</p>
                  <p className="text-xs text-gray-500 mt-1">Intentos rechazados</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-danger/10 text-danger">
                  <KeenIcon icon="cross-circle" className="w-5 h-5" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Blocked Card */}
          <Card className="shadow-sm border-0">
            <CardContent className="pt-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-warning">Bloqueados</p>
                  <p className="text-2xl font-bold mt-2">{stats.blockedCount}</p>
                  <p className="text-xs text-gray-500 mt-1">Acceso denegado</p>
                </div>
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-warning/10 text-warning">
                  <KeenIcon icon="shield-cross" className="w-5 h-5" />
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
                      placeholder="Buscar por email, IP o ubicación..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select value={filterStatus} onValueChange={setFilterStatus}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos</SelectItem>
                    <SelectItem value="success">Exitoso</SelectItem>
                    <SelectItem value="failed">Fallido</SelectItem>
                    <SelectItem value="blocked">Bloqueado</SelectItem>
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

            {/* Login Attempts Cards - Accordion Style */}
            <div className="space-y-2">
              {filteredAttempts.length > 0 ? (
                filteredAttempts.map((attempt) => {
                  const isExpanded = expandedAttemptId === attempt.id;
                  const formattedDate = new Date(attempt.timestamp).toLocaleString('es-ES', { 
                    year: 'numeric', 
                    month: '2-digit', 
                    day: '2-digit', 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  });
                  
                  return (
                    <div 
                      key={attempt.id}
                      className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden bg-white dark:bg-gray-900 transition-all"
                    >
                      {/* Collapsed Header - Always Visible */}
                      <div 
                        onClick={() => setExpandedAttemptId(isExpanded ? null : attempt.id)}
                        className="px-5 py-3 bg-gradient-to-r from-gray-50 to-gray-100 dark:from-gray-800 dark:to-gray-900 border-b border-gray-200 dark:border-gray-700 flex items-center justify-between cursor-pointer hover:from-gray-100 hover:to-gray-200 dark:hover:from-gray-700 dark:hover:to-gray-800 transition-colors"
                      >
                        <div className="flex items-center gap-3 flex-1">
                          <div className={`flex items-center justify-center w-8 h-8 rounded-lg ${getStatusColor(attempt.status)}`}>
                            <KeenIcon 
                              icon={getStatusIcon(attempt.status)} 
                              className="text-sm"
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-gray-900 dark:text-gray-100">
                              {attempt.email}
                            </p>
                            <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5">
                              {formattedDate}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge variant={getStatusBadge(attempt.status)} className="text-xs">
                            {attempt.status === 'success' ? 'Exitoso' : attempt.status === 'failed' ? 'Fallido' : 'Bloqueado'}
                          </Badge>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedAttempt(attempt);
                              setViewDialogOpen(true);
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
                          {/* Status Detail */}
                          <div className={`flex items-start gap-3 p-4 rounded-lg border ${
                            attempt.status === 'success' 
                              ? 'bg-success/10 border-success/30 dark:bg-success/10 dark:border-success/30' 
                              : attempt.status === 'failed'
                              ? 'bg-danger/10 border-danger/30 dark:bg-danger/10 dark:border-danger/30'
                              : 'bg-warning/10 border-warning/30 dark:bg-warning/10 dark:border-warning/30'
                          }`}>
                            <div className={`flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0 ${
                              attempt.status === 'success' 
                                ? 'bg-success/20 text-success' 
                                : attempt.status === 'failed'
                                ? 'bg-danger/20 text-danger'
                                : 'bg-warning/20 text-warning'
                            }`}>
                              <KeenIcon icon={getStatusIcon(attempt.status)} className="text-base" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`text-xs font-semibold uppercase tracking-wide ${
                                attempt.status === 'success' 
                                  ? 'text-success' 
                                  : attempt.status === 'failed'
                                  ? 'text-danger'
                                  : 'text-warning'
                              }`}>
                                {attempt.status === 'success' ? 'Autenticación Exitosa' : attempt.status === 'failed' ? 'Autenticación Fallida' : 'Intento Bloqueado'}
                              </p>
                              {attempt.reason && (
                                <p className="text-sm text-gray-700 dark:text-gray-300 mt-2">
                                  {attempt.reason}
                                </p>
                              )}
                            </div>
                          </div>

                          {/* Technical Info */}
                          <div className="flex items-start gap-3 bg-amber-50 dark:bg-amber-900/10 p-4 rounded-lg border border-amber-200/50 dark:border-amber-800/30">
                            <KeenIcon icon="globe" className="text-amber-600 dark:text-amber-400 text-base flex-shrink-0 mt-0.5" />
                            <div className="flex-1 min-w-0">
                              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wide">Detalles Técnicos</p>
                              <div className="mt-2 space-y-1">
                                <p className="text-sm text-gray-700 dark:text-gray-300">
                                  <span className="font-semibold">IP:</span> <code className="bg-white/50 dark:bg-gray-800/50 px-2 py-1 rounded font-mono text-xs">{attempt.ipAddress}</code>
                                </p>
                                {attempt.userAgent && (
                                  <p className="text-sm text-gray-700 dark:text-gray-300 truncate">
                                    <span className="font-semibold">Navegador:</span> {attempt.userAgent.substring(0, 50)}...
                                  </p>
                                )}
                              </div>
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
                    {attempts.length === 0 
                      ? 'No hay intentos de inicio de sesión registrados'
                      : 'No se encontraron registros que coincidan con los filtros'
                    }
                  </p>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between mt-6 pt-6 border-t">
              <div className="text-sm text-gray-600">
                Mostrando {filteredAttempts.length} de {attempts.length} registros
              </div>
            </div>
          </CardContent>
        </Card>
      </Container>

      <Dialog open={viewDialogOpen} onOpenChange={setViewDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-hidden flex flex-col p-0 gap-0">
          {/* Accessibility: Hidden DialogTitle for screen readers */}
          <DialogTitle className="sr-only">
            Detalles del Intento de Inicio de Sesión
          </DialogTitle>
          
          {/* Modern Header with Status Badge */}
          <div className="relative px-6 py-4 bg-gradient-to-r from-primary/5 to-primary/10 dark:from-primary/20 dark:to-primary/30 border-b border-gray-200 dark:border-gray-700">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase tracking-wide">Intento de Inicio de Sesión</p>
                <h2 className="text-lg font-bold text-gray-900 dark:text-gray-100 mt-0.5">
                  {selectedAttempt && selectedAttempt.email}
                </h2>
              </div>
              {selectedAttempt && (
                <div className={`flex items-center justify-center w-12 h-12 rounded-full ${getStatusColor(selectedAttempt.status)}`}>
                  <KeenIcon 
                    icon={getStatusIcon(selectedAttempt.status)} 
                    className="text-xl"
                  />
                </div>
              )}
            </div>
          </div>
          
          {selectedAttempt && (
            <div className="flex-1 overflow-y-auto">
              <div className="px-6 py-4 space-y-4">
                
                {/* Timeline Card */}
                <div className="relative">
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-primary via-primary to-transparent"></div>
                  <div className="pl-6 space-y-2">
                    <div className="flex items-start gap-3">
                      <div className="flex-shrink-0 mt-0.5">
                        <div className="flex items-center justify-center w-5 h-5 rounded-full bg-primary/20 border-2 border-primary">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary"></div>
                        </div>
                      </div>
                      <div className="flex-1">
                        <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-1">Cuándo</p>
                        <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">
                          {new Date(selectedAttempt.timestamp).toLocaleString('es-ES', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Status Card */}
                <div className={`bg-gradient-to-br rounded-lg border p-4 ${
                  selectedAttempt.status === 'success' 
                    ? 'from-success/20 to-success/10 border-success/30 dark:from-success/20 dark:to-success/10' 
                    : selectedAttempt.status === 'failed'
                    ? 'from-danger/20 to-danger/10 border-danger/30 dark:from-danger/20 dark:to-danger/10'
                    : 'from-warning/20 to-warning/10 border-warning/30 dark:from-warning/20 dark:to-warning/10'
                }`}>
                  <div className="flex items-start gap-3">
                    <div className={`flex items-center justify-center w-8 h-8 rounded-full flex-shrink-0 ${
                      selectedAttempt.status === 'success' 
                        ? 'bg-success/20 text-success' 
                        : selectedAttempt.status === 'failed'
                        ? 'bg-danger/20 text-danger'
                        : 'bg-warning/20 text-warning'
                    }`}>
                      <KeenIcon icon={getStatusIcon(selectedAttempt.status)} className="text-sm" />
                    </div>
                    <div className="flex-1">
                      <p className={`text-xs font-semibold uppercase tracking-wide ${
                        selectedAttempt.status === 'success' 
                          ? 'text-success' 
                          : selectedAttempt.status === 'failed'
                          ? 'text-danger'
                          : 'text-warning'
                      }`}>
                        {selectedAttempt.status === 'success' ? 'Autenticación Exitosa' : selectedAttempt.status === 'failed' ? 'Autenticación Fallida' : 'Intento Bloqueado'}
                      </p>
                      {selectedAttempt.reason && (
                        <p className="text-xs text-gray-900 dark:text-gray-100 mt-1.5">
                          {selectedAttempt.reason}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                {/* User & Location Card */}
                <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg border border-blue-200 dark:border-blue-700/50 p-4">
                  <div className="flex items-start gap-3 mb-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-blue-500/20 text-blue-600 dark:text-blue-400 flex-shrink-0">
                      <KeenIcon icon="user" className="text-sm" />
                    </div>
                    <div className="flex-1">
                      <p className="text-xs font-semibold text-blue-700 dark:text-blue-400 uppercase tracking-wide">Información del Intento</p>
                      <h3 className="text-base font-bold text-gray-900 dark:text-gray-100 mt-0.5">
                        {selectedAttempt.email}
                      </h3>
                    </div>
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-1.5">Ubicación</p>
                      <p className="text-xs font-medium text-gray-900 dark:text-gray-100">
                        {selectedAttempt.location?.city && selectedAttempt.location?.country 
                          ? `${selectedAttempt.location.city}, ${selectedAttempt.location.country}` 
                          : 'No disponible'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 uppercase mb-1.5">Dirección IP</p>
                      <code className="text-xs font-mono text-gray-700 dark:text-gray-300 bg-white/50 dark:bg-gray-800/30 px-2 py-1 rounded block truncate">
                        {selectedAttempt.ipAddress}
                      </code>
                    </div>
                  </div>
                </div>

                {/* Technical Details Card */}
                <div className="bg-gray-50 dark:bg-gray-800/50 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-full bg-purple-500/20 text-purple-600 dark:text-purple-400">
                      <KeenIcon icon="settings" className="text-sm" />
                    </div>
                    <h3 className="text-xs font-bold text-gray-900 dark:text-gray-100 uppercase">Detalles Técnicos</h3>
                  </div>
                  <div className="space-y-2">
                    {selectedAttempt.userAgent && (
                      <div className="bg-white dark:bg-gray-900 rounded-md border border-gray-200 dark:border-gray-700 p-2.5">
                        <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 uppercase mb-1">Navegador/Dispositivo</p>
                        <div className="text-xs text-gray-700 dark:text-gray-300 break-words bg-gray-50 dark:bg-gray-800/50 p-2 rounded border border-gray-200 dark:border-gray-700">
                          {selectedAttempt.userAgent}
                        </div>
                      </div>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      {/* MFA Status */}
                      <div className={`rounded-md border p-2.5 ${
                        selectedAttempt.mfaUsed 
                          ? 'bg-success/10 border-success/30 dark:bg-success/10 dark:border-success/30' 
                          : selectedAttempt.deviceTrusted
                          ? 'bg-blue-50/50 border-blue-200/50 dark:bg-blue-900/10 dark:border-blue-800/30'
                          : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700'
                      }`}>
                        <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 uppercase mb-1">MFA</p>
                        {selectedAttempt.mfaUsed ? (
                          <div className="flex items-center gap-1">
                            <Badge variant="success" className="text-xs">Permitido</Badge>
                            <span className="text-xs font-medium text-success">30 días</span>
                          </div>
                        ) : selectedAttempt.deviceTrusted ? (
                          <div className="flex items-center gap-1">
                            <Badge variant="secondary" className="text-xs bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400">Omitido</Badge>
                            <span className="text-xs font-medium text-blue-600 dark:text-blue-400">Dispositivo confiable</span>
                          </div>
                        ) : (
                          <Badge variant="secondary" className="text-xs">No usado</Badge>
                        )}
                      </div>
                      {/* Device Status */}
                      <div className={`rounded-md border p-2.5 ${
                        selectedAttempt.deviceTrusted 
                          ? 'bg-success/10 border-success/30 dark:bg-success/10 dark:border-success/30' 
                          : 'bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700'
                      }`}>
                        <p className="text-xs font-semibold text-gray-900 dark:text-gray-100 uppercase mb-1">Dispositivo</p>
                        {selectedAttempt.deviceTrusted ? (
                          <Badge variant="success" className="text-xs">Confiable</Badge>
                        ) : (
                          <Badge variant="secondary" className="text-xs">No confiable</Badge>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Audit Info Footer */}
                <div className="bg-gray-100 dark:bg-gray-800/30 rounded-lg p-3 border border-gray-200 dark:border-gray-700">
                  <p className="text-xs text-gray-600 dark:text-gray-400">
                    <span className="font-semibold">ID:</span> <code className="font-mono text-xs">{selectedAttempt.id}</code>
                  </p>
                  <p className="text-xs text-gray-600 dark:text-gray-400 mt-1">
                    <span className="font-semibold">Registrado:</span> {new Date(selectedAttempt.timestamp).toISOString()}
                  </p>
                </div>

              </div>
            </div>
          )}
          
          <DialogFooter className="px-6 py-3 border-t border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50">
            <Button variant="outline" onClick={() => setViewDialogOpen(false)} size="sm">
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
