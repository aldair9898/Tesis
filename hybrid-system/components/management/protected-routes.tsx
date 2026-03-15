'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useUser } from '@/src/firebase';
import { AppSidebar } from './app-sidebar';
import { useAuthContext } from '@/src/context/auth-context';
import { Header } from './header';

const unprotectedRoutes = ['/login', '/change-password'];
const loginRoute = '/login';
const defaultRoute = '/';

function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen">
      <AppSidebar />
      <div className="flex-1 flex flex-col">
        <Header />
        <main className="p-4 sm:p-6 lg:p-8 flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}

export function ProtectedRoutes({ children }: { children: React.ReactNode }) {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const { userProfile, isProfileLoading } = useAuthContext();
  const router = useRouter();
  const pathname = usePathname();
  
  const isLoading = isAuthLoading || isProfileLoading;

  useEffect(() => {
    if (isLoading) {
      return;
    }

    const isProtectedRoute = !unprotectedRoutes.includes(pathname);

    if (!user) {
      if (isProtectedRoute) {
        router.push(loginRoute);
      }
      return;
    }
    
    const requiresPasswordChange = userProfile?.requiresPasswordChange === true;

    if (requiresPasswordChange) {
      if (pathname !== '/change-password') {
        router.push('/change-password');
      }
    } else {
      if (unprotectedRoutes.includes(pathname)) {
        router.push(defaultRoute);
      }
    }

  }, [user, userProfile, isLoading, pathname, router]);


  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <div className="h-16 w-16 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
      </div>
    );
  }
  
  if (user && !unprotectedRoutes.includes(pathname)) {
      if (pathname === '/change-password' && userProfile && !userProfile.requiresPasswordChange) {
         return (
             <div className="flex h-screen w-full items-center justify-center">
                <div className="h-16 w-16 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
            </div>
         )
      }
    return <AppLayout>{children}</AppLayout>;
  }

  if (unprotectedRoutes.includes(pathname)) {
      return <>{children}</>;
  }

  return (
    <div className="flex h-screen w-full items-center justify-center">
      <div className="h-16 w-16 animate-spin rounded-full border-4 border-solid border-primary border-t-transparent"></div>
    </div>
  );
}
