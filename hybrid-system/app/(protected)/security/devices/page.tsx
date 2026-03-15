import { SecurityDevicesClient } from './security-devices-client';
import { getUserDevices } from '@/app/actions/security-actions';

export default async function SecurityDevicesPage() {
  const devices = await getUserDevices(100);
  return <SecurityDevicesClient initialDevices={devices} />;
}
