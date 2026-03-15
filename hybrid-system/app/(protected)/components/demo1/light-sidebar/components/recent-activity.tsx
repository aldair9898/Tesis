'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AlertCircle, CheckCircle, User, Activity } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

interface RecentActivity {
  id: string;
  user: string;
  action: string;
  timestamp: string;
  status: 'success' | 'warning' | 'error';
}

interface RecentActivityProps {
  activities?: RecentActivity[];
}

export function RecentActivity({ activities = [] }: RecentActivityProps) {
  const defaultActivities: RecentActivity[] = [
    {
      id: '1',
      user: 'Juan Pérez',
      action: 'Creó usuario nuevo',
      timestamp: 'Hace 2 horas',
      status: 'success',
    },
    {
      id: '2',
      user: 'María García',
      action: 'Modificó rol de acceso',
      timestamp: 'Hace 4 horas',
      status: 'success',
    },
    {
      id: '3',
      user: 'Carlos López',
      action: 'Acceso bloqueado - Múltiples intentos',
      timestamp: 'Hace 6 horas',
      status: 'warning',
    },
    {
      id: '4',
      user: 'Ana Martínez',
      action: 'Asignó nuevo sistema',
      timestamp: 'Hace 8 horas',
      status: 'success',
    },
  ];

  const displayActivities = activities.length > 0 ? activities : defaultActivities;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'success':
        return 'bg-success/5 border-success/20';
      case 'warning':
        return 'bg-warning/5 border-warning/20';
      case 'error':
        return 'bg-danger/5 border-danger/20';
      default:
        return 'bg-gray-50';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-success flex-shrink-0" />;
      case 'warning':
        return <AlertCircle className="w-4 h-4 text-warning flex-shrink-0" />;
      case 'error':
        return <AlertCircle className="w-4 h-4 text-danger flex-shrink-0" />;
      default:
        return null;
    }
  };

  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg">Actividad Reciente</CardTitle>
          <Badge variant="outline" className="text-xs">Últimas 24h</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {displayActivities.map((activity) => (
            <div
              key={activity.id}
              className={`p-3 rounded-lg border flex items-start gap-3 hover:bg-gray-50/50 transition-colors ${getStatusColor(activity.status)}`}
            >
              <div className="mt-0.5">{getStatusIcon(activity.status)}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <User className="w-3.5 h-3.5 text-muted-foreground flex-shrink-0" />
                  <p className="font-semibold text-sm text-gray-900 truncate">
                    {activity.user}
                  </p>
                </div>
                <p className="text-sm text-gray-700 mt-1">{activity.action}</p>
                <p className="text-xs text-muted-foreground mt-1">{activity.timestamp}</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
