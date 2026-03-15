'use client';

import { useMemo, useRef, useState, useEffect } from 'react';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading } from '@/components/common/toolbar';
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  BreadcrumbPage,
} from '@/components/ui/breadcrumb';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { KeenIcon } from '@/components/keenicons';
import { ArrowUp, ArrowDown } from 'lucide-react';
import ApexChart from 'react-apexcharts';
import { ApexOptions } from 'apexcharts';
import { 
  BarChart, Bar, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Area, AreaChart
} from 'recharts';
import {
  type SecurityLogEntry,
  type LoginAttempt,
  type PasswordReset,
  type IntegrityCheck,
  type SecurityOverview,
} from '@/app/actions/security-actions';

interface DashboardClientProps {
  initialLogs: SecurityLogEntry[];
  initialLoginAttempts: LoginAttempt[];
  initialPasswordResets: PasswordReset[];
  initialIntegrityChecks: IntegrityCheck[];
  initialOverview: SecurityOverview;
}

// Severity Chart Component - Modern Card Style
function SeverityChart({ logs }: { logs: SecurityLogEntry[] }) {
  const severityData = useMemo(() => {
    return {
      critical: logs.filter((l) => l.level === 'critical').length || 0,
      error: logs.filter((l) => l.level === 'error').length || 0,
      warning: logs.filter((l) => l.level === 'warning').length || 0,
      info: logs.filter((l) => l.level === 'info').length || 0,
      debug: logs.filter((l) => l.level === 'debug').length || 0,
    };
  }, [logs]);

  const total = Object.values(severityData).reduce((a, b) => a + b, 0);

  const items = [
    { label: 'Critical', desc: 'Errores críticos', value: severityData.critical, color: 'bg-red-500', icon: '⚠️', text: 'text-red-700 dark:text-red-300' },
    { label: 'Error', desc: 'Errores del sistema', value: severityData.error, color: 'bg-orange-500', icon: '❌', text: 'text-orange-700 dark:text-orange-300' },
    { label: 'Warning', desc: 'Advertencias', value: severityData.warning, color: 'bg-yellow-500', icon: '⚡', text: 'text-yellow-700 dark:text-yellow-300' },
    { label: 'Info', desc: 'Información general', value: severityData.info, color: 'bg-blue-500', icon: 'ℹ️', text: 'text-blue-700 dark:text-blue-300' },
    { label: 'Debug', desc: 'Datos de depuración', value: severityData.debug, color: 'bg-gray-500', icon: '🔧', text: 'text-gray-700 dark:text-gray-300' },
  ];

  return (
    <div className="space-y-2.5">
      <p className="text-xs text-muted-foreground mb-2">Distribución de eventos por nivel de severidad</p>
      {items.map((item, idx) => (
        <div key={item.label} className="group animate-fade-in" style={{ animationDelay: `${idx * 50}ms` }}>
          <div className="flex items-start justify-between mb-1.5">
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="text-base">{item.icon}</span>
                <div>
                  <p className="text-xs font-semibold text-foreground">{item.label}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            </div>
            <div className="text-right flex-shrink-0">
              <span className={`text-sm font-black ${item.text}`}>{item.value}</span>
              <p className="text-xs text-muted-foreground">{total > 0 ? `${Math.round((item.value / total) * 100)}%` : '0%'}</p>
            </div>
          </div>
          <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
            <div
              className={`${item.color} h-2 rounded-full transition-all duration-500 group-hover:shadow-lg`}
              style={{ width: total > 0 ? `${(item.value / total) * 100}%` : '0%' }}
            />
          </div>
        </div>
      ))}
      <div className="mt-4 pt-3 border-t border-border/50 grid grid-cols-2 gap-2 text-xs">
        <div className="p-2 bg-slate-50/50 dark:bg-slate-900/20 rounded">
          <p className="text-muted-foreground">Total Eventos</p>
          <p className="text-lg font-black text-blue-600 dark:text-blue-400">{total}</p>
        </div>
        <div className="p-2 bg-slate-50/50 dark:bg-slate-900/20 rounded">
          <p className="text-muted-foreground">Alertas (Critical)</p>
          <p className="text-lg font-black text-red-600 dark:text-red-400">{severityData.critical}</p>
        </div>
      </div>
    </div>
  );
}

