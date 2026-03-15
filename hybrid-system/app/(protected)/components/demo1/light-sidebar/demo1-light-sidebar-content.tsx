'use client';

import { useState, useEffect, useMemo } from 'react';
import { useCollection } from '@/src/firebase';
import { useFirestore } from '@/src/firebase';
import { collection } from 'firebase/firestore';
import type { User, Role, Category } from '@/app/lib/definitions';
import {
  SystemStats,
  SystemHealth,
  RecentActivity,
  AccessDistributionChart,
  TopUsers,
  TopSystems,
} from './components';

export function Demo1LightSidebarContent() {
  const firestore = useFirestore();
  
  // Instead of opening 4 real-time listeners, use cached server actions
  // This reduces Firestore reads from 4+ per load to 0 every 5 minutes
  const [users, setUsers] = useState<User[]>([]);
  const [roles, setRoles] = useState<Role[]>([]);
  const [systems, setSystem] = useState<Category[]>([]);
  const [accesses, setAccesses] = useState<any[]>([]);
  
  useEffect(() => {
    // Fetch cached data from server - no real-time listeners
    const loadData = async () => {
      try {
        const [usersRes, rolesRes, systemsRes, accessesRes] = await Promise.all([
          fetch('/api/dashboard/users', { cache: 'force-cache' }),
          fetch('/api/dashboard/roles', { cache: 'force-cache' }),
          fetch('/api/dashboard/systems', { cache: 'force-cache' }),
          fetch('/api/dashboard/accesses', { cache: 'force-cache' })
        ]);
        
        if (usersRes.ok) setUsers(await usersRes.json());
        if (rolesRes.ok) setRoles(await rolesRes.json());
        if (systemsRes.ok) setSystem(await systemsRes.json());
        if (accessesRes.ok) setAccesses(await accessesRes.json());
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      }
    };
    
    loadData();
    
    // Refresh every 5 minutes instead of real-time listening
    const interval = setInterval(loadData, 5 * 60 * 1000);
    return () => clearInterval(interval);
  }, []);

  // Calculate metrics
  const totalUsers = users?.length || 0;
  const totalRoles = roles?.length || 0;
  const totalSystems = systems?.length || 0;
  const totalAccesses = accesses?.length || 0;
  const activeUsers = users?.filter(u => u.isActive && !u.isLocked).length || 0;
  const lockedAccounts = users?.filter(u => u.isLocked).length || 0;
  const operationalSystems = totalSystems;

  return (
    <div className="flex flex-col gap-5 lg:gap-7.5">
      {/* Row 1: Key Metrics */}
      <div className="grid lg:grid-cols-4 gap-5 lg:gap-7.5">
        <SystemStats
          totalUsers={totalUsers}
          totalSystems={totalSystems}
          totalRoles={totalRoles}
          totalAccesses={totalAccesses}
        />
      </div>

      {/* Row 2: Health & Activity */}
      <div className="grid lg:grid-cols-3 gap-5 lg:gap-7.5">
        <div className="lg:col-span-2">
          <RecentActivity />
        </div>
        <div className="lg:col-span-1">
          <SystemHealth
            activeUsers={activeUsers}
            lockedAccounts={lockedAccounts}
            systemsOperational={operationalSystems}
            totalSystems={totalSystems}
          />
        </div>
      </div>

      {/* Row 3: Access Distribution & Top Users */}
      <div className="grid lg:grid-cols-2 gap-5 lg:gap-7.5">
        <div>
          <AccessDistributionChart />
        </div>
        <div>
          <TopUsers />
        </div>
      </div>

      {/* Row 4: Top Systems */}
      <div className="grid lg:grid-cols-1">
        <TopSystems />
      </div>
    </div>
  );
}
