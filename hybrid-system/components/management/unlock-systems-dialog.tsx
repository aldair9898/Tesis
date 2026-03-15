import React, { useState } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { useToast } from '@/hooks/use-toast';
import { unlockUserSystems } from '@/app/actions/user-actions';
import { useAuthContext } from '@/src/context/auth-context';
import { Copy, Check } from 'lucide-react';

interface UnlockSystemsDialogProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  userId: string;
  lockedSystems: Array<{ categoryId: string; systemName: string }>;
  onSuccess?: () => void;
}

export function UnlockSystemsDialog({
  isOpen,
  onOpenChange,
  userId,
  lockedSystems,
  onSuccess,
}: UnlockSystemsDialogProps) {
  const { toast } = useToast();
  const { user } = useAuthContext();
  const [selectedSystems, setSelectedSystems] = useState<Set<string>>(
    new Set(lockedSystems.map(s => s.categoryId))
  );
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [newPasswords, setNewPasswords] = useState<Array<{ systemId: string; systemName: string; password: string }> | null>(null);
  const [copiedPassword, setCopiedPassword] = useState<string | null>(null);

  const handleToggle = (categoryId: string) => {
    const newSet = new Set(selectedSystems);
    if (newSet.has(categoryId)) {
      newSet.delete(categoryId);
    } else {
      newSet.add(categoryId);
    }
    setSelectedSystems(newSet);
  };

  const handleCopyPassword = (password: string) => {
    navigator.clipboard.writeText(password);
    setCopiedPassword(password);
    setTimeout(() => setCopiedPassword(null), 2000);
  };

  const handleUnlockAll = async () => {
    if (!user) return;
    
    setIsSubmitting(true);
    try {
      const result = await unlockUserSystems(
        user.uid,
        user.email || 'N/A',
        userId,
        Array.from(selectedSystems)
      );

      if (result.success) {
        // Show new passwords if they were generated
        if (result.newPasswords && result.newPasswords.length > 0) {
          setNewPasswords(result.newPasswords);
        } else {
          toast({
            title: 'Éxito',
            description: `${selectedSystems.size} sistema(s) desbloqueado(s)`,
          });
          
          // Wait a moment for Firestore to propagate the changes
          await new Promise(resolve => setTimeout(resolve, 2500));
          
          onOpenChange(false);
          onSuccess?.();
        }
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.error || 'Error desbloqueando sistemas',
        });
      }
    } catch (error: any) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error.message,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClosePasswordsDialog = () => {
    setNewPasswords(null);
    // Wait a moment for Firestore to propagate the changes
    setTimeout(() => {
      onOpenChange(false);
      onSuccess?.();
    }, 2500);
  };

  // Show passwords dialog if passwords were generated
  if (newPasswords) {
    return (
      <Dialog open={true} onOpenChange={handleClosePasswordsDialog}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Nuevas Contraseñas Temporales</DialogTitle>
            <DialogDescription>
              Se han generado nuevas contraseñas temporales para los sistemas desbloqueados. El usuario deberá cambiarlas en el próximo login.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            {newPasswords.map((item) => (
              <div key={item.systemId} className="border rounded-lg p-3 space-y-2">
                <p className="font-medium text-sm">{item.systemName}</p>
                <div className="flex items-center gap-2 bg-gray-100 p-2 rounded">
                  <code className="flex-1 text-sm break-all font-mono">{item.password}</code>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => handleCopyPassword(item.password)}
                  >
                    {copiedPassword === item.password ? (
                      <Check className="h-4 w-4 text-green-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <DialogFooter>
            <Button onClick={handleClosePasswordsDialog}>
              Cerrar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Desbloquear Sistemas</DialogTitle>
          <DialogDescription>
            Selecciona los sistemas a desbloquear. Se generarán nuevas contraseñas temporales.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 py-4">
          {lockedSystems.length === 0 ? (
            <p className="text-sm text-gray-500">No hay sistemas bloqueados</p>
          ) : (
            lockedSystems.map(system => (
              <div key={system.categoryId} className="flex items-center space-x-2">
                <Checkbox
                  id={system.categoryId}
                  checked={selectedSystems.has(system.categoryId)}
                  onCheckedChange={() => handleToggle(system.categoryId)}
                />
                <label
                  htmlFor={system.categoryId}
                  className="text-sm font-medium cursor-pointer"
                >
                  {system.systemName}
                </label>
              </div>
            ))
          )}
        </div>

        <DialogFooter className="flex gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isSubmitting}
          >
            Cancelar
          </Button>
          <Button
            onClick={handleUnlockAll}
            disabled={selectedSystems.size === 0 || isSubmitting}
          >
            {isSubmitting ? 'Desbloqueando...' : 'Desbloquear'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
