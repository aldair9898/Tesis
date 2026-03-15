'use client';

import { useState, useTransition, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { KeenIcon } from '@/components/keenicons';
import { useToast } from '@/hooks/use-toast';
import { createAccessProfile, updateAccessProfile } from '@/app/actions/access-control-actions';

interface ProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  profile?: {
    id: string;
    name: string;
    code: string;
    description: string;
    isPrivileged: boolean;
    isDefault: boolean;
  } | null;
  onSuccess?: () => void;
}

export function ProfileDialog({ open, onOpenChange, profile, onSuccess }: ProfileDialogProps) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    description: '',
    isPrivileged: false,
    isDefault: false,
  });

  // Cargar datos cuando cambia el profile
  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || '',
        code: profile.code || '',
        description: profile.description || '',
        isPrivileged: profile.isPrivileged || false,
        isDefault: profile.isDefault || false,
      });
    } else {
      // Limpiar formulario si no hay profile
      setFormData({
        name: '',
        code: '',
        description: '',
        isPrivileged: false,
        isDefault: false,
      });
    }
  }, [profile, open]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    startTransition(async () => {
      try {
        let result;

        if (profile?.id) {
          // Actualizar perfil existente
          result = await updateAccessProfile(profile.id, formData);
        } else {
          // Crear nuevo perfil
          result = await createAccessProfile({
            ...formData,
            permissionIds: [], // Inicialmente sin permisos
          });
        }

        if (result.success) {
          toast({
            title: profile?.id ? 'Perfil actualizado' : 'Perfil creado',
            description: result.message,
          });
          onOpenChange(false);
          onSuccess?.();
          
          // Limpiar formulario
          setFormData({
            name: '',
            code: '',
            description: '',
            isPrivileged: false,
            isDefault: false,
          });
        } else {
          toast({
            variant: 'destructive',
            title: 'Error',
            description: result.error || 'Ocurrió un error',
          });
        }
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Error al procesar la solicitud',
        });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <KeenIcon icon="profile-circle" className="text-xl text-primary" />
            {profile?.id ? 'Editar Perfil' : 'Nuevo Perfil de Acceso'}
          </DialogTitle>
          <DialogDescription>
            {profile?.id
              ? 'Modifica los datos del perfil de acceso'
              : 'Crea un nuevo perfil de acceso para agrupar permisos'}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit}>
          <div className="grid gap-4 py-4">
            {/* Nombre */}
            <div className="grid gap-2">
              <Label htmlFor="name">
                Nombre del Perfil <span className="text-danger">*</span>
              </Label>
              <Input
                id="name"
                placeholder="Ej: Administrador de Sistemas"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
              />
            </div>

            {/* Código */}
            <div className="grid gap-2">
              <Label htmlFor="code">
                Código <span className="text-danger">*</span>
              </Label>
              <Input
                id="code"
                placeholder="Ej: sysadmin"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toLowerCase().replace(/\s+/g, '_') })}
                required
                disabled={!!profile?.id} // No editable una vez creado
              />
              <p className="text-2xs text-muted-foreground">
                Solo letras minúsculas, números y guiones bajos
              </p>
            </div>

            {/* Descripción */}
            <div className="grid gap-2">
              <Label htmlFor="description">Descripción</Label>
              <Textarea
                id="description"
                placeholder="Describe el propósito y alcance del perfil..."
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
              />
            </div>

            {/* Opciones */}
            <div className="grid gap-3 pt-2 border-t">
              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="privileged" className="text-sm font-medium">
                    Perfil Privilegiado
                  </Label>
                  <p className="text-2xs text-muted-foreground">
                    Contiene permisos administrativos o críticos
                  </p>
                </div>
                <Switch
                  id="privileged"
                  checked={formData.isPrivileged}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isPrivileged: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div className="space-y-0.5">
                  <Label htmlFor="default" className="text-sm font-medium">
                    Perfil por Defecto
                  </Label>
                  <p className="text-2xs text-muted-foreground">
                    Se asigna automáticamente a nuevos usuarios
                  </p>
                </div>
                <Switch
                  id="default"
                  checked={formData.isDefault}
                  onCheckedChange={(checked) =>
                    setFormData({ ...formData, isDefault: checked })
                  }
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isPending}
            >
              Cancelar
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? (
                <>
                  <KeenIcon icon="loading" className="text-base me-1.5 animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <KeenIcon icon="check" className="text-base me-1.5" />
                  {profile?.id ? 'Actualizar' : 'Crear Perfil'}
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
