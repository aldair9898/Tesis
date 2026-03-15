'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface TopUser {
  id: string;
  name: string;
  accessCount: number;
  role: string;
}

interface TopUsersProps {
  users?: TopUser[];
}

export function TopUsers({
  users = [
    { id: '1', name: 'Juan Pérez', accessCount: 45, role: 'Administrador' },
    { id: '2', name: 'María García', accessCount: 38, role: 'Analista' },
    { id: '3', name: 'Carlos López', accessCount: 32, role: 'Operador' },
    { id: '4', name: 'Ana Martínez', accessCount: 28, role: 'Supervisor' },
    { id: '5', name: 'Pedro Rodríguez', accessCount: 22, role: 'Usuario' },
  ],
}: TopUsersProps) {
  return (
    <Card className="border-0 shadow-sm">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg">Usuarios Principales</CardTitle>
        <p className="text-xs text-muted-foreground mt-1">Por cantidad de accesos</p>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {users.map((user, index) => (
            <div
              key={user.id}
              className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-200"
            >
              <div className="flex items-center gap-3 flex-1 min-w-0">
                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center text-white font-semibold text-sm">
                  {user.name.charAt(0)}
                </div>
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-gray-900 truncate">
                    {user.name}
                  </p>
                  <p className="text-xs text-muted-foreground">{user.role}</p>
                </div>
              </div>
              <div className="text-right flex-shrink-0 ml-2">
                <p className="font-bold text-base text-primary">
                  {user.accessCount}
                </p>
                <p className="text-xs text-muted-foreground">accesos</p>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
