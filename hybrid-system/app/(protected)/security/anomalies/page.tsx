import { SecurityAnomaliesClient } from './security-anomalies-client';
import { getSecurityAnomalies } from '@/app/actions/security-actions';

export default async function SecurityAnomaliesPage() {
  const anomalies = await getSecurityAnomalies(100);
  return <SecurityAnomaliesClient initialAnomalies={anomalies} />;
}
