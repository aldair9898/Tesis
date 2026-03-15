'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Database } from 'lucide-react';

interface TopSystem {
  id: string;
  name: string;
  userCount: number;
  status: 'operational' | 'warning' | 'down';
}

interface TopSystemsProps {
  systems?: TopSystem[];
}

const statusConfig = {
  operational: {
    badge: 'bg-success/10 text-success border-success/20',
    indicator: 'bg-success',
    label: 'Operativo',
  },
  warning: {
    badge: 'bg-warning/10 text-warning border-warning/20',
    indicator: 'bg-warning',
    label: 'Atención',
  },
  down: {
    badge: 'bg-danger/10 text-danger border-danger/20',
    indicator: 'bg-danger',
    label: 'Inactivo',
  },
};

export function TopSystems({
  systems = [
    { id: '1', name: 'Salesforce', userCount: 156, status: 'operational' as const },
    { id: '2', name: 'SAP', userCount: 142, status: 'operational' as const },
    { id: '3', name: 'Jira', userCount: 128, status: 'operational' as const },
    { id: '4', name: 'Azure AD', userCount: 115, status: 'operational' as const },
    { id: '5', name: 'Confluence', userCount: 98, status: 'warning' as const },
  ],
}: TopSystemsProps) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Sistemas Principales</CardTitle>
        <p className="text-xs text-muted-foreground mt-1">Por cantidad de usuarios</p>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {systems.map((system) => {
            const statusInfo = statusConfig[system.status];
            return (
              <div
                key={system.id}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-200"
              >
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Database className="w-5 h-5 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-gray-900 truncate">
                      {system.name}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <div className={`w-2 h-2 rounded-full ${statusInfo.indicator}`} />
                      <span className="text-xs text-muted-foreground">
                        {statusInfo.label}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="text-right flex-shrink-0 ml-2">
                  <p className="font-bold text-base text-primary">
                    {system.userCount}
                  </p>
                  <p className="text-xs text-muted-foreground">usuarios</p>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
