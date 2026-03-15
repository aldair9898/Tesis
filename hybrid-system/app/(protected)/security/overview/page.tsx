import { SecurityOverviewClient } from './security-overview-client';
import { getSecurityOverview } from '@/app/actions/security-actions';

export default async function SecurityOverviewPage() {
  const overview = await getSecurityOverview();
  return <SecurityOverviewClient initialData={overview} />;
}
