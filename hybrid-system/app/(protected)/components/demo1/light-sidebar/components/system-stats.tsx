'use client';

import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Users, Lock, Database, Key } from 'lucide-react';

interface SystemStatsProps {
  totalUsers?: number;
  totalSystems?: number;
  totalRoles?: number;
  totalAccesses?: number;
}

export function SystemStats({
  totalUsers = 0,
  totalSystems = 0,
  totalRoles = 0,
  totalAccesses = 0,
}: SystemStatsProps) {
  const stats = [
    {
      label: 'Usuarios',
      value: totalUsers,
      icon: Users,
      color: 'text-primary',
      bgColor: 'bg-primary/10',
    },
    {
      label: 'Sistemas',
      value: totalSystems,
      icon: Database,
      color: 'text-success',
      bgColor: 'bg-success/10',
    },
    {
      label: 'Roles IAM',
      value: totalRoles,
      icon: Lock,
      color: 'text-info',
      bgColor: 'bg-info/10',
    },
    {
      label: 'Accesos',
      value: totalAccesses,
      icon: Key,
      color: 'text-warning',
      bgColor: 'bg-warning/10',
    },
  ];

  return (
    <>
      {stats.map((stat, index) => {
        const Icon = stat.icon;
        return (
          <Card key={index} className="border-0 shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="p-4 pb-2">
              <div className={`inline-flex w-12 h-12 rounded-lg ${stat.bgColor} items-center justify-center`}>
                <Icon className={`w-6 h-6 ${stat.color}`} />
              </div>
            </CardHeader>
            <CardContent className="p-4">
              <div className="flex flex-col">
                <span className="text-2xl font-bold text-gray-900">{stat.value}</span>
                <span className="text-sm text-muted-foreground mt-1">{stat.label}</span>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </>
  );
}
