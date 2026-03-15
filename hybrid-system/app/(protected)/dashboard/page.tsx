import { DashboardClient } from './dashboard-client';
import { 
  getSecurityLogs,
  getLoginAttempts,
  getPasswordResets,
  getIntegrityChecks,
  getSecurityOverview
} from '@/app/actions/security-actions';

export default async function DashboardPage() {
  // Obtener datos en paralelo
  const [logs, loginAttempts, passwordResets, integrityChecks, overview] = await Promise.all([
    getSecurityLogs(100),
    getLoginAttempts(50),
    getPasswordResets(50),
    getIntegrityChecks(50),
    getSecurityOverview()
  ]);

  return (
    <DashboardClient 
      initialLogs={logs}
      initialLoginAttempts={loginAttempts}
      initialPasswordResets={passwordResets}
      initialIntegrityChecks={integrityChecks}
      initialOverview={overview}
    />
  );
}
