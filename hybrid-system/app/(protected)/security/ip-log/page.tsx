import { SecurityIPLogClient } from './security-ip-log-client';
import { getIPLogs } from '@/app/actions/security-actions';

export default async function SecurityIpLogPage() {
  const ipLogs = await getIPLogs(100);
  return <SecurityIPLogClient initialLogs={ipLogs} />;
}
