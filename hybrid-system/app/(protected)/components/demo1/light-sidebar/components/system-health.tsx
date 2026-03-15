'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CheckCircle, AlertCircle, Lock, TrendingUp } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface SystemHealthProps {
  activeUsers?: number;
  lockedAccounts?: number;
  systemsOperational?: number;
  totalSystems?: number;
}

export function SystemHealth({
  activeUsers = 0,
  lockedAccounts = 0,
  systemsOperational = 0,
  totalSystems = 0,
}: SystemHealthProps) {
  const operationalPercentage = totalSystems > 0 
    ? Math.round((systemsOperational / totalSystems) * 100)
    : 0;

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Estado del Sistema</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {/* Active Users */}
          <div className="flex items-center gap-4 p-3 rounded-lg bg-success/5 border border-success/20">
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-success/10 flex items-center justify-center">
              <CheckCircle className="w-6 h-6 text-success" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900">Usuarios Activos</p>
              <p className="text-xs text-muted-foreground">Últimas 24 horas</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-lg font-bold text-success">{activeUsers}</p>
            </div>
          </div>

          {/* Locked Accounts */}
          <div className="flex items-center gap-4 p-3 rounded-lg bg-warning/5 border border-warning/20">
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-warning/10 flex items-center justify-center">
              <AlertCircle className="w-6 h-6 text-warning" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900">Cuentas Bloqueadas</p>
              <p className="text-xs text-muted-foreground">Requieren atención</p>
            </div>
            <div className="text-right flex-shrink-0">
              <p className="text-lg font-bold text-warning">{lockedAccounts}</p>
            </div>
          </div>

          {/* Operational Systems */}
          <div className="flex items-center gap-4 p-3 rounded-lg bg-primary/5 border border-primary/20">
            <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center">
              <Lock className="w-6 h-6 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-gray-900">Sistemas Operativos</p>
              <p className="text-xs text-muted-foreground">
                {totalSystems > 0 ? `${systemsOperational}/${totalSystems} sistemas` : 'N/A'}
              </p>
            </div>
            <div className="text-right flex-shrink-0">
              <Badge 
                variant="outline" 
                className="bg-primary/10 text-primary border-primary/20 font-semibold"
              >
                {operationalPercentage}%
              </Badge>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
