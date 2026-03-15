'use client';

import { useState } from 'react';
import { RiCheckboxCircleFill, RiErrorWarningFill } from '@remixicon/react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { apiFetch } from '@/lib/api';
import { Alert, AlertIcon, AlertTitle, AlertDescription, AlertContent } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { LoaderCircleIcon } from 'lucide-react';
import { Progress } from '@/components/ui/progress';

interface BulkRoleImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface RoleToImport {
  name: string;
  slug: string;
  description?: string;
}

export function BulkRoleImportDialog({ open, onOpenChange }: BulkRoleImportDialogProps) {
  const queryClient = useQueryClient();
  const [inputValue, setInputValue] = useState('');
  const [parsedRoles, setParsedRoles] = useState<RoleToImport[]>([]);
  const [importProgress, setImportProgress] = useState(0);

  const mutation = useMutation({
    mutationFn: async (roles: RoleToImport[]) => {
      const results = [];
      for (let i = 0; i < roles.length; i++) {
        const role = roles[i];
        
        try {
          const response = await apiFetch('/api/user-management/roles', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              name: role.name,
              slug: role.slug,
              description: role.description || '',
              permissions: [],
            }),
          });

          if (!response.ok) {
            const { message } = await response.json();
            results.push({ success: false, name: role.name, error: message });
          } else {
            results.push({ success: true, name: role.name });
          }
        } catch (error) {
          results.push({ 
            success: false, 
            name: role.name, 
            error: error instanceof Error ? error.message : 'Error desconocido' 
          });
        }

        // Actualizar progreso
        setImportProgress(((i + 1) / roles.length) * 100);
      }
      return results;
    },
    onSuccess: (results) => {
      const successful = results.filter(r => r.success).length;
      const failed = results.filter(r => !r.success).length;

      toast.custom(
        () => (
          <Alert variant="mono" icon="success">
            <AlertIcon>
              <RiCheckboxCircleFill />
            </AlertIcon>
            <AlertContent>
              <AlertTitle>Importación completada</AlertTitle>
              <AlertDescription>
                {successful} puestos creados exitosamente {failed > 0 && ` | ${failed} fallaron`}
              </AlertDescription>
            </AlertContent>
          </Alert>
        ),
        {
          position: 'top-center',
          duration: 5000,
        },
      );

      if (failed > 0) {
        const failedRoles = results.filter(r => !r.success);
        console.warn('Puestos que fallaron:', failedRoles);
      }

      queryClient.invalidateQueries({ queryKey: ['user-roles'] });
      handleReset();
      onOpenChange(false);
    },
    onError: (error: Error) => {
      toast.custom(
        () => (
          <Alert variant="mono" icon="destructive">
            <AlertIcon>
              <RiErrorWarningFill />
            </AlertIcon>
            <AlertContent>
              <AlertTitle>Error en la importación</AlertTitle>
              <AlertDescription>{error.message}</AlertDescription>
            </AlertContent>
          </Alert>
        ),
        {
          position: 'top-center',
        },
      );
    },
  });

  const parseCSVInput = (text: string): RoleToImport[] => {
    const lines = text.trim().split('\n').filter(line => line.trim());
    const roles: RoleToImport[] = [];

    for (const line of lines) {
      const parts = line.split('|').map(p => p.trim());
      
      if (parts.length >= 2) {
        roles.push({
          name: parts[0],
          slug: parts[1],
          description: parts[2] || '',
        });
      }
    }

    return roles;
  };

  const handleParse = () => {
    if (!inputValue.trim()) {
      toast.error('Por favor ingrese datos para importar');
      return;
    }

    const roles = parseCSVInput(inputValue);
    
    if (roles.length === 0) {
      toast.error('No se pudieron analizar los puestos. Verifique el formato.');
      return;
    }

    setParsedRoles(roles);
  };

  const handleImport = () => {
    if (parsedRoles.length === 0) {
      toast.error('No hay puestos para importar');
      return;
    }

    setImportProgress(0);
    mutation.mutate(parsedRoles);
  };

  const handleReset = () => {
    setInputValue('');
    setParsedRoles([]);
    setImportProgress(0);
  };

  const isProcessing = mutation.status === 'pending';

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent showCloseButton={false} className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Importación masiva de puestos</DialogTitle>
          <DialogDescription>
            ⚠️ Esta funcionalidad es <strong>temporal</strong> para ayudar con la carga inicial de más de 100 puestos.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* Instrucciones */}
          <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-3">
            <p className="text-sm font-semibold text-blue-900 dark:text-blue-200 mb-2">
              Formato esperado:
            </p>
            <div className="text-xs text-blue-800 dark:text-blue-300 font-mono space-y-1 bg-white dark:bg-black/20 p-2 rounded">
              <p>Nombre Puesto | slug_puesto | Descripción (opcional)</p>
              <p>---</p>
              <p>Gerente General | manager_general | Gestión general de la empresa</p>
              <p>Analista de Sistemas | analyst_systems | Análisis y soporte de sistemas</p>
              <p>Contador | contador | Gestión contable</p>
            </div>
          </div>

          {/* Textarea para pegar datos */}
          {parsedRoles.length === 0 && (
            <div>
              <label className="text-sm font-medium mb-2 block">
                Pegue los puestos aquí (línea por línea):
              </label>
              <Textarea
                placeholder="Nombre Puesto | slug | Descripción..."
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                disabled={isProcessing}
                className="min-h-32 font-mono text-xs"
              />
            </div>
          )}

          {/* Tabla de preview */}
          {parsedRoles.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2">
                {parsedRoles.length} puesto(s) para importar:
              </p>
              <div className="border rounded-lg max-h-64 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead className="sticky top-0 bg-muted">
                    <tr>
                      <th className="px-3 py-2 text-left">Nombre</th>
                      <th className="px-3 py-2 text-left">Slug</th>
                      <th className="px-3 py-2 text-left">Descripción</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parsedRoles.map((role, idx) => (
                      <tr key={idx} className="border-t hover:bg-muted/50">
                        <td className="px-3 py-2">{role.name}</td>
                        <td className="px-3 py-2 font-mono text-xs">{role.slug}</td>
                        <td className="px-3 py-2 text-xs text-muted-foreground">
                          {role.description || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Progress bar durante importación */}
          {isProcessing && (
            <div>
              <p className="text-sm font-medium mb-2">
                Importando: {Math.round(importProgress)}%
              </p>
              <Progress value={importProgress} className="h-2" />
            </div>
          )}

          {/* Mensajes de error */}
          {mutation.status === 'error' && (
            <Alert variant="destructive">
              <AlertContent>
                <AlertDescription>{mutation.error.message}</AlertDescription>
              </AlertContent>
            </Alert>
          )}
        </div>

        <DialogFooter>
          <Button 
            type="button" 
            variant="outline" 
            onClick={() => {
              handleReset();
              onOpenChange(false);
            }}
            disabled={isProcessing}
          >
            Cancelar
          </Button>

          {parsedRoles.length === 0 ? (
            <Button 
              onClick={handleParse}
              disabled={isProcessing || !inputValue.trim()}
            >
              Validar puestos
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                onClick={() => setParsedRoles([])}
                disabled={isProcessing}
              >
                Volver
              </Button>
              <Button 
                onClick={handleImport}
                disabled={isProcessing}
              >
                {isProcessing && <LoaderCircleIcon className="animate-spin mr-2" />}
                {isProcessing ? 'Importando...' : `Importar ${parsedRoles.length} puestos`}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
