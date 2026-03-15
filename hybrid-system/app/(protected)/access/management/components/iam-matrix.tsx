/**
 * Componente de Matriz IAM
 * Tabla interactiva de Roles vs Sistemas con permisos
 */

'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { useAuthContext } from '@/src/context/auth-context';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  getIamMatrixData,
  updateRoleSystemPermission,
  type AccessLevel,
  type RoleSystemPermission,
} from '@/app/actions/iam-matrix-actions';
import { KeenIcon } from '@/components/keenicons';

interface MatrixData {
  permissions: RoleSystemPermission[];
  roles: Array<{ id: string; name: string }>;
  systems: Array<{ id: string; name: string }>;
}

const ACCESS_LEVELS: AccessLevel[] = ['A', 'RW', 'R', 'X'];

const ACCESS_LABELS: Record<AccessLevel, { label: string; color: string; description: string }> = {
  'A': { label: 'A', color: 'bg-red-100 text-red-900', description: 'Administrador' },
  'RW': { label: 'RW', color: 'bg-orange-100 text-orange-900', description: 'Lectura / Escritura' },
  'R': { label: 'R', color: 'bg-blue-100 text-blue-900', description: 'Lectura' },
  'X': { label: 'X', color: 'bg-gray-100 text-gray-900', description: 'Sin acceso' },
};

export function IamMatrixComponent() {
  const { toast } = useToast();
  const { user } = useAuthContext();
  const [matrixData, setMatrixData] = useState<MatrixData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState<string | null>(null);

  // Cargar datos
  useEffect(() => {
    loadMatrixData();
  }, []);

  const loadMatrixData = async () => {
    setIsLoading(true);
    try {
      const result = await getIamMatrixData();
      if (result.success && result.data) {
        setMatrixData(result.data);
      } else {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: result.error || 'Error al cargar la matriz',
        });
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: 'Error al cargar datos de la matriz',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getPermissionForCell = (roleId: string, systemId: string): AccessLevel | null => {
    if (!matrixData) return null;
    const perm = matrixData.permissions.find(
      p => p.roleId === roleId && p.systemId === systemId
    );
    return perm?.accessLevel || null;
  };

  const handlePermissionChange = async (roleId: string, systemId: string, accessLevel: AccessLevel) => {
    if (!user?.email) return;

    const cellKey = `${roleId}-${systemId}`;
    setIsSaving(cellKey);

    try {
      const result = await updateRoleSystemPermission(
        roleId,
        systemId,
        accessLevel,
        user.email
      );

      if (result.success) {
        // Actualizar datos localmente
        const updatedPermissions = [...(matrixData?.permissions || [])];
        const existingIndex = updatedPermissions.findIndex(
          p => p.roleId === roleId && p.systemId === systemId
        );

        if (existingIndex >= 0) {
          updatedPermissions[existingIndex] = {
            ...updatedPermissions[existingIndex],
            accessLevel,
            updatedAt: new Date().toISOString(),
          };
        } else {
          updatedPermissions.push({
            id: `new_${cellKey}`,
            roleId,
            systemId,
            accessLevel,
            createdAt: new Date().toISOString(),
            createdBy: user.email,
          });
        }

        setMatrixData(prev => prev ? { ...prev, permissions: updatedPermissions } : null);

        toast({
          title: 'Éxito',
          description: 'Permiso actualizado',
        });
      } else {
        throw new Error(result.error);
      }
    } catch (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error instanceof Error ? error.message : 'Error al actualizar permiso',
      });
    } finally {
      setIsSaving(null);
    }
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-gray-500">Cargando matriz...</div>
        </CardContent>
      </Card>
    );
  }

  if (!matrixData || matrixData.roles.length === 0 || matrixData.systems.length === 0) {
    return (
      <Card>
        <CardContent className="pt-6">
          <div className="text-center text-gray-500">
            Crea roles y sistemas primero para visualizar la matriz
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Leyenda */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Leyenda de Permisos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {ACCESS_LEVELS.map(level => (
              <div key={level} className="flex items-center gap-2">
                <div className={`w-8 h-8 rounded flex items-center justify-center text-sm font-semibold ${ACCESS_LABELS[level].color}`}>
                  {level}
                </div>
                <div className="text-sm">
                  <div className="font-medium">{level}</div>
                  <div className="text-xs text-gray-600">{ACCESS_LABELS[level].description}</div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Matriz */}
      <Card className="overflow-x-auto">
        <CardHeader>
          <CardTitle>Matriz IAM - Roles vs Sistemas</CardTitle>
          <CardDescription>Click en cada celda para cambiar el nivel de acceso</CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <div className="inline-block min-w-full">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="border border-gray-300 bg-gray-100 px-3 py-2 text-left text-sm font-semibold min-w-[200px]">
                    Rol IAM
                  </th>
                  {matrixData.systems.map(system => (
                    <th
                      key={system.id}
                      className="border border-gray-300 bg-gray-100 px-3 py-2 text-center text-sm font-semibold min-w-[80px]"
                    >
                      <div className="font-medium">{system.name}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrixData.roles.map(role => (
                  <tr key={role.id}>
                    <td className="border border-gray-300 px-3 py-2 text-sm font-medium bg-gray-50">
                      {role.name}
                    </td>
                    {matrixData.systems.map(system => {
                      const currentLevel = getPermissionForCell(role.id, system.id);
                      const cellKey = `${role.id}-${system.id}`;
                      const isSavingThis = isSaving === cellKey;

                      return (
                        <td
                          key={`${role.id}-${system.id}`}
                          className="border border-gray-300 px-2 py-2 text-center"
                        >
                          <div className="flex justify-center">
                            <Select
                              value={currentLevel || 'X'}
                              onValueChange={(value) =>
                                handlePermissionChange(role.id, system.id, value as AccessLevel)
                              }
                              disabled={isSavingThis}
                            >
                              <SelectTrigger
                                className={`w-16 h-8 text-xs font-semibold border-0 ${
                                  currentLevel ? ACCESS_LABELS[currentLevel].color : 'bg-gray-200'
                                } ${isSavingThis ? 'opacity-50' : ''}`}
                              >
                                <SelectValue placeholder="X" />
                              </SelectTrigger>
                              <SelectContent>
                                {ACCESS_LEVELS.map(level => (
                                  <SelectItem key={level} value={level}>
                                    <span className={`font-semibold ${ACCESS_LABELS[level].color} px-2 py-1 rounded`}>
                                      {level}
                                    </span>
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Info */}
      <Card>
        <CardContent className="pt-6">
          <div className="text-sm text-gray-600">
            <p>
              <strong>Total de Roles:</strong> {matrixData.roles.length} |
              <strong className="ml-4">Total de Sistemas:</strong> {matrixData.systems.length} |
              <strong className="ml-4">Permisos Asignados:</strong> {matrixData.permissions.length}
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
