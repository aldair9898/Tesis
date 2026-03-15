import { SecurityIntegrityClient } from './security-integrity-client';
import { getIntegrityChecks } from '@/app/actions/security-actions';

export default async function SecurityIntegrityPage() {
  const checks = await getIntegrityChecks(100);
  return <SecurityIntegrityClient initialChecks={checks} />;
}
