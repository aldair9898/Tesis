/**
 * Panel de Control - Accesos
 * Dashboard con estadísticas y resumen del sistema IAM
 */

import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent,
  CardHeading,
  CardDescription,
} from '@/components/ui/card';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarTitle, ToolbarActions, ToolbarDescription } from '@/components/common/toolbar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { KeenIcon } from '@/components/keenicons';
import Link from 'next/link';
import { Metadata } from 'next';
import { getIAMStats, getRecentActivity } from '@/app/actions/access-control-actions';

export const metadata: Metadata = {
  title: 'Panel de Control - Accesos',
  description: 'Dashboard del sistema de gestión de accesos y permisos',
};

export default async function AccessDashboardPage() {
  // Obtener datos desde Firestore
  const [statsResult, activityResult] = await Promise.all([
    getIAMStats(),
    getRecentActivity(4),
  ]);

  const stats = statsResult.success && statsResult.data ? statsResult.data : {
    activeSystems: 0,
    totalPermissions: 0,
    totalProfiles: 0,
    usersWithAccess: 0,
  };

  const activities = activityResult.success && activityResult.data ? activityResult.data : [];

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Panel de Control</ToolbarTitle>
            <ToolbarDescription>
              Sistema de gestión de permisos y accesos
            </ToolbarDescription>
          </ToolbarHeading>
          <ToolbarActions>
            <Button variant="outline" size="sm">
              <KeenIcon icon="exit-down" className="text-base me-1.5" />
              Exportar
            </Button>
          </ToolbarActions>
        </Toolbar>
      </Container>

      <Container>
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-7.5">
          {/* Sistemas Activos Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/30 dark:to-indigo-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-blue-700 dark:text-blue-400 mb-2">
                    Sistemas Activos
                  </p>
                  <p className="text-3xl font-bold text-blue-900 dark:text-blue-100">
                    {stats.activeSystems}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-blue-500/10 dark:bg-blue-500/20">
                  <KeenIcon icon="shield" className="text-2xl text-blue-600 dark:text-blue-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Permisos Totales Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/30 dark:to-emerald-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700 dark:text-green-400 mb-2">
                    Permisos Totales
                  </p>
                  <p className="text-3xl font-bold text-green-900 dark:text-green-100">
                    {stats.totalPermissions}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-green-500/10 dark:bg-green-500/20">
                  <KeenIcon icon="lock-2" className="text-2xl text-green-600 dark:text-green-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Perfiles de Acceso Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/30 dark:to-pink-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-purple-700 dark:text-purple-400 mb-2">
                    Perfiles de Acceso
                  </p>
                  <p className="text-3xl font-bold text-purple-900 dark:text-purple-100">
                    {stats.totalProfiles}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-purple-500/10 dark:bg-purple-500/20">
                  <KeenIcon icon="profile-circle" className="text-2xl text-purple-600 dark:text-purple-400" />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Usuarios Activos Card */}
          <Card className="border-0 shadow-lg overflow-hidden bg-gradient-to-br from-amber-50 to-orange-50 dark:from-amber-950/30 dark:to-orange-950/30">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-amber-700 dark:text-amber-400 mb-2">
                    Usuarios Activos
                  </p>
                  <p className="text-3xl font-bold text-amber-900 dark:text-amber-100">
                    {stats.usersWithAccess}
                  </p>
                </div>
                <div className="flex items-center justify-center size-11 rounded-2xl bg-amber-500/10 dark:bg-amber-500/20">
                  <KeenIcon icon="people" className="text-2xl text-amber-600 dark:text-amber-400" />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </Container>

      <Container>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 lg:gap-7.5">
        {/* Acciones Rápidas */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeenIcon icon="rocket" className="text-xl text-primary" />
              Acciones Rápidas
            </CardTitle>
            <CardDescription>Acceso directo a funciones principales</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
              <Link
                href="/access/permissions/matrix"
                className="flex items-center justify-between p-4 rounded-xl border-2 border-blue-100 dark:border-blue-900/50 hover:border-blue-400 dark:hover:border-blue-600 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 dark:from-blue-950/20 dark:to-indigo-950/20 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex items-center justify-center size-11 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 group-hover:bg-blue-500 dark:group-hover:bg-blue-600 group-hover:scale-110 transition-all">
                    <KeenIcon icon="element-11" className="text-xl text-blue-600 dark:text-blue-400 group-hover:text-white transition-all" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">Matriz de Permisos</h3>
                    <p className="text-xs text-muted-foreground">
                      Gestionar permisos por recurso
                    </p>
                  </div>
                </div>
                <KeenIcon icon="right" className="text-lg text-muted-foreground group-hover:text-blue-500 group-hover:translate-x-1 transition-all" />
              </Link>

              <Link
                href="/access/profiles"
                className="flex items-center justify-between p-4 rounded-xl border-2 border-purple-100 dark:border-purple-900/50 hover:border-purple-400 dark:hover:border-purple-600 bg-gradient-to-r from-purple-50/50 to-pink-50/50 dark:from-purple-950/20 dark:to-pink-950/20 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex items-center justify-center size-11 rounded-xl bg-purple-500/10 dark:bg-purple-500/20 group-hover:bg-purple-500 dark:group-hover:bg-purple-600 group-hover:scale-110 transition-all">
                    <KeenIcon icon="profile-user" className="text-xl text-purple-600 dark:text-purple-400 group-hover:text-white transition-all" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-purple-600 dark:group-hover:text-purple-400 transition-colors">Perfiles de Acceso</h3>
                    <p className="text-xs text-muted-foreground">
                      Configurar grupos de permisos
                    </p>
                  </div>
                </div>
                <KeenIcon icon="right" className="text-lg text-muted-foreground group-hover:text-purple-500 group-hover:translate-x-1 transition-all" />
              </Link>

              <Link
                href="/access/users/assign"
                className="flex items-center justify-between p-4 rounded-xl border-2 border-green-100 dark:border-green-900/50 hover:border-green-400 dark:hover:border-green-600 bg-gradient-to-r from-green-50/50 to-emerald-50/50 dark:from-green-950/20 dark:to-emerald-950/20 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex items-center justify-center size-11 rounded-xl bg-green-500/10 dark:bg-green-500/20 group-hover:bg-green-500 dark:group-hover:bg-green-600 group-hover:scale-110 transition-all">
                    <KeenIcon icon="user-tick" className="text-xl text-green-600 dark:text-green-400 group-hover:text-white transition-all" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-green-600 dark:group-hover:text-green-400 transition-colors">Asignar Permisos</h3>
                    <p className="text-xs text-muted-foreground">
                      Otorgar permisos a usuarios
                    </p>
                  </div>
                </div>
                <KeenIcon icon="right" className="text-lg text-muted-foreground group-hover:text-green-500 group-hover:translate-x-1 transition-all" />
              </Link>

              <Link
                href="/access/temporary"
                className="flex items-center justify-between p-4 rounded-xl border-2 border-amber-100 dark:border-amber-900/50 hover:border-amber-400 dark:hover:border-amber-600 bg-gradient-to-r from-amber-50/50 to-orange-50/50 dark:from-amber-950/20 dark:to-orange-950/20 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex items-center justify-center size-11 rounded-xl bg-amber-500/10 dark:bg-amber-500/20 group-hover:bg-amber-500 dark:group-hover:bg-amber-600 group-hover:scale-110 transition-all">
                    <KeenIcon icon="timer" className="text-xl text-amber-600 dark:text-amber-400 group-hover:text-white transition-all" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-amber-600 dark:group-hover:text-amber-400 transition-colors">Accesos Temporales</h3>
                    <p className="text-xs text-muted-foreground">
                      Gestionar permisos con expiración
                    </p>
                  </div>
                </div>
                <KeenIcon icon="right" className="text-lg text-muted-foreground group-hover:text-amber-500 group-hover:translate-x-1 transition-all" />
              </Link>

              <Link
                href="/access/requests"
                className="flex items-center justify-between p-4 rounded-xl border-2 border-rose-100 dark:border-rose-900/50 hover:border-rose-400 dark:hover:border-rose-600 bg-gradient-to-r from-rose-50/50 to-pink-50/50 dark:from-rose-950/20 dark:to-pink-950/20 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3.5">
                  <div className="flex items-center justify-center size-11 rounded-xl bg-rose-500/10 dark:bg-rose-500/20 group-hover:bg-rose-500 dark:group-hover:bg-rose-600 group-hover:scale-110 transition-all">
                    <KeenIcon icon="message-text" className="text-xl text-rose-600 dark:text-rose-400 group-hover:text-white transition-all" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-foreground group-hover:text-rose-600 dark:group-hover:text-rose-400 transition-colors">Solicitudes de Acceso</h3>
                    <p className="text-xs text-muted-foreground">
                      Gestionar peticiones de permisos
                    </p>
                  </div>
                </div>
                <KeenIcon icon="right" className="text-lg text-muted-foreground group-hover:text-rose-500 group-hover:translate-x-1 transition-all" />
              </Link>
            </CardContent>
        </Card>

        {/* Actividad Reciente */}
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeenIcon icon="chart-line" className="text-xl text-primary" />
              Actividad Reciente
            </CardTitle>
            <CardDescription>Últimas acciones en el sistema</CardDescription>
          </CardHeader>
          <CardContent>
            {activities.length === 0 ? (
              <div className="text-center py-12">
                <div className="flex flex-col items-center gap-3">
                  <div className="flex items-center justify-center size-16 rounded-2xl bg-gray-100 dark:bg-gray-800">
                    <KeenIcon icon="information-5" className="text-3xl text-gray-400" />
                  </div>
                  <p className="text-sm text-muted-foreground">No hay actividad reciente</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {activities.map((activity: any, index: number) => {
                  const iconColorMap: Record<string, string> = {
                    success: 'bg-green-500/10 dark:bg-green-500/20',
                    info: 'bg-blue-500/10 dark:bg-blue-500/20',
                    warning: 'bg-amber-500/10 dark:bg-amber-500/20',
                    danger: 'bg-red-500/10 dark:bg-red-500/20',
                  };

                  const iconTextMap: Record<string, string> = {
                    success: 'text-green-600 dark:text-green-400',
                    info: 'text-blue-600 dark:text-blue-400',
                    warning: 'text-amber-600 dark:text-amber-400',
                    danger: 'text-red-600 dark:text-red-400',
                  };

                  const bgColor = iconColorMap[activity.iconColor] || 'bg-gray-100 dark:bg-gray-800';
                  const textColor = iconTextMap[activity.iconColor] || 'text-gray-600 dark:text-gray-400';

                  // Calcular tiempo relativo
                  const now = new Date();
                  const activityTime = new Date(activity.timestamp);
                  const diffMs = now.getTime() - activityTime.getTime();
                  const diffMins = Math.floor(diffMs / 60000);
                  const diffHours = Math.floor(diffMins / 60);
                  const diffDays = Math.floor(diffHours / 24);

                  let timeAgo = '';
                  if (diffDays > 0) timeAgo = `${diffDays}d`;
                  else if (diffHours > 0) timeAgo = `${diffHours}h`;
                  else if (diffMins > 0) timeAgo = `${diffMins}min`;
                  else timeAgo = 'Ahora';

                  return (
                    <div key={activity.id}>
                      {index > 0 && <div className="border-b border-gray-100 dark:border-gray-800 my-3.5"></div>}
                      <div className="flex items-start gap-3.5 group hover:bg-gray-50 dark:hover:bg-gray-900/50 p-2 rounded-lg transition-colors">
                        <div className={`flex items-center justify-center size-10 rounded-xl ${bgColor} flex-shrink-0`}>
                          <KeenIcon icon={activity.icon} className={`text-lg ${textColor}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2 mb-1">
                            <p className="text-sm font-medium text-foreground">{activity.title}</p>
                            <span className="text-xs text-muted-foreground whitespace-nowrap">{timeAgo}</span>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {activity.description}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
        </div>
      </Container>

      <Container>
        <Card className="border-0 shadow-lg">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <KeenIcon icon="information-5" className="text-xl text-primary" />
              Información del Sistema
            </CardTitle>
            <CardDescription>Conceptos clave del sistema de permisos</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5 lg:gap-7.5">
              <div className="flex gap-4 p-4 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border border-blue-100 dark:border-blue-900/50">
                <div className="flex items-center justify-center size-12 rounded-xl bg-blue-500/10 dark:bg-blue-500/20 flex-shrink-0">
                  <KeenIcon icon="code" className="text-xl text-blue-600 dark:text-blue-400" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h4 className="text-sm font-semibold text-foreground">Estructura de Permisos</h4>
                  <p className="text-xs text-muted-foreground">
                    Formato: <code className="bg-blue-100 dark:bg-blue-900/50 px-2 py-1 rounded text-xs font-mono text-blue-700 dark:text-blue-300">sistema.recurso.accion</code>
                  </p>
                </div>
              </div>

              <div className="flex gap-4 p-4 rounded-xl bg-gradient-to-br from-purple-50 to-pink-50 dark:from-purple-950/20 dark:to-pink-950/20 border border-purple-100 dark:border-purple-900/50">
                <div className="flex items-center justify-center size-12 rounded-xl bg-purple-500/10 dark:bg-purple-500/20 flex-shrink-0">
                  <KeenIcon icon="category" className="text-xl text-purple-600 dark:text-purple-400" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h4 className="text-sm font-semibold text-foreground">Categorías</h4>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="outline" size="sm" className="border-purple-300 dark:border-purple-700">Read</Badge>
                    <Badge variant="outline" size="sm" className="border-purple-300 dark:border-purple-700">Write</Badge>
                    <Badge variant="outline" size="sm" className="border-purple-300 dark:border-purple-700">Admin</Badge>
                  </div>
                </div>
              </div>

              <div className="flex gap-4 p-4 rounded-xl bg-gradient-to-br from-green-50 to-emerald-50 dark:from-green-950/20 dark:to-emerald-950/20 border border-green-100 dark:border-green-900/50">
                <div className="flex items-center justify-center size-12 rounded-xl bg-green-500/10 dark:bg-green-500/20 flex-shrink-0">
                  <KeenIcon icon="shield-tick" className="text-xl text-green-600 dark:text-green-400" />
                </div>
                <div className="flex flex-col gap-1.5">
                  <h4 className="text-sm font-semibold text-foreground">Overrides</h4>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="success" appearance="light" size="sm">GRANT</Badge>
                    <Badge variant="danger" appearance="light" size="sm">REVOKE</Badge>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </Container>
    </div>
  );
}
