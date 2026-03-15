/**
 * Cliente de Asignación de Permisos
 * Permite otorgar (GRANT) o revocar (REVOKE) permisos a usuarios
 */

'use client';

import { useState } from 'react';
import { 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent,
  CardHeading,
  CardDescription,
  CardToolbar
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, InputGroup, InputAddon } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Calendar as CalendarIcon } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';

export function UserPermissionsClient() {
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedPermission, setSelectedPermission] = useState('');
  const [overrideType, setOverrideType] = useState<'GRANT' | 'REVOKE'>('GRANT');
  const [isTemporary, setIsTemporary] = useState(false);
  const [reason, setReason] = useState('');
  const [endDate, setEndDate] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // TODO: Implementar creación de override en Firestore
    console.log({
      selectedUser,
      selectedPermission,
      overrideType,
      isTemporary,
      endDate,
      reason,
    });

    alert(`Override ${overrideType} creado exitosamente`);
  };

  return (
    <div className="container mx-auto py-6 space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-semibold mb-1">Asignar Permisos a Usuarios</h1>
        <p className="text-sm text-muted-foreground">
          Otorga o revoca permisos individuales para usuarios específicos
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Form */}
        <div className="lg:col-span-2">
          <Card>
            <CardHeader>
              <CardHeading>
                <CardTitle>Crear Override de Permiso</CardTitle>
                <CardDescription>
                  Los overrides tienen prioridad sobre los permisos del perfil
                </CardDescription>
              </CardHeading>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* User Selection */}
                <div className="space-y-2">
                  <Label htmlFor="user">Usuario *</Label>
                  <Select value={selectedUser} onValueChange={setSelectedUser}>
                    <SelectTrigger id="user">
                      <SelectValue placeholder="Seleccionar usuario..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="user-1">
                        Juan Pérez (juan.perez@empresa.com)
                      </SelectItem>
                      <SelectItem value="user-2">
                        María García (maria.garcia@empresa.com)
                      </SelectItem>
                      <SelectItem value="user-3">
                        Carlos López (carlos.lopez@empresa.com)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Usuario al que se aplicará el override
                  </p>
                </div>

                {/* Permission Selection */}
                <div className="space-y-2">
                  <Label htmlFor="permission">Permiso *</Label>
                  <Select
                    value={selectedPermission}
                    onValueChange={setSelectedPermission}
                  >
                    <SelectTrigger id="permission">
                      <SelectValue placeholder="Seleccionar permiso..." />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="perm-1">
                        accessmatrix.usuarios.delete
                      </SelectItem>
                      <SelectItem value="perm-2">
                        accessmatrix.usuarios.create
                      </SelectItem>
                      <SelectItem value="perm-3">
                        accessmatrix.sistemas.delete
                      </SelectItem>
                      <SelectItem value="perm-4">
                        cortex-xdr.incidents.delete
                      </SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Permiso que se otorgará o revocará
                  </p>
                </div>

                {/* Override Type */}
                <div className="space-y-2">
                  <Label>Tipo de Override *</Label>
                  <div className="flex gap-4">
                    <Button
                      type="button"
                      variant={overrideType === 'GRANT' ? 'primary' : 'outline'}
                      onClick={() => setOverrideType('GRANT')}
                      className="flex-1"
                    >
                      <svg
                        className="h-4 w-4 mr-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 4v16m8-8H4"
                        />
                      </svg>
                      GRANT - Otorgar
                    </Button>
                    <Button
                      type="button"
                      variant={overrideType === 'REVOKE' ? 'destructive' : 'outline'}
                      onClick={() => setOverrideType('REVOKE')}
                      className="flex-1"
                    >
                      <svg
                        className="h-4 w-4 mr-2"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                        />
                      </svg>
                      REVOKE - Revocar
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {overrideType === 'GRANT'
                      ? 'Otorga un permiso que el usuario no tiene'
                      : 'Revoca un permiso que el usuario tiene por su rol'}
                  </p>
                </div>

                {/* Temporary Access */}
                <div className="space-y-2">
                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="temporary"
                      checked={isTemporary}
                      onChange={(e) => setIsTemporary(e.target.checked)}
                      className="rounded border-gray-300"
                    />
                    <Label htmlFor="temporary" className="cursor-pointer">
                      Acceso Temporal
                    </Label>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    El permiso expirará automáticamente en la fecha indicada
                  </p>
                </div>

                {/* End Date (if temporary) */}
                {isTemporary && (
                  <div className="space-y-2">
                    <Label htmlFor="endDate">Fecha de Expiración *</Label>
                    <InputGroup>
                      <InputAddon mode="icon">
                        <CalendarIcon className="w-4 h-4" />
                      </InputAddon>
                      <Input
                        id="endDate"
                        type="datetime-local"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        required={isTemporary}
                      />
                    </InputGroup>
                    <p className="text-xs text-muted-foreground">
                      El override se eliminará automáticamente después de esta
                      fecha
                    </p>
                  </div>
                )}

                {/* Reason */}
                <div className="space-y-2">
                  <Label htmlFor="reason">Motivo *</Label>
                  <Textarea
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Ej: Acceso temporal para auditoría de seguridad"
                    rows={3}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Justificación del cambio de permiso (quedará registrada)
                  </p>
                </div>

                {/* Actions */}
                <div className="flex gap-3 pt-4">
                  <Button
                    type="submit"
                    className="flex-1"
                    disabled={!selectedUser || !selectedPermission || !reason}
                  >
                    {overrideType === 'GRANT' ? 'Otorgar Permiso' : 'Revocar Permiso'}
                  </Button>
                  <Button type="button" variant="outline">
                    Cancelar
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>

        {/* Info Panel */}
        <div className="space-y-4">
          {/* Preview */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Vista Previa</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Usuario</p>
                <p className="text-sm">
                  {selectedUser || <span className="text-muted-foreground">No seleccionado</span>}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Permiso</p>
                <p className="text-sm font-mono text-xs">
                  {selectedPermission || <span className="text-muted-foreground">No seleccionado</span>}
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-muted-foreground">Acción</p>
                <Badge variant={overrideType === 'GRANT' ? 'primary' : 'destructive'}>
                  {overrideType}
                </Badge>
              </div>
              {isTemporary && (
                <div>
                  <p className="text-sm font-medium text-muted-foreground">Expira</p>
                  <p className="text-sm">
                    {endDate ? new Date(endDate).toLocaleString('es-ES') : 'No configurado'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Help */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Ayuda</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="font-medium mb-1">GRANT - Otorgar</p>
                <p className="text-muted-foreground">
                  Concede un permiso adicional que el usuario no tiene por su rol.
                  Útil para excepciones puntuales.
                </p>
              </div>
              <div>
                <p className="font-medium mb-1">REVOKE - Revocar</p>
                <p className="text-muted-foreground">
                  Bloquea un permiso que el usuario normalmente tendría. Tiene
                  prioridad sobre GRANT.
                </p>
              </div>
              <div>
                <p className="font-medium mb-1">Acceso Temporal</p>
                <p className="text-muted-foreground">
                  El override se eliminará automáticamente cuando expire. Ideal
                  para accesos de corta duración.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Warning */}
          <Card className="border-orange-200 bg-orange-50">
            <CardContent className="pt-6">
              <div className="flex gap-2">
                <svg
                  className="h-5 w-5 text-orange-600 flex-shrink-0"
                  fill="currentColor"
                  viewBox="0 0 20 20"
                >
                  <path
                    fillRule="evenodd"
                    d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                    clipRule="evenodd"
                  />
                </svg>
                <div className="text-sm">
                  <p className="font-medium text-orange-900 mb-1">Importante</p>
                  <p className="text-orange-700">
                    Los cambios de permisos quedan registrados en el log de
                    auditoría. Asegúrate de proporcionar un motivo válido.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
