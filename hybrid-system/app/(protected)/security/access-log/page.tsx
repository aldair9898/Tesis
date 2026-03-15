import { SecurityAccessLogClient } from './security-access-log-client';
import { getAccessLogs } from '@/app/actions/security-actions';

export default async function SecurityAccessLogPage() {
  const logs = await getAccessLogs(50);
  return <SecurityAccessLogClient initialLogs={logs} />;
}
