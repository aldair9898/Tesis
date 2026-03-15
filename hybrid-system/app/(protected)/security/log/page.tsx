import { SecurityLogClient } from './security-log-client';
import { getSecurityLogs } from '@/app/actions/security-actions';

export default async function SecurityLogPage() {
  const logs = await getSecurityLogs(100);
  return <SecurityLogClient initialLogs={logs} />;
}
