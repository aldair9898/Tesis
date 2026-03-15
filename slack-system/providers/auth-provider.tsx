'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import type { UserAccess } from '@/lib/auth';

interface AuthContextType {
  user: UserAccess | null;
  isLoading: boolean;
  login: (user: UserAccess) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<UserAccess | null>(null);
  const [mounted, setMounted] = useState(false);

  // Cargar usuario de localStorage al montar (solo en cliente)
  useEffect(() => {
    try {
      const userJson = localStorage.getItem('slackUser');
      if (userJson) {
        setUser(JSON.parse(userJson));
      }
    } catch (err) {
      console.error('[AuthProvider] Error loading user:', err);
      localStorage.removeItem('slackUser');
    }
    setMounted(true);
  }, []);

  const login = (userData: UserAccess) => {
    setUser(userData);
    localStorage.setItem('slackUser', JSON.stringify(userData));
    
    // Guardar token en cookie para middleware
    const token = btoa(JSON.stringify({ userId: userData.userId, email: userData.email }));
    document.cookie = `sessionToken=${token}; path=/; max-age=86400`; // 24 horas
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('slackUser');
    localStorage.removeItem('sessionToken');
    
    // Limpiar cookie
    document.cookie = 'sessionToken=; path=/; max-age=0';
  };

  return (
    <AuthContext.Provider value={{ user, isLoading: !mounted, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth debe ser usado dentro de AuthProvider');
  }
  return context;
}
