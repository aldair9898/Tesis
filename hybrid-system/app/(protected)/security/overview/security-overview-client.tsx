'use client';
import { Container } from '@/components/common/container';
import { Toolbar, ToolbarHeading, ToolbarTitle } from '@/components/common/toolbar';
import { Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbSeparator, BreadcrumbPage } from '@/components/ui/breadcrumb';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { KeenIcon } from '@/components/keenicons';
import { type SecurityOverview } from '@/app/actions/security-actions';

interface SecurityOverviewClientProps { initialData: SecurityOverview; }

export function SecurityOverviewClient({ initialData }: SecurityOverviewClientProps) {
  const stats = [
    { title: 'Usuarios Totales', value: initialData.totalUsers, icon: 'people', color: 'text-blue-600', bg: 'bg-blue-100' },
    { title: 'Actividad (24h)', value: initialData.recentActivity.length, icon: 'chart-line-up-2', color: 'text-green-600', bg: 'bg-green-100' },
    { title: 'Intentos Login (24h)', value: initialData.totalLoginAttempts24h, icon: 'entrance-left', color: 'text-purple-600', bg: 'bg-purple-100' },
    { title: 'Logins Fallidos (24h)', value: initialData.failedLoginAttempts24h, icon: 'cross-circle', color: 'text-red-600', bg: 'bg-red-100' },
    { title: 'Logins Bloqueados (24h)', value: initialData.blockedAttempts24h, icon: 'shield-cross', color: 'text-orange-600', bg: 'bg-orange-100' },
    { title: 'Anomalías Abiertas', value: initialData.openAnomalies, icon: 'information-5', color: 'text-yellow-600', bg: 'bg-yellow-100' },
    { title: 'Anomalías Críticas', value: initialData.criticalAnomalies, icon: 'shield', color: 'text-red-600', bg: 'bg-red-100' },
    { title: 'Alertas Activas', value: initialData.activeAlerts, icon: 'notification-status', color: 'text-pink-600', bg: 'bg-pink-100' },
    { title: 'Alertas Críticas', value: initialData.criticalAlerts, icon: 'danger', color: 'text-red-600', bg: 'bg-red-100' },
    { title: 'IPs Sospechosas', value: initialData.suspiciousIPs, icon: 'shield-search', color: 'text-orange-600', bg: 'bg-orange-100' },
    { title: 'Verificaciones Fallidas', value: initialData.integrityIssues, icon: 'shield-cross', color: 'text-red-600', bg: 'bg-red-100' },
  ];

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Vista General de Seguridad</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="/security/overview">Seguridad</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Vista General</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
        </Toolbar>
      </Container>

      <Container>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 lg:gap-7.5">
          {stats.map((stat) => (
            <Card key={stat.title} className="border-0 shadow-lg">
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-gray-600">
                  {stat.title}
                </CardTitle>
                <div className={`flex items-center justify-center size-10 rounded-lg ${stat.bg}`}>
                  <KeenIcon icon={stat.icon} className={`text-xl ${stat.color}`} />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{stat.value.toLocaleString()}</div>
              </CardContent>
            </Card>
          ))}
        </div>
      </Container>
    </div>
  );
}
