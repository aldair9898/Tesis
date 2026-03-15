'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAuthContext } from '@/src/context/auth-context';
import { ScreenLoader } from '@/components/common/screen-loader';
import { Demo1Layout } from '../components/layouts/demo1/layout';

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, userProfile, isUserLoading, isProfileLoading } = useAuthContext();
  const router = useRouter();
  const pathname = usePathname();

  const isLoading = isUserLoading || isProfileLoading;

  useEffect(() => {
    if (isLoading) return;

    // Check if user is not logged in
    if (!user) {
      router.push('/signin');
      return;
    }

    // Check if user needs to change password
    if (userProfile?.requiresPasswordChange === true) {
      router.push('/change-password');
      return;
    }
  }, [isLoading, user, userProfile, router, pathname]);

  if (isLoading) {
    return <ScreenLoader />;
  }

  // Don't render protected content if user needs to change password
  if (!user || userProfile?.requiresPasswordChange === true) {
    return null;
  }

  return <Demo1Layout>{children}</Demo1Layout>;
}
