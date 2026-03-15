'use client';

import { useState, useEffect } from 'react';
import { useAuthContext } from '@/src/context/auth-context';
import { SquarePen, Shield } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { useFirestore } from '@/src/firebase/provider';
import { SetupMFADialog } from '@/app/components/mfa/setup-mfa-dialog';

interface UserData {
  firstName: string;
  lastName: string;
  email: string;
  roleId: string;
  roleName?: string;
  systemRole: string;
  isActive: boolean;
  dateOfBirth?: string;
  gender?: string;
  mfaEnabled?: boolean;
}

const PersonalInfo = () => {
  const { user } = useAuthContext();
  const firestore = useFirestore();
  const [userData, setUserData] = useState<UserData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showMFADialog, setShowMFADialog] = useState(false);
  const [isEditingGender, setIsEditingGender] = useState(false);
  const [isEditingBirthday, setIsEditingBirthday] = useState(false);
  const [editGender, setEditGender] = useState('');
  const [editBirthday, setEditBirthday] = useState('');
  const [mfaHovered, setMfaHovered] = useState(false);

  useEffect(() => {
    const loadUserData = async () => {
      if (!user?.uid || !firestore) return;

      try {
        const userDocRef = doc(firestore, 'users', user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
          const data = userDoc.data();
          
          // Get role name if roleId exists
          let roleName = data.roleId || 'N/A';
          if (data.roleId) {
            const roleDoc = await getDoc(doc(firestore, 'roles', data.roleId));
            if (roleDoc.exists()) {
              roleName = roleDoc.data().name;
            }
          }

          setUserData({
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            email: data.email || '',
            roleId: data.roleId || '',
            roleName,
            systemRole: data.systemRole || 'user',
            isActive: data.isActive ?? true,
            dateOfBirth: data.dateOfBirth || '',
            gender: data.gender || '',
            mfaEnabled: data.mfaEnabled || false,
          });

          setEditGender(data.gender || '');
          setEditBirthday(data.dateOfBirth || '');
          
          console.log('MFA Status from Firestore:', data.mfaEnabled);
        }
      } catch (error) {
        console.error('Error loading user data:', error);
      } finally {
        setLoading(false);
      }
    };

    loadUserData();
  }, [user?.uid, firestore]);

  const handleSaveGender = async () => {
    if (!user?.uid || !firestore) return;

    try {
      const userDocRef = doc(firestore, 'users', user.uid);
      await updateDoc(userDocRef, { gender: editGender });
      setUserData(prev => prev ? { ...prev, gender: editGender } : null);
      setIsEditingGender(false);
    } catch (error) {
      console.error('Error updating gender:', error);
    }
  };

  const handleSaveBirthday = async () => {
    if (!user?.uid || !firestore) return;

    try {
      const userDocRef = doc(firestore, 'users', user.uid);
      await updateDoc(userDocRef, { dateOfBirth: editBirthday });
      setUserData(prev => prev ? { ...prev, dateOfBirth: editBirthday } : null);
      setIsEditingBirthday(false);
    } catch (error) {
      console.error('Error updating birthday:', error);
    }
  };

  const handleMFASuccess = () => {
    setShowMFADialog(false);
    if (userData) {
      setUserData({ ...userData, mfaEnabled: true });
    }
  };

  const getInitials = (firstName?: string, lastName?: string) => {
    if (!firstName || !lastName) return 'U';
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'No especificado';
    const date = new Date(dateString);
    return date.toLocaleDateString('es-PE', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  if (loading) {
    return (
      <Card className="min-w-full">
        <CardHeader>
          <CardTitle>Información Personal</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Cargando...</p>
        </CardContent>
      </Card>
    );
  }

  if (!userData) {
    return (
      <Card className="min-w-full">
        <CardHeader>
          <CardTitle>Información Personal</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No se pudo cargar la información</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      <Card className="min-w-full">
        <CardHeader>
          <CardTitle>Información Personal</CardTitle>
        </CardHeader>
        <CardContent className="kt-scrollable-x-auto pb-3 p-0">
          <Table className="align-middle text-sm text-muted-foreground">
            <TableBody>
              <TableRow>
                <TableCell className="py-3 min-w-28 text-secondary-foreground font-normal">
                  Avatar
                </TableCell>
                <TableCell className="py-3 text-gray700 font-normal min-w-32 text-sm">
                 
                </TableCell>
                <TableCell className="py-3 text-center">
                  <div className="flex justify-center items-center">
                    <Avatar className="h-12 w-12">
                      <AvatarFallback className="bg-primary text-primary-foreground text-lg">
                        {getInitials(userData.firstName, userData.lastName)}
                      </AvatarFallback>
                    </Avatar>
                  </div>
                </TableCell>
              </TableRow>

              <TableRow>
                <TableCell className="py-3 text-secondary-foreground font-normal">
                  Nombre completo
                </TableCell>
                <TableCell className="py-3 text-foreground font-normal text-sm" colSpan={2}>
                  {userData.firstName} {userData.lastName}
                </TableCell>
              </TableRow>

              <TableRow>
                <TableCell className="py-3 text-secondary-foreground font-normal">
                  Correo
                </TableCell>
                <TableCell className="py-3 text-foreground font-normal text-sm" colSpan={2}>
                  {userData.email}
                </TableCell>
              </TableRow>

              <TableRow>
                <TableCell className="py-3 text-secondary-foreground font-normal">
                  Puesto
                </TableCell>
                <TableCell className="py-3 text-foreground font-normal text-sm" colSpan={2}>
                  {userData.roleName}
                </TableCell>
              </TableRow>

              <TableRow>
                <TableCell className="py-3 text-secondary-foreground font-normal">
                  Rol Sistema
                </TableCell>
                <TableCell className="py-3 text-foreground font-normal text-sm capitalize" colSpan={2}>
                  {userData.systemRole}
                </TableCell>
              </TableRow>

              <TableRow>
                <TableCell className="py-3 text-secondary-foreground font-normal">
                  Estado
                </TableCell>
                <TableCell className="py-3 text-foreground font-normal" colSpan={2}>
                  <Badge 
                    size="md" 
                    variant={userData.isActive ? "success" : "secondary"} 
                    appearance="light"
                  >
                    {userData.isActive ? 'Activo' : 'Inactivo'}
                  </Badge>
                </TableCell>
              </TableRow>

              <TableRow>
                <TableCell className="py-3 text-secondary-foreground font-normal">
                  Fecha Nacimiento
                </TableCell>
                <TableCell className="py-3 text-foreground font-normal text-sm">
                  {isEditingBirthday ? (
                    <Input
                      type="date"
                      value={editBirthday}
                      onChange={(e) => setEditBirthday(e.target.value)}
                      className="max-w-xs"
                    />
                  ) : (
                    formatDate(userData.dateOfBirth)
                  )}
                </TableCell>
                <TableCell className="py-3 text-center">
                  {isEditingBirthday ? (
                    <div className="flex gap-1 justify-center">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={handleSaveBirthday}
                      >
                        Guardar
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          setIsEditingBirthday(false);
                          setEditBirthday(userData.dateOfBirth || '');
                        }}
                      >
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <Button 
                      variant="ghost" 
                      mode="icon"
                      onClick={() => setIsEditingBirthday(true)}
                    >
                      <SquarePen size={16} className="text-blue-500" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>

              <TableRow>
                <TableCell className="py-3 text-secondary-foreground font-normal">
                  Genero
                </TableCell>
                <TableCell className="py-3 text-foreground font-normal text-sm">
                  {isEditingGender ? (
                    <Select value={editGender} onValueChange={setEditGender}>
                      <SelectTrigger className="max-w-xs">
                        <SelectValue placeholder="Seleccionar" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Masculino">Masculino</SelectItem>
                        <SelectItem value="Femenino">Femenino</SelectItem>
                        <SelectItem value="Otro">Otro</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    userData.gender || 'No especificado'
                  )}
                </TableCell>
                <TableCell className="py-3 text-center">
                  {isEditingGender ? (
                    <div className="flex gap-1 justify-center">
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={handleSaveGender}
                      >
                        Guardar
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={() => {
                          setIsEditingGender(false);
                          setEditGender(userData.gender || '');
                        }}
                      >
                        Cancelar
                      </Button>
                    </div>
                  ) : (
                    <Button 
                      variant="ghost" 
                      mode="icon"
                      onClick={() => setIsEditingGender(true)}
                    >
                      <SquarePen size={16} className="text-blue-500" />
                    </Button>
                  )}
                </TableCell>
              </TableRow>

              <TableRow>
                <TableCell className="py-3 text-secondary-foreground font-normal">
                  Autentificador MFA
                </TableCell>
                <TableCell className="py-3 text-foreground font-normal" colSpan={2}>
                  {userData?.mfaEnabled ? (
                    <Badge 
                      size="md" 
                      variant="default" 
                      className="bg-green-600"
                    >
                      <Shield className="h-3 w-3 mr-1" />
                      Activado
                    </Badge>
                  ) : (
                    <Badge 
                      size="md" 
                      variant="secondary"
                      className="cursor-pointer hover:bg-primary hover:text-primary-foreground transition-colors"
                      onMouseEnter={() => setMfaHovered(true)}
                      onMouseLeave={() => setMfaHovered(false)}
                      onClick={() => setShowMFADialog(true)}
                    >
                      {mfaHovered ? 'Activar' : 'Desactivado'}
                    </Badge>
                  )}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {user?.uid && (
        <SetupMFADialog
          open={showMFADialog}
          onOpenChange={setShowMFADialog}
          userId={user.uid}
          onSuccess={handleMFASuccess}
        />
      )}
    </>
  );
};

export { PersonalInfo };
