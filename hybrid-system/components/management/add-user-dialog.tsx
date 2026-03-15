'use client';

import { useState, useMemo, useEffect } from 'react';
import type { Role, Access, Category, User, UserAccessException } from '@/app/lib/definitions';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from '@/components/ui/dialog';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { showSuccessToast, showErrorToast } from '@/lib/toast-helper';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from '@/components/ui/checkbox';
import { CheckboxForm } from '@/components/ui/checkbox-form';
import { Lock, Unlock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { updateUser, createUser } from '@/app/actions/user-actions';
import { useAuthContext } from '@/src/context/auth-context';

const PUESTO_OPTIONS = [
  // TI & Seguridad
  'Auditor Interno TI',
  'Head de Seguridad Info',
  'Analista Cumplimiento SR',
  'Esp. Cumplimiento',
  'Gerente Legal/Cumplimiento',
  'Sup. Gestión Accesos',
  'Cybersecurity Eng/Analyst',
  'Infra Lead',
  'NOC Leader',
  'Tech Support SR',
  'DBA (JR/SR)',
  'Cloud Engineer',
  'Gestor Gov. Tecnología',
  // Finanzas
  'CFO',
  'Analista Contable SR',
  'Contador',
  'Tesorería/Planeamiento',
  'CRO',
  'Analista Riesgo Operativo',
  'Prev. Fraude',
  // Comercial/Marketing
  'KAM/Head KAM',
  'Marketing Digital',
  'Head Comercial',
  'Growth Planning',
  'Trade Marketing',
  'Telemarketing',
  // Desarrollo
  'Developer (JR/SR)',
  'Android Dev SR',
  'Software Eng COE',
  'Tech Leader',
  'Product Owner SR',
  'Scrum Master',
  'DevOps Eng SR',
  'QA Eng/Lead',
  'Cloud Architect',
  // Data
  'Data Engineer',
  'Data Scientist',
  'Data Analyst',
  'Data Architect',
  'Data Viz Analyst',
  'Analytics & ML Lead',
  'Head de Data',
  // Operaciones
  'Analista Operaciones',
  'Backoffice/Supervisor',
  'Customer Care',
  'Asesor Atención',
  'Analista Workforce',
  // Dirección
  'CEO',
  'COO',
  'CTO',
  'CPO',
  'Heads/Subgerentes',
  // Admin
  'Ast. Administrativo',
  'Ast. Comercial',
  'Ast. Contable',
  'People Specialist',
  'Bienestar Social',
];

const formSchema = z.object({
  firstName: z.string().min(2, "El nombre es requerido."),
  lastName: z.string().min(2, "El apellido es requerido."),
  email: z.string().email("El correo electrónico no es válido."),
  dni: z.string().min(8, "El DNI debe tener al menos 8 caracteres."),
  puesto: z.string().optional(),
  leader: z.string().optional(),
  roleId: z.string({ required_error: "Debe seleccionar un Rol IAM." }),
  passwordType: z.enum(['auto', 'manual']).optional(),
  manualPassword: z.string().optional(),
}).refine(data => {
    // This refine is only for creation mode
    if (data.passwordType) { 
        if (data.passwordType === 'manual') {
            return data.manualPassword && data.manualPassword.length >= 6;
        }
    }
    return true;
}, {
    message: "La contraseña debe tener al menos 6 caracteres.",
    path: ["manualPassword"],
});


type AddUserDialogProps = {
  roles: Role[];
  accesses: Access[];
  categories: Category[];
  users: User[];
  trigger: React.ReactNode;
  mode?: 'create' | 'edit';
  userToEdit?: User;
  userExceptions?: UserAccessException[];
  userActualAccessIds?: string[];
};

export function AddUserDialog({ roles, users, accesses, categories, trigger, mode = 'create', userToEdit, userExceptions = [], userActualAccessIds = [] }: AddUserDialogProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPasswordDialog, setShowPasswordDialog] = useState(false);
  const [generatedPasswordInfo, setGeneratedPasswordInfo] = useState({ email: '', systemPasswords: [] as Array<{ systemId: string; systemName: string; password: string }> });
  const { user: adminUser, canManageUsers } = useAuthContext();
  
  const [selectedAccessIds, setSelectedAccessIds] = useState<Set<string>>(new Set());
  const [isLocked, setIsLocked] = useState(true);
  const [lastSeenRoleId, setLastSeenRoleId] = useState<string | undefined>(undefined);

  const isEditMode = mode === 'edit' && !!userToEdit;

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      firstName: '',
      lastName: '',
      email: '',
      dni: '',
      puesto: '',
      leader: '',
      roleId: '',
      passwordType: 'auto',
      manualPassword: '',
    },
  });

  const selectedRoleId = form.watch('roleId');
  const passwordType = form.watch('passwordType');

  // SOLVED: This useEffect now ONLY depends on isOpen.
  // It runs once when the dialog opens, preventing the infinite render loop.
  useEffect(() => {
    if (isOpen) {
      setIsLocked(true); // Always lock the panel on open.
      setLastSeenRoleId(undefined); // Reset role tracking when dialog opens
      if (isEditMode && userToEdit) {
        form.reset({
          firstName: userToEdit.firstName,
          lastName: userToEdit.lastName,
          email: userToEdit.email,
          dni: userToEdit.dni,
          puesto: userToEdit.puesto || '',
          leader: userToEdit.leader,
          roleId: userToEdit.roleId,
        });

        // Load user's actual accesses from systemAccess documents
        // Fallback to role accesses if no actual accesses available
        if (userActualAccessIds && userActualAccessIds.length > 0) {
          // User has actual access assignments from systemAccess
          setSelectedAccessIds(new Set(userActualAccessIds));
        } else {
          // Fallback to role accesses + exceptions
          const role = roles.find(r => r.id === userToEdit.roleId);
          const initialAccesses = new Set(role?.accessIds || []);
          
          userExceptions.forEach(ex => {
            if (ex.isGranted) initialAccesses.add(ex.accessId);
            else initialAccesses.delete(ex.accessId);
          });
          
          setSelectedAccessIds(initialAccesses);
        }
      } else {
        // --- CREATE MODE ---
        form.reset({
          firstName: '', lastName: '', email: '', dni: '', puesto: '', leader: '', roleId: '',
          passwordType: 'auto', manualPassword: ''
        });
        setSelectedAccessIds(new Set());
      }
    }
  }, [isOpen]);

  // Update selectedAccessIds ONLY when role changes in CREATE mode (not EDIT)
  // Store the last seen roleId to detect actual changes
  
  useEffect(() => {
    if (selectedRoleId && !isEditMode && selectedRoleId !== lastSeenRoleId) {
      const selectedRole = roles.find(r => r.id === selectedRoleId);
      if (selectedRole) {
        setSelectedAccessIds(new Set(selectedRole.accessIds || []));
        setLastSeenRoleId(selectedRoleId);
      }
    }
  }, [selectedRoleId, isEditMode, lastSeenRoleId]);


  const handleAccessChange = (accessId: string, checked: boolean) => {
      const newSet = new Set(selectedAccessIds);
      const systemAccesses = accesses.filter(a => ['SuperAdmin', 'Administrador', 'Auditor', 'Lectura'].includes(a.name));
      const changedAccessIsSystemRole = systemAccesses.some(sa => sa.id === accessId);

      if (changedAccessIsSystemRole) {
          if (checked) {
              systemAccesses.forEach(sa => newSet.delete(sa.id));
              newSet.add(accessId);
          } else {
              newSet.delete(accessId);
          }
      } else {
          if (checked) {
              newSet.add(accessId);
          } else {
              newSet.delete(accessId);
          }
      }
      setSelectedAccessIds(newSet);
  };

  const getAccessPayload = () => {
      const roleId = form.getValues('roleId');
      const selectedRole = roles.find(r => r.id === roleId);
      const baseAccessIds = new Set(selectedRole?.accessIds || []);
      
      const exceptions: Omit<UserAccessException, 'id' | 'userId'>[] = [];
      
      selectedAccessIds.forEach(id => {
          if (!baseAccessIds.has(id)) {
              exceptions.push({ accessId: id, isGranted: true, reason: 'Concedido manualmente.' });
          }
      });

      baseAccessIds.forEach(id => {
          if (!selectedAccessIds.has(id)) {
              exceptions.push({ accessId: id, isGranted: false, reason: 'Revocado manualmente.' });
          }
      });
      
      const systemRoleNames = ['SuperAdmin', 'Administrador', 'Auditor', 'Lectura'];
      const systemAccesses = accesses.filter(a => systemRoleNames.includes(a.name));
      const selectedSystemAccess = systemAccesses.find(sa => selectedAccessIds.has(sa.id));

      let systemRole: User['systemRole'] | undefined = undefined;
      if (selectedSystemAccess && systemRoleNames.includes(selectedSystemAccess.name)) {
          systemRole = selectedSystemAccess.name as User['systemRole'];
      }

      return { exceptions, systemRole };
  };

  async function onSubmit(values: z.infer<typeof formSchema>) {
    if (!canManageUsers() || !adminUser) {
      showErrorToast("Permiso Denegado", "Debe estar autenticado para realizar esta acción.");
      return;
    }

    setIsSubmitting(true);
    const { exceptions: accessExceptions, systemRole } = getAccessPayload();

    if (isEditMode && userToEdit) {
        // UPDATE LOGIC
        try {
            const payload: any = {
                userId: userToEdit.id,
                ...values,
                systemRole,
                accessExceptions,
                finalAccessIds: Array.from(selectedAccessIds),
            };

            const result = await updateUser(adminUser.uid, adminUser.email || 'N/A', payload, accesses, categories);
            if (result.error) throw new Error(result.error);
            
            console.log('[AddUserDialog] Update result:', result);
            
            // Wait for Firestore to fully propagate the changes to all listeners (2-3 seconds)
            await new Promise(resolve => setTimeout(resolve), 2500);
            
            // Check if new passwords were generated (due to new system access assignment)
            if (result.newSystemPasswords && result.newSystemPasswords.length > 0) {
                console.log('[AddUserDialog] Showing password dialog with:', result.newSystemPasswords);
                // Close main dialog first, then show password dialog
                setIsOpen(false);
                // Show only passwords for NEW systems after a short delay
                setTimeout(() => {
                    setGeneratedPasswordInfo({ 
                        email: userToEdit.email, 
                        systemPasswords: result.newSystemPasswords 
                    });
                    setShowPasswordDialog(true);
                }, 100);
            } else {
                showSuccessToast("Éxito", "Usuario actualizado correctamente.");
                // Close and reopen to refresh systemAccess data immediately
                setIsOpen(false);
                setTimeout(() => {
                    setIsOpen(true);
                }, 200);
            }
        } catch (error: any) {
            showErrorToast("Error al Actualizar", error.message);
        } finally {
            setIsSubmitting(false);
        }
    } else {
        // CREATE LOGIC - Calls the single server action
        const tempPassword = values.passwordType === 'auto' 
          ? Math.random().toString(36).slice(-8)
          : values.manualPassword!;

        try {
            const result = await createUser(adminUser.uid, adminUser.email || 'N/A', {
                ...values,
                password: tempPassword,
                systemRole,
                accessExceptions,
                finalAccessIds: Array.from(selectedAccessIds),
            }, accesses, categories);

            if (!result.success) {
                throw new Error(result.error || "No se pudo crear el usuario en el servidor.");
            }
            
            form.reset();
            setIsOpen(false);
            
            if (values.passwordType === 'auto') {
                // Show multiple passwords (one per system) after dialog closes
                setTimeout(() => {
                    setGeneratedPasswordInfo({ 
                        email: values.email, 
                        systemPasswords: result.systemPasswords || [] 
                    });
                    setShowPasswordDialog(true);
                }, 100);
            } else {
                 toast({ title: "Éxito", description: `Usuario ${values.email} creado correctamente.` });
            }

        } catch (error: any) {
            showErrorToast("Error al Actualizar", error.message);
        } finally {
            setIsSubmitting(false);
        }
    }
  }

  // Helper to get system accesses
  const systemAccesses = useMemo(() => {
    const systemRoleNames = ['SuperAdmin', 'Administrador', 'Auditor', 'Lectura'];
    return accesses.filter(a => systemRoleNames.includes(a.name));
  }, [accesses]);

  const { canWrite, isSuperAdmin } = useAuthContext();
  const isSystemRoleSelectionDisabled = isLocked || !isSuperAdmin();

  return (
    <>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent 
          className={cn(
            "transition-all duration-300",
            selectedRoleId ? "max-w-[950px]" : "max-w-[550px]"
          )}
        >
          <DialogHeader>
            <DialogTitle>{isEditMode ? 'Editar Usuario' : 'Nuevo Usuario'}</DialogTitle>
            <DialogDescription>
              {isEditMode ? 'Actualice los detalles del usuario.' : 'Complete los detalles para crear un usuario.'}
            </DialogDescription>
          </DialogHeader>
          <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)}>
          <DialogBody className={cn("flex max-h-[60vh]", !selectedRoleId && "flex-col")}>
              {/* Left side - Form */}
              <div className={cn("kt-scrollable-y", selectedRoleId ? "flex-[0_0_50%] w-1/2 pe-6" : "w-full pe-2")}>
                <div className="space-y-6">
                          <div className="grid grid-cols-2 gap-4">
                          <FormField
                              control={form.control}
                              name="firstName"
                              render={({ field }) => (
                              <FormItem>
                                  <FormLabel className="required">Nombres</FormLabel>
                                  <FormControl><Input {...field} /></FormControl>
                                  <FormMessage />
                              </FormItem>
                              )}
                          />
                          <FormField
                              control={form.control}
                              name="lastName"
                              render={({ field }) => (
                              <FormItem>
                                  <FormLabel className="required">Apellidos</FormLabel>
                                  <FormControl><Input {...field} /></FormControl>
                                  <FormMessage />
                              </FormItem>
                              )}
                          />
                          </div>
                          <FormField
                          control={form.control}
                          name="email"
                          render={({ field }) => (
                              <FormItem>
                              <FormLabel className="required">Correo Electrónico</FormLabel>
                              <FormControl><Input {...field} placeholder="" disabled={isEditMode}  /></FormControl>
                              <FormMessage  />
                              </FormItem>
                          )}
                          />
                          <div className="grid grid-cols-2 gap-4">
                              <FormField
                              control={form.control}
                              name="dni"
                              render={({ field }) => (
                                  <FormItem>
                                  <FormLabel className="required">DNI</FormLabel>
                                  <FormControl><Input {...field}  /></FormControl>
                                  <FormMessage  />
                                  </FormItem>
                              )}
                              />
                               <FormField
                                control={form.control}
                                name="leader"
                                render={({ field }) => (
                                <FormItem>
                                    <FormLabel >Líder</FormLabel>
                                    <FormControl><Input {...field}  /></FormControl>
                                    <FormMessage  />
                                </FormItem>
                                )}
                            />
                          </div>

                          <div className="grid grid-cols-2 gap-4">
                          <FormField
                              control={form.control}
                              name="roleId"
                              render={({ field }) => (
                              <FormItem>
                                  <FormLabel className="required">Rol IAM</FormLabel>
                                  <Select 
                                    onValueChange={(value) => {
                                        field.onChange(value);
                                        const role = roles.find(r => r.id === value);
                                        const newAccessIds = new Set(role?.accessIds || []);
                                        // When role changes, if user is admin, keep system role
                                        const currentSystemAccess = systemAccesses.find(sa => selectedAccessIds.has(sa.id));
                                        if (currentSystemAccess) {
                                            newAccessIds.add(currentSystemAccess.id);
                                        }
                                        setSelectedAccessIds(newAccessIds);
                                        setIsLocked(true);
                                    }} 
                                    defaultValue={field.value} 
                                    value={field.value || ""}
                                  >
                                  <FormControl>
                                      <SelectTrigger><SelectValue placeholder="Seleccione un Rol IAM" /></SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                      {roles.map((role) => (
                                      <SelectItem key={role.id} value={role.id}>{role.name}</SelectItem>
                                      ))}
                                  </SelectContent>
                                  </Select>
                                  <FormMessage  />
                              </FormItem>
                              )}
                          />

                          <FormField
                              control={form.control}
                              name="puesto"
                              render={({ field }) => (
                              <FormItem>
                                  <FormLabel>Puesto</FormLabel>
                                  <Select 
                                    onValueChange={field.onChange}
                                    defaultValue={field.value}
                                    value={field.value || ""}
                                  >
                                  <FormControl>
                                      <SelectTrigger><SelectValue placeholder="Seleccione un puesto" /></SelectTrigger>
                                  </FormControl>
                                  <SelectContent>
                                      {PUESTO_OPTIONS.map((puesto) => (
                                        <SelectItem key={puesto} value={puesto}>{puesto}</SelectItem>
                                      ))}
                                  </SelectContent>
                                  </Select>
                                  <FormMessage  />
                              </FormItem>
                              )}
                          />
                          </div>
                           {!isEditMode && (
                             <>
                                <div className="password-options-section">
                                <FormField
                                    control={form.control}
                                    name="passwordType"
                                    render={({ field }) => (
                                        <FormItem className="space-y-3">
                                        <FormLabel >Contraseña Temporal</FormLabel>
                                        <FormControl>
                                            <RadioGroup
                                            onValueChange={field.onChange}
                                            defaultValue={field.value}
                                            className="space-y-3"
                                            >
                                            <label 
                                                className={cn(
                                                    "flex items-start space-x-3 p-4 rounded-lg border-2 cursor-pointer transition-colors",
                                                    field.value === 'auto' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                                                )}
                                                onClick={() => field.onChange('auto')}
                                            >
                                                <div className="flex items-center h-5">
                                                    <input 
                                                        type="radio" 
                                                        className="size-4 text-primary border-gray-300 focus:ring-primary"
                                                        checked={field.value === 'auto'}
                                                        onChange={() => field.onChange('auto')}
                                                    />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-sm font-medium">
                                                        Generar contraseña automáticamente
                                                    </div>
                                                    <div className="text-xs text-muted-foreground mt-1">
                                                        Se generará una contraseña segura
                                                    </div>
                                                </div>
                                            </label>
                                            
                                            <label 
                                                className={cn(
                                                    "flex items-start space-x-3 p-4 rounded-lg border-2 cursor-pointer transition-colors",
                                                    field.value === 'manual' ? 'border-primary bg-primary/5' : 'border-border hover:border-primary/50'
                                                )}
                                                onClick={() => field.onChange('manual')}
                                            >
                                                <div className="flex items-center h-5">
                                                    <input 
                                                        type="radio" 
                                                        className="size-4 text-primary border-gray-300 focus:ring-primary"
                                                        checked={field.value === 'manual'}
                                                        onChange={() => field.onChange('manual')}
                                                    />
                                                </div>
                                                <div className="flex-1">
                                                    <div className="text-sm font-medium">
                                                        Crear contraseña personalizada
                                                    </div>
                                                    <div className="text-xs text-muted-foreground mt-1">
                                                        Ingresa tu propia contraseña
                                                    </div>
                                                </div>
                                            </label>
                                            </RadioGroup>
                                        </FormControl>
                                        <FormMessage  />
                                        </FormItem>
                                    )}
                                />
                                {passwordType === 'manual' && (
                                    <FormField
                                        control={form.control}
                                        name="manualPassword"
                                        render={({ field }) => (
                                            <FormItem className="mt-4">
                                                <FormLabel className="required">Contraseña</FormLabel>
                                                <FormControl>
                                                    <Input type="text" {...field}  />
                                                </FormControl>
                                                <FormMessage  />
                                            </FormItem>
                                        )}
                                    />
                                )}
                                </div>
                             </>
                           )}
                  </div>
              </div>

              {/* Right side - Access Panel */}
              {selectedRoleId && (
                  <aside 
                    className="flex-[0_0_50%] w-1/2 border-l kt-scrollable-y ps-6 pe-6"
                  >
                      <div className="flex items-center justify-between mb-4">
                              <h3 className="text-base font-semibold">
                                  {isLocked ? 'Accesos del Rol' : 'Personalizar Accesos'}
                              </h3>
                              <Button 
                                type="button"
                                variant="outline"
                                size="sm"
                                onClick={() => setIsLocked(!isLocked)} 
                                disabled={!canWrite()}
                              >
                                  {isLocked ? 'Desbloquear' : 'Bloquear'}
                              </Button>
                          </div>
                          
                          <p className="text-sm text-muted-foreground mb-6">
                              {isLocked
                                  ? "Este usuario tendrá estos accesos según su Rol IAM. Haga clic en el candado para agregar o quitar accesos específicos."
                                  : "Está agregando/quitando excepciones de accesos. Los cambios solo aplican a este usuario."
                              }
                          </p>
                          <div className="space-y-6">
                              {(() => {
                                  let renderedIndex = 0;
                                  return categories.map((category) => {
                                      const categoryAccesses = accesses.filter(a => a.categoryId === category.id);
                                      if (categoryAccesses.length === 0) return null;

                                      const isSystemCategory = category.name === 'AccessMatrix';
                                      const currentIndex = renderedIndex;
                                      renderedIndex++;
                                      
                                      if (isSystemCategory) {
                                           return (
                                              <div 
                                                key={category.id} 
                                                className={cn("pb-0", currentIndex !== 0 && "border-t pt-6")}
                                              >
                                              <h4 className="text-sm font-medium mb-4">{category.name}</h4>
                                               <RadioGroup
                                                  value={systemAccesses.find(sa => selectedAccessIds.has(sa.id))?.id || ''}
                                                  onValueChange={(accessId) => handleAccessChange(accessId, true)}
                                                  disabled={isSystemRoleSelectionDisabled}
                                                  className="space-y-3"
                                              >
                                                  {categoryAccesses.map(access => (
                                                      <div key={access.id} className="flex items-center space-x-3">
                                                          <RadioGroupItem value={access.id} id={`access-radio-${access.id}`} />
                                                          <label
                                                              htmlFor={`access-radio-${access.id}`}
                                                              className={cn("text-sm cursor-pointer", isSystemRoleSelectionDisabled && "cursor-not-allowed opacity-70")}
                                                          >
                                                              {access.name}
                                                          </label>
                                                      </div>
                                                  ))}
                                              </RadioGroup>
                                               {!isSuperAdmin() && <p className="text-xs text-muted-foreground mt-3">Solo un SuperAdmin puede cambiar el rol de sistema.</p>}
                                          </div>
                                      );
                                  }
                                  
                                  return (
                                      <div key={category.id} className={cn(currentIndex !== 0 && "border-t pt-6")}>
                                          <h4 className="text-sm font-medium mb-4">{category.name}</h4>
                                          <div className="space-y-3">
                                          {categoryAccesses.map(access => {
                                              const isAssigned = selectedAccessIds.has(access.id);
                                              const selectedRole = roles.find(r => r.id === selectedRoleId);
                                              const isFromRole = selectedRole?.accessIds?.includes(access.id) || false;
                                              const isException = isAssigned !== isFromRole;
                                              
                                              return (
                                              <div key={access.id} className="flex items-start space-x-3">
                                                  <CheckboxForm
                                                      id={`access-check-${access.id}`}
                                                      checked={isAssigned}
                                                      disabled={isLocked}
                                                      onCheckedChange={(checked) => handleAccessChange(access.id, !!checked)}
                                                      className="mt-0.5"
                                                  />
                                                  <div className="flex-1">
                                                      <label
                                                          htmlFor={`access-check-${access.id}`}
                                                          className={cn(
                                                              "text-sm cursor-pointer block",
                                                              isException && "font-semibold text-orange-600",
                                                              isLocked && "cursor-default"
                                                          )}
                                                      >
                                                          {access.name}
                                                          {isException && !isLocked && <span className="text-xs ml-2">(Excepción)</span>}
                                                      </label>
                                                  </div>
                                              </div>
                                          );
                                          })}
                                          </div>
                                      </div>
                                  );
                              });
                          })()}
                          </div>
                  </aside>
              )}
          </DialogBody>
          </form>
          </Form>
          
          <DialogFooter>
              <Button 
                variant="outline"
                onClick={() => setIsOpen(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button 
                onClick={form.handleSubmit(onSubmit)} 
                disabled={isSubmitting || !canManageUsers()}
              >
                {isSubmitting ? (isEditMode ? 'Actualizando...' : 'Creando...') : (isEditMode ? 'Guardar Cambios' : 'Crear Usuario')}
              </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <AlertDialog open={showPasswordDialog} onOpenChange={setShowPasswordDialog}>
        <AlertDialogContent className="sm:max-w-[600px]">
            <AlertDialogHeader>
                <AlertDialogTitle>Contraseñas Temporales del Usuario</AlertDialogTitle>
                <AlertDialogDescription>
                    Se ha {userToEdit ? 'asignado nueva' : 'creado'} el usuario para <span className='font-semibold text-foreground'>{generatedPasswordInfo.email}</span>. Estas son las contraseñas temporales para cada sistema. El usuario debe cambiarlas en su próximo login.
                </AlertDialogDescription>
            </AlertDialogHeader>
            
            {/* Multiple password display */}
            <div className="space-y-4 max-h-[400px] overflow-y-auto">
                {generatedPasswordInfo.systemPasswords && generatedPasswordInfo.systemPasswords.length > 0 ? (
                    generatedPasswordInfo.systemPasswords.map((systemPassword) => (
                        <div key={systemPassword.systemId} className="border rounded-lg p-4 space-y-2">
                            <p className="text-sm font-medium text-foreground">{systemPassword.systemName}</p>
                            <div className="p-3 bg-muted rounded-md text-center">
                                <p className="text-lg font-mono tracking-widest text-primary break-all">{systemPassword.password}</p>
                            </div>
                        </div>
                    ))
                ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">No hay contraseñas para mostrar</p>
                )}
            </div>
            
            <AlertDialogFooter>
              <AlertDialogAction 
                onClick={() => {
                  setShowPasswordDialog(false);
                  setGeneratedPasswordInfo({ email: '', systemPasswords: [] });
                }}
              >
                Entendido
              </AlertDialogAction>
            </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
