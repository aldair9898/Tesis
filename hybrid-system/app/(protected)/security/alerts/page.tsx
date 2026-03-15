import { SecurityAlertsClient } from './security-alerts-client';
import { getSecurityAlerts } from '@/app/actions/security-actions';

export default async function SecurityAlertsPage() {
  const alerts = await getSecurityAlerts(100);
  return <SecurityAlertsClient initialAlerts={alerts} />;
}