// Events Chart Component with Zoom
function EventsChart({ data }: { data: any[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [startIndex, setStartIndex] = useState(0);
  const [endIndex, setEndIndex] = useState(Math.min(6, data.length));

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const handleWheelEvent = (e: WheelEvent) => {
      e.preventDefault();
      e.stopPropagation();
      
      const dataLength = data.length;
      setStartIndex(prevStart => {
        setEndIndex(prevEnd => {
          const visibleCount = prevEnd - prevStart;
          
          if (e.deltaY < 0) {
            // Zoom in - mostrar menos datos (acercar)
            const newVisibleCount = Math.max(2, visibleCount - 1);
            const newStart = Math.max(0, prevStart + Math.floor((visibleCount - newVisibleCount) / 2));
            const newEnd = Math.min(dataLength, newStart + newVisibleCount);
            setStartIndex(newStart);
            return newEnd;
          } else {
            // Zoom out - mostrar más datos (alejar)
            const newVisibleCount = Math.min(dataLength, visibleCount + 1);
            const newStart = Math.max(0, prevStart - Math.floor((newVisibleCount - visibleCount) / 2));
            const newEnd = Math.min(dataLength, newStart + newVisibleCount);
            setStartIndex(newStart);
            return newEnd;
          }
        });
        return prevStart;
      });
    };

    container.addEventListener('wheel', handleWheelEvent, { passive: false });

    return () => {
      container.removeEventListener('wheel', handleWheelEvent);
    };
  }, [data.length]);

  const visibleData = data.slice(startIndex, endIndex);

  return (
    <div
      ref={containerRef}
      className="w-full cursor-grab active:cursor-grabbing"
    >
      <ResponsiveContainer width="100%" height={260}>
        <AreaChart data={visibleData} margin={{ top: 0, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="colorArea" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
          <XAxis 
            dataKey="name" 
            tick={{ fill: 'var(--color-muted-foreground)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis 
            tick={{ fill: 'var(--color-muted-foreground)', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={40}
          />
          <Tooltip 
            contentStyle={{ 
              backgroundColor: 'var(--color-card)',
              border: '1px solid var(--color-border)',
              borderRadius: '8px',
            }}
            formatter={(value) => [`${value} eventos`, 'Cantidad']}
          />
          <Area 
            type="monotone" 
            dataKey="value" 
            stroke="#3b82f6" 
            strokeWidth={2}
            fillOpacity={1} 
            fill="url(#colorArea)" 
            isAnimationActive={true}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DashboardClient({
  initialLogs,
  initialLoginAttempts,
  initialPasswordResets,
  initialIntegrityChecks,
  initialOverview,
}: DashboardClientProps) {
  const categoryData = useMemo(() => {
    const categories: Record<string, number> = {};
    initialLogs.forEach((log) => {
      categories[log.category || 'other'] = (categories[log.category || 'other'] || 0) + 1;
    });
    return Object.entries(categories)
      .map(([name, value]) => ({ name: name.charAt(0).toUpperCase() + name.slice(1), value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [initialLogs]);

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

  const failedAttempts = initialLoginAttempts.filter(a => a.status === 'failed').length;
  const successRate = initialLoginAttempts.length > 0 
    ? Math.round(((initialLoginAttempts.length - failedAttempts) / initialLoginAttempts.length) * 100)
    : 0;

  return (
    <div className="flex flex-col gap-3 lg:gap-4">
      {/* Toolbar */}
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <h1 className="text-2xl lg:text-2xl font-semibold text-slate-700 dark:text-slate-300">
              Dashboard de Seguridad
            </h1>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Dashboard</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      {/* Main Grid Layout */}
      <Container>
        <div className="grid gap-3 lg:gap-4">
          {/* Row 1: KPI Cards - Compact */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
            {/* KPI 1: Total Events */}
            <div className="group relative overflow-hidden rounded-lg border border-blue-200 dark:border-blue-800 bg-gradient-to-br from-blue-50/80 to-blue-100/80 dark:from-blue-950/40 dark:to-blue-900/40 p-4 shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5">
              <div className="absolute inset-0 bg-gradient-to-br from-blue-100/10 to-transparent opacity-0 group-hover:opacity-50 transition-opacity" />
              <div className="relative space-y-1">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-blue-700 dark:text-blue-300 uppercase tracking-widest">Total Eventos</p>
                    <p className="text-3xl font-black text-blue-900 dark:text-blue-100 mt-1 group-hover:scale-105 transition-transform duration-300">
                      {initialLogs.length}
                    </p>
                  </div>
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-blue-200 dark:bg-blue-800 shadow-md group-hover:shadow-lg group-hover:scale-105 transition-all duration-300">
                    <KeenIcon icon="chart" className="w-5 h-5 text-blue-700 dark:text-blue-200" />
                  </div>
                </div>
                <div className="text-xs text-blue-700/70 dark:text-blue-300/70">+12% esta semana</div>
              </div>
            </div>

            {/* KPI 2: Failed Attempts */}
            <div className="group relative overflow-hidden rounded-lg border border-red-200 dark:border-red-800 bg-gradient-to-br from-red-50/80 to-red-100/80 dark:from-red-950/40 dark:to-red-900/40 p-4 shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5">
              <div className="absolute inset-0 bg-gradient-to-br from-red-100/10 to-transparent opacity-0 group-hover:opacity-50 transition-opacity" />
              <div className="relative space-y-1">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-red-700 dark:text-red-300 uppercase tracking-widest">Intentos Fallidos</p>
                    <p className="text-3xl font-black text-red-900 dark:text-red-100 mt-1 group-hover:scale-105 transition-transform duration-300">
                      {failedAttempts}
                    </p>
                  </div>
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-red-200 dark:bg-red-800 shadow-md group-hover:shadow-lg group-hover:scale-105 transition-all duration-300">
                    <KeenIcon icon="shield-cross" className="w-5 h-5 text-red-700 dark:text-red-200" />
                  </div>
                </div>
                <div className="text-xs text-red-700/70 dark:text-red-300/70">de {initialLoginAttempts.length} intentos</div>
              </div>
            </div>

            {/* KPI 3: Success Rate */}
            <div className="group relative overflow-hidden rounded-lg border border-green-200 dark:border-green-800 bg-gradient-to-br from-green-50/80 to-green-100/80 dark:from-green-950/40 dark:to-green-900/40 p-4 shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5">
              <div className="absolute inset-0 bg-gradient-to-br from-green-100/10 to-transparent opacity-0 group-hover:opacity-50 transition-opacity" />
              <div className="relative space-y-1">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-green-700 dark:text-green-300 uppercase tracking-widest">Tasa Éxito</p>
                    <p className="text-3xl font-black text-green-900 dark:text-green-100 mt-1 group-hover:scale-105 transition-transform duration-300">
                      {successRate}%
                    </p>
                  </div>
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-green-200 dark:bg-green-800 shadow-md group-hover:shadow-lg group-hover:scale-105 transition-all duration-300">
                    <KeenIcon icon="check" className="w-5 h-5 text-green-700 dark:text-green-200" />
                  </div>
                </div>
                <div className="text-xs text-green-700/70 dark:text-green-300/70">{initialLoginAttempts.length - failedAttempts} exitosos</div>
              </div>
            </div>

            {/* KPI 4: Password Resets */}
            <div className="group relative overflow-hidden rounded-lg border border-amber-200 dark:border-amber-800 bg-gradient-to-br from-amber-50/80 to-amber-100/80 dark:from-amber-950/40 dark:to-amber-900/40 p-4 shadow-md hover:shadow-lg transition-all duration-300 hover:-translate-y-0.5">
              <div className="absolute inset-0 bg-gradient-to-br from-amber-100/10 to-transparent opacity-0 group-hover:opacity-50 transition-opacity" />
              <div className="relative space-y-1">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-amber-700 dark:text-amber-300 uppercase tracking-widest">Cambios Contraseña</p>
                    <p className="text-3xl font-black text-amber-900 dark:text-amber-100 mt-1 group-hover:scale-105 transition-transform duration-300">
                      {initialPasswordResets.length}
                    </p>
                  </div>
                  <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-amber-200 dark:bg-amber-800 shadow-md group-hover:shadow-lg group-hover:scale-105 transition-all duration-300">
                    <KeenIcon icon="lock" className="w-5 h-5 text-amber-700 dark:text-amber-200" />
                  </div>
                </div>
                <div className="text-xs text-amber-700/70 dark:text-amber-300/70">{initialPasswordResets.filter(r => r.status === 'completed').length} completados</div>
              </div>
            </div>
          </div>

          {/* Row 2: Severity + Integridad */}
          <div className="grid lg:grid-cols-2 gap-3 lg:gap-4 items-stretch">
            {/* Severity */}
            <Card className="border border-border/50 shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold">Eventos por Severidad</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="animate-fade-in">
                  <SeverityChart logs={initialLogs} />
                </div>
              </CardContent>
            </Card>

            {/* Integrity */}
            <Card className="border border-border/50 shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold">Verificaciones de Integridad</CardTitle>
              </CardHeader>
              <CardContent>
                {initialIntegrityChecks.length === 0 ? (
                  <div className="flex items-center justify-center p-6 text-center bg-slate-50/50 dark:bg-slate-900/30 rounded-lg border border-dashed border-border">
                    <p className="text-sm text-muted-foreground">Sin verificaciones disponibles</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div className="p-3 bg-green-50/50 dark:bg-green-950/20 rounded-lg border border-green-200/50 dark:border-green-800/50">
                        <p className="text-xs font-semibold text-green-900 dark:text-green-100">✓ Válidas</p>
                        <p className="text-2xl font-black text-green-600 dark:text-green-400 mt-1">
                          {initialIntegrityChecks.filter((c) => c.status === 'valid').length}
                        </p>
                      </div>
                      <div className="p-3 bg-red-50/50 dark:bg-red-950/20 rounded-lg border border-red-200/50 dark:border-red-800/50">
                        <p className="text-xs font-semibold text-red-900 dark:text-red-100">⚠️ Alertas</p>
                        <p className="text-2xl font-black text-red-600 dark:text-red-400 mt-1">
                          {initialIntegrityChecks.filter((c) => ['invalid', 'warning', 'error'].includes(c.status)).length}
                        </p>
                      </div>
                    </div>
                    <div className="max-h-64 overflow-y-auto space-y-1.5 text-xs">
                      {initialIntegrityChecks.slice(0, 10).map((check, idx) => (
                        <div key={check.id || idx} className="p-2.5 bg-slate-50/50 dark:bg-slate-900/30 rounded border border-border/50 hover:bg-slate-100/50 dark:hover:bg-slate-800/30 transition-all">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold truncate text-foreground">{check.targetName}</p>
                              <p className="text-muted-foreground text-xs">{check.checkType}</p>
                            </div>
                            <Badge variant={check.status === 'valid' ? 'outline' : 'destructive'} className="text-xs flex-shrink-0">
                              {check.status}
                            </Badge>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Row 3: Eventos por Categoría + Últimos Eventos */}
          <div className="grid lg:grid-cols-3 gap-3 lg:gap-4 items-stretch">
            {/* Area Chart */}
            <div className="lg:col-span-2">
              <Card className="border border-border/50 shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-base font-bold">Eventos por Categoría</CardTitle>
                </CardHeader>
                <CardContent>
                  <EventsChart data={categoryData} />
                </CardContent>
              </Card>
            </div>

            {/* Recent Events */}
            <Card className="border border-border/50 shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold">Últimos Eventos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {initialLogs.slice(0, 5).map((log, idx) => (
                    <div key={log.id || idx} className="flex gap-2 text-xs p-2 bg-slate-50/50 dark:bg-slate-900/30 rounded-lg border border-border/50 hover:bg-slate-100/50 dark:hover:bg-slate-800/30 transition-all">
                      <div className={`w-2 h-2 rounded-full flex-shrink-0 mt-1.5 ${
                        log.level === 'critical' ? 'bg-red-500' :
                        log.level === 'error' ? 'bg-orange-500' :
                        log.level === 'warning' ? 'bg-yellow-500' :
                        'bg-blue-500'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground line-clamp-1">{log.message}</p>
                        <p className="text-muted-foreground text-xs">{formatDateTime(log.timestamp)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Row 4: Intentos Acceso + Cambios Contraseña */}
          <div className="grid lg:grid-cols-2 gap-3 lg:gap-4 items-stretch">
            {/* Login Attempts */}
            <Card className="border border-border/50 shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle className="text-base font-bold">Intentos de Acceso</CardTitle>
                  <Badge className="bg-green-200/80 text-green-900 dark:bg-green-900/40 dark:text-green-200 text-xs">
                    {successRate}% ✓
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {initialLoginAttempts.slice(0, 6).map((attempt, idx) => (
                    <div 
                      key={attempt.id || idx} 
                      className="flex items-center justify-between p-2 bg-slate-50/50 dark:bg-slate-900/30 rounded-lg border border-border/50 text-xs hover:bg-blue-50/30 dark:hover:bg-blue-950/20 transition-all"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground truncate">{attempt.userId}</p>
                        <p className="text-muted-foreground font-mono text-xs">{attempt.ipAddress}</p>
                      </div>
                      <Badge
                        variant={attempt.status === 'success' ? 'outline' : 'destructive'}
                        className="flex-shrink-0 text-xs"
                      >
                        {attempt.status === 'success' ? '✓' : '✗'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Password Resets */}
            <Card className="border border-border/50 shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold">Cambios de Contraseña</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {initialPasswordResets.slice(0, 6).map((reset, idx) => (
                    <div 
                      key={reset.id || idx} 
                      className="flex items-center justify-between p-2 bg-slate-50/50 dark:bg-slate-900/30 rounded-lg border border-border/50 text-xs hover:bg-amber-50/30 dark:hover:bg-amber-950/20 transition-all"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground truncate">{reset.userName}</p>
                        <p className="text-muted-foreground text-xs">{formatDateTime(reset.timestamp)}</p>
                      </div>
                      <Badge 
                        variant={reset.status === 'completed' ? 'outline' : 'destructive'}
                        className="flex-shrink-0 text-xs"
                      >
                        {reset.status === 'completed' ? '✓' : '✗'}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Row 5: Usuarios Activos */}
          <div className="grid lg:grid-cols-1 gap-3 lg:gap-4">
            <Card className="border border-border/50 shadow-md hover:shadow-lg transition-all duration-300 overflow-hidden">
              <CardHeader className="pb-2">
                <CardTitle className="text-base font-bold">Usuarios Activos - Tasa de Éxito</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                  {Array.from(
                    initialLoginAttempts
                      .reduce((map, attempt) => {
                        const current = map.get(attempt.userId) || { userId: attempt.userId, count: 0, successes: 0 };
                        return map.set(attempt.userId, { 
                          ...current, 
                          count: current.count + 1,
                          successes: current.successes + (attempt.status === 'success' ? 1 : 0)
                        });
                      }, new Map())
                      .values()
                  )
                    .sort((a, b) => b.count - a.count)
                    .slice(0, 8)
                    .map((item) => {
                      const rate = Math.round((item.successes / item.count) * 100);
                      return (
                        <div key={item.userId} className="p-3 bg-slate-50/50 dark:bg-slate-900/30 rounded-lg border border-border/50 hover:shadow-md transition-all">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-xs font-semibold truncate text-foreground">{item.userId}</span>
                            <span className="text-sm font-bold text-blue-600 dark:text-blue-400">{rate}%</span>
                          </div>
                          <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2 overflow-hidden">
                            <div
                              className="h-2 rounded-full bg-gradient-to-r from-blue-400 to-blue-600 transition-all duration-500"
                              style={{ width: `${rate}%` }}
                            />
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">{item.count} intentos</p>
                        </div>
                      );
                    })}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Container>
    </div>
  );
}
