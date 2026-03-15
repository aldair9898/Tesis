import React, { useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Unlock } from 'lucide-react';
import { UnlockSystemsDialog } from './unlock-systems-dialog';
import { calculateUserStatus, getLockedSystems, UserStatus } from '@/app/lib/user-status';

interface UserStatusBadgeProps {
  userId: string;
  systemAccessDocs?: any[];
  isLocked?: boolean;
  isActive?: boolean;
  onUnlock?: () => void;
}

export function UserStatusBadge({ 
  userId, 
  systemAccessDocs = [],
  isLocked, 
  isActive, 
  onUnlock 
}: UserStatusBadgeProps) {
  const [unlockDialogOpen, setUnlockDialogOpen] = useState(false);

  const userStatus = useMemo(() => {
    return calculateUserStatus(systemAccessDocs, isActive, isLocked);
  }, [systemAccessDocs, userId, isActive, isLocked]);

  const lockedSystems = useMemo(() => {
    return getLockedSystems(systemAccessDocs);
  }, [systemAccessDocs]);

  // Determine badge styling based on status
  const getStatusStyles = () => {
    switch (userStatus) {
      case 'Activo':
        return { bg: 'transparent', text: '#50cd89', dot: '#50cd89' };
      case 'Bloqueado':
        return { bg: 'transparent', text: '#f1416c', dot: '#f1416c' };
      case 'Bloqueado Parcialmente':
        return { bg: 'transparent', text: '#ffc700', dot: '#ffc700' };
      case 'Desactivado':
        return { bg: 'transparent', text: '#a1a5b7', dot: '#a1a5b7' };
      default:
        return { bg: 'transparent', text: '#a1a5b7', dot: '#a1a5b7' };
    }
  };

  const statusStyles = getStatusStyles();

  return (
    <>
      <div className="flex items-center gap-2">
        <span className="flex items-center gap-1.5 text-xs font-medium">
          <span className="inline-block w-1.5 h-1.5 rounded-full" style={{ backgroundColor: statusStyles.dot }}></span>
          <span style={{ color: statusStyles.text }}>{userStatus}</span>
        </span>
        {lockedSystems.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            className="h-6 w-6 p-0 text-xs"
            onClick={() => setUnlockDialogOpen(true)}
            title={`${lockedSystems.length} sistema(s) bloqueado(s)`}
          >
            <Unlock className="h-3.5 w-3.5" />
          </Button>
        )}
      </div>

      <UnlockSystemsDialog
        isOpen={unlockDialogOpen}
        onOpenChange={setUnlockDialogOpen}
        userId={userId}
        lockedSystems={lockedSystems}
        onSuccess={() => {
          setUnlockDialogOpen(false);
          onUnlock?.();
        }}
      />
    </>
  );
}
