'use client';

import { useState, useMemo, useEffect } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useAuthContext } from '@/src/context/auth-context';
import { useTheme } from '@/src/context/theme-context';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import type { Role } from '@/app/lib/definitions';
import { useCollection, useFirestore } from '@/src/firebase';
import { collection, doc, getDoc } from 'firebase/firestore';
import { LogOut, Moon, Shield } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { MFASetupModal } from '@/components/management/mfa/mfa-setup-modal';

function UserProfileDialog({
  isOpen,
  onOpenChange,
  userProfile,
  roles,
  onMFASetupOpen
}: {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  userProfile: any;
  roles: Role[];
  onMFASetupOpen: (open: boolean) => void;
}) {
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [loadingMFA, setLoadingMFA] = useState(true);
  const [isHovered, setIsHovered] = useState(false);
  const router = useRouter();
  const firestore = useFirestore();

  useEffect(() => {
    let mounted = true;
    
    const checkMFA = async () => {
      if (!isOpen || !userProfile?.uid || !firestore) {
        if (mounted) setLoadingMFA(false);
        return;
      }
      
      if (mounted) setLoadingMFA(true);
      
      try {
        const userDocRef = doc(firestore, 'users', userProfile.uid);
        const userDoc = await getDoc(userDocRef);
        
        if (mounted && userDoc.exists()) {
          const userData = userDoc.data();
          setMfaEnabled(userData?.mfaEnabled === true);
        }
      } catch (error) {
        console.error('Error checking MFA:', error);
      } finally {
        if (mounted) {
          setLoadingMFA(false);
        }
      }
    };

    checkMFA();

    return () => {
      mounted = false;
    };
  }, [isOpen, userProfile?.uid, firestore]);

  const handleMFAClick = () => {
    if (!mfaEnabled) {
      onOpenChange(false);
      setTimeout(() => {
        onMFASetupOpen(true);
      }, 500); // Aumentar delay para asegurar que el diálogo se cierre completamente
    }
  };

  const getRoleName = (roleId: string) => {
    return roles.find((r) => r.id === roleId)?.name || 'N/A';
  };
  
  return (
    <>
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Mi Perfil</DialogTitle>
          <DialogDescription>
            Esta es la información de su cuenta. Solo un administrador puede modificarla.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-4 py-4">
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="name" className="text-right">
              Nombre
            </Label>
            <Input id="name" value={`${userProfile.firstName} ${userProfile.lastName}`} readOnly className="col-span-3" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="email" className="text-right">
              Email
            </Label>
            <Input id="email" value={userProfile.email} readOnly className="col-span-3" />
          </div>
           <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="dni" className="text-right">
              DNI
            </Label>
            <Input id="dni" value={userProfile.dni} readOnly className="col-span-3" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="role" className="text-right">
              Puesto
            </Label>
            <Input id="role" value={getRoleName(userProfile.roleId)} readOnly className="col-span-3" />
          </div>
           <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="systemRole" className="text-right">
              Rol Sistema
            </Label>
            <Input id="systemRole" value={userProfile.systemRole} readOnly className="col-span-3" />
          </div>
          <div className="grid grid-cols-4 items-center gap-4">
            <Label htmlFor="mfa" className="text-right">
              MFA
            </Label>
            <div className="col-span-3 flex items-center gap-2">
              {loadingMFA ? (
                <Badge variant="secondary">Cargando...</Badge>
              ) : mfaEnabled ? (
                <Badge variant="default" className="bg-green-600">
                  <Shield className="h-3 w-3 mr-1" />
                  Activado
                </Badge>
              ) : (
                <Badge 
                  variant="secondary"
                  className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                  onMouseEnter={() => setIsHovered(true)}
                  onMouseLeave={() => setIsHovered(false)}
                  onClick={handleMFAClick}
                >
                  {isHovered ? 'Activar' : 'Desactivado'}
                </Badge>
              )}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}

export function UserNav() {
  const { user, userProfile, handleSignOut, isProfileLoading } = useAuthContext();
  const { theme, toggleTheme } = useTheme();
  const firestore = useFirestore();
  const [isProfileDialogOpen, setProfileDialogOpen] = useState(false);
  const [showMFASetup, setShowMFASetup] = useState(false);

  const rolesQuery = useMemo(() => {
    if (!firestore || !user) return null;
    return collection(firestore, 'roles');
  }, [firestore, user]);

  const { data: roles, isLoading: isRolesLoading } = useCollection<Role>(rolesQuery);

  const isLoading = isProfileLoading || isRolesLoading;

  const handleMFASuccess = () => {
    setShowMFASetup(false);
  };

  if (isLoading || !userProfile || !user) {
    return <Skeleton className="h-10 w-full" />;
  }

  const getInitials = (firstName?: string, lastName?: string) => {
    if (!firstName || !lastName) return 'U';
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="w-full justify-start items-center gap-2 p-2 h-12 text-left">
                 <Avatar className="h-8 w-8">
                    <AvatarFallback>
                        {getInitials(userProfile?.firstName, userProfile?.lastName)}
                    </AvatarFallback>
                </Avatar>
                <div className="flex flex-col items-start text-left group-data-[collapsible=icon]:hidden">
                     <p className="text-sm font-medium leading-none text-foreground">
                        {userProfile.firstName} {userProfile.lastName}
                    </p>
                    <p className="text-xs leading-none text-muted-foreground">
                        {userProfile.systemRole}
                    </p>
                </div>
            </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="w-56" align="end" forceMount>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col space-y-1">
              <p className="text-sm font-medium leading-none">
                {userProfile.firstName} {userProfile.lastName}
              </p>
              <p className="text-xs leading-none text-muted-foreground">
                {userProfile.email}
              </p>
            </div>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            <DropdownMenuItem onSelect={() => setProfileDialogOpen(true)}>
              Ver Perfil
            </DropdownMenuItem>
             <DropdownMenuItem onSelect={(e) => e.preventDefault()} className="cursor-pointer">
              <div className="flex items-center justify-between w-full gap-4">
                <div className="flex items-center gap-2">
                  <Moon className="h-4 w-4" />
                  <Label htmlFor="dark-mode-switch" className="cursor-pointer">Dark Mode</Label>
                </div>
                <Switch 
                  id="dark-mode-switch" 
                  checked={theme === 'dark'}
                  onCheckedChange={toggleTheme}
                  onClick={(e) => e.stopPropagation()}
                />
              </div>
            </DropdownMenuItem>
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuItem onClick={handleSignOut}>
             <LogOut className="mr-2 h-4 w-4" />
            Cerrar Sesión
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <UserProfileDialog 
        isOpen={isProfileDialogOpen}
        onOpenChange={setProfileDialogOpen}
        userProfile={userProfile}
        roles={roles || []}
        onMFASetupOpen={setShowMFASetup}
      />
      {user?.uid && (
        <MFASetupModal
          open={showMFASetup}
          onOpenChange={setShowMFASetup}
          userId={user.uid}
          onSuccess={handleMFASuccess}
        />
      )}
    </>
  );
}
