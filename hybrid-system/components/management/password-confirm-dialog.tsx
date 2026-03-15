
'use client';

import { useState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { useAuthContext } from '@/src/context/auth-context';
import { EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';

type PasswordConfirmDialogProps = {
  trigger: React.ReactNode;
  onConfirm: () => void;
  title: string;
  description: string;
  userName?: string;
};

export function PasswordConfirmDialog({
  trigger,
  onConfirm,
  title,
  description,
  userName,
}: PasswordConfirmDialogProps) {
  const { user } = useAuthContext();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const handleConfirm = async () => {
    if (!user || !user.email) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'No se pudo verificar el usuario.',
      });
      return;
    }

    setIsVerifying(true);
    try {
      const credential = EmailAuthProvider.credential(user.email, password);
      await reauthenticateWithCredential(user, credential);
      // Re-authentication successful, proceed with the original action
      onConfirm();
      setIsOpen(false);
    } catch (error: any) {
      if (error.code === 'auth/wrong-password' || error.code === 'auth/invalid-credential') {
        toast({
          variant: 'destructive',
          title: 'Error de Verificación',
          description: 'La contraseña es incorrecta.',
        });
      } else {
         toast({
          variant: 'destructive',
          title: 'Error de Autenticación',
          description: 'No se pudo verificar su identidad. Vuelva a iniciar sesión.',
        });
      }
    } finally {
      setIsVerifying(false);
      setPassword(''); // Clear password field
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild onClick={(e) => { e.stopPropagation(); setIsOpen(true); }}>
        {trigger}
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-md w-full">
        <AlertDialogHeader className="px-8 pt-8 pb-0 border-0">
          <AlertDialogTitle className="text-lg font-semibold text-gray-900 dark:text-gray-100">{title}</AlertDialogTitle>
          <AlertDialogDescription className="mt-2 mb-0 text-sm text-gray-600 dark:text-gray-400">
            <span>{description}</span>
            {userName && (
              <span className="font-semibold ml-1">{userName}</span>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <div className="px-8 py-6">
          <Label htmlFor="password" className="block mb-3 text-sm font-medium text-gray-700 dark:text-gray-300">
            Por seguridad, ingrese su contraseña para confirmar.
          </Label>
          <Input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleConfirm();
            }}
            placeholder="*****"
            className="w-full"
          />
        </div>
        <AlertDialogFooter className="px-8 pb-8 border-0 flex gap-3">
          <AlertDialogCancel onClick={() => setPassword('')} className="btn btn-light">
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleConfirm}
            disabled={isVerifying || password.length === 0}
            className="btn btn-danger"
          >
            {isVerifying ? 'Verificando...' : 'Eliminar'}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
