'use client';

import React, { createContext, useContext, useEffect, useMemo } from 'react';
import type { User as AuthUser, Auth } from 'firebase/auth';
import { doc } from 'firebase/firestore';
import { useDoc, useFirestore, useUser } from '@/src/firebase';
import { updateDocumentNonBlocking } from '@/src/firebase/non-blocking-updates';
import type { User as UserProfile } from '@/app/lib/definitions';
import { createLoginEvent } from '@/app/actions/audit-actions';

type Module = 'users' | 'inventory' | 'roles' | 'systems' | 'settings' | 'audit';

interface AuthContextType {
  user: AuthUser | null;
  auth: Auth | null;
  db: any;
  userProfile: UserProfile | null;
  isUserLoading: boolean;
  isProfileLoading: boolean;
  handleSignOut: () => void;
  canSeeModule: (module: Module) => boolean;
  canWrite: () => boolean;
  canManageUsers: () => boolean;
  canManageRoles: () => boolean;
  canManageSettings: () => boolean;
  canManageAudit: () => boolean;
  isSuperAdmin: () => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { user, auth, isUserLoading: isAuthLoading } = useUser();
  const firestore = useFirestore();
  const [lastSignInTime, setLastSignInTime] = React.useState<string | null>(
    null
  );

  const userDocRef = useMemo(() => {
    if (!user || !firestore) return null;
    return doc(firestore, 'users', user.uid);
  }, [user, firestore]);

  const { data: userProfile, isLoading: isProfileLoading } =
    useDoc<UserProfile>(userDocRef);

  useEffect(() => {
    if (user && !isAuthLoading && userDocRef) {
      const currentSignInTime = user.metadata.lastSignInTime;
      if (currentSignInTime && currentSignInTime !== lastSignInTime) {
        setLastSignInTime(currentSignInTime);
        updateDocumentNonBlocking(userDocRef, {
          lastSignInTime: currentSignInTime,
        });
        if (user.email) {
          // This should ideally only run on the *very first* sign-in of a session
          // but onAuthStateChanged makes that hard to distinguish.
          // For now, we log every time the sign-in time changes.
           createLoginEvent(user.uid, user.email, 'LOGIN');
        }
      }
    }
  }, [user, isAuthLoading, userDocRef, lastSignInTime]);

  const handleSignOut = () => {
    if (auth && user && userProfile) {
      if (userProfile.email) {
        createLoginEvent(user.uid, userProfile.email, 'LOGOUT');
      }
      auth.signOut();
    }
  };

  const value = useMemo(() => {
    const role = userProfile?.systemRole;

    const isSuperAdmin = () => role === 'SuperAdmin';
    const isAdministrador = () => role === 'Administrador';
    const isAuditor = () => role === 'Auditor';
    const isLectura = () => role === 'Lectura';

    const canSeeModule = (module: Module): boolean => {
      if (!role) return false;

      if (isAuditor()) {
          return module === 'audit' || module === 'inventory' || module === 'systems';
      }
      
      if (module === 'audit') {
          return isSuperAdmin() || isAuditor();
      }

      if (isLectura()) {
          return module === 'inventory' || module === 'systems';
      }

      return isSuperAdmin() || isAdministrador();
    };

    const canWrite = () => isSuperAdmin() || isAdministrador();
    
    const canManageUsers = () => isSuperAdmin() || isAdministrador();
    const canManageRoles = () => isSuperAdmin() || isAdministrador();
    const canManageSettings = () => isSuperAdmin() || isAdministrador();

    const canManageAudit = () => isSuperAdmin() || isAuditor();

    return {
      user,
      auth,
      db: firestore,
      userProfile,
      isUserLoading: isAuthLoading,
      isProfileLoading: isProfileLoading,
      handleSignOut,
      canSeeModule,
      canWrite,
      canManageUsers,
      canManageRoles,
      canManageSettings,
      canManageAudit,
      isSuperAdmin,
    };
  }, [user, auth, firestore, userProfile, isAuthLoading, isProfileLoading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuthContext() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return context;
}
