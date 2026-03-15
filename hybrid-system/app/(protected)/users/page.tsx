'use client';

import { useMemo, useState } from 'react';
import { useCollection, useFirestore } from '@/src/firebase';
import { collection } from 'firebase/firestore';
import type { User, Role, Access, Category } from '@/app/lib/definitions';
import { Button } from '@/components/ui/button';
import { PlusCircle } from 'lucide-react';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthContext } from '@/src/context/auth-context';
import { useToast } from '@/hooks/use-toast';
import { exportUsersListCSV, exportUsersListExcel, exportUsersListPDF } from '@/lib/export-utils';
import { recordExport } from '@/app/actions/export-actions';
import { AddUserDialog } from '@/components/management/add-user-dialog';
import { UserList } from '@/components/management/user-list';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { Container } from '@/components/common/container';
import {
  Toolbar,
  ToolbarActions,
  ToolbarHeading,
  ToolbarTitle,
} from '@/components/common/toolbar';

function UserManagementContent({
  users,
  roles,
  accesses,
  categories,
  isLoading,
}: {
  users: User[];
  roles: Role[];
  accesses: Access[];
  categories: Category[];
  isLoading: boolean;
}) {
  const { canManageUsers, user } = useAuthContext();
  const { toast } = useToast();
  const [roleFilter, setRoleFilter] = useState('all');

  const handleExport = async (roleFilter: string, format: 'csv' | 'excel' | 'pdf') => {
    const filteredUsers = roleFilter === 'all' 
      ? users 
      : users.filter(u => u.roleId === roleFilter);
    
    if (format === 'csv') {
      exportUsersListCSV(filteredUsers, roles);
      toast({ title: 'Exportado a CSV', description: 'La lista de usuarios se ha exportado exitosamente.' });
    } else if (format === 'excel') {
      exportUsersListExcel(filteredUsers, roles);
      toast({ title: 'Exportado a Excel', description: 'La lista de usuarios se ha exportado exitosamente.' });
    } else if (format === 'pdf') {
      exportUsersListPDF(filteredUsers, roles);
      toast({ title: 'Exportado a PDF', description: 'La lista de usuarios se ha exportado exitosamente.' });
    }

    // Log export activity
    if (user) {
      const formatMap = { csv: 'CSV', excel: 'Excel', pdf: 'PDF' };
      await recordExport(user.uid, user.email || '', user.displayName || '', formatMap[format], 'Gestión de Usuarios', filteredUsers.length);
    }
  };
  
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Gestion de Usuarios</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Gestión de Usuarios</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </ToolbarHeading>
          <ToolbarActions></ToolbarActions>
        </Toolbar>
      </Container>

      <Container className="pt-0 px-0">
      {isLoading ? (
        <Card className="mx-4 lg:mx-6">
          <CardHeader>
            <Skeleton className="h-8 w-full" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
              <Skeleton className="h-12 w-full" />
            </div>
          </CardContent>
        </Card>
      ) : (
        <UserList 
          users={users} 
          roles={roles} 
          accesses={accesses} 
          categories={categories}
          roleFilter={roleFilter}
          onRoleFilterChange={setRoleFilter}
          onExport={handleExport}
          addUserButton={
            canManageUsers() ? (
              <AddUserDialog
                roles={roles}
                users={users}
                accesses={accesses}
                categories={categories}
                mode="create"
                trigger={
                  <Button>
                    <PlusCircle />
                    Agregar Usuario
                  </Button>
                }
              />
            ) : null
          }
        />
      )}
    </Container>
    </>
  );
}

export default function UserManagementPage() {
  const firestore = useFirestore();
  const { user } = useAuthContext();

  const usersQuery = useMemo(() => (firestore && user ? collection(firestore, 'users') : null), [firestore, user]);
  const rolesQuery = useMemo(() => (firestore && user ? collection(firestore, 'roles') : null), [firestore, user]);
  const accessesQuery = useMemo(() => (firestore && user ? collection(firestore, 'accesses') : null), [firestore, user]);
  const categoriesQuery = useMemo(() => (firestore && user ? collection(firestore, 'categories') : null), [firestore, user]);

  const { data: users, isLoading: usersLoading } = useCollection<User>(usersQuery);
  const { data: roles, isLoading: rolesLoading } = useCollection<Role>(rolesQuery);
  const { data: accesses, isLoading: accessesLoading } = useCollection<Access>(accessesQuery);
  const { data: categories, isLoading: categoriesLoading } = useCollection<Category>(categoriesQuery);

  const isLoading = useMemo(() => {
    return usersLoading || rolesLoading || accessesLoading || categoriesLoading;
  }, [usersLoading, rolesLoading, accessesLoading, categoriesLoading]);

  return (
    <UserManagementContent
      users={users || []}
      roles={roles || []}
      accesses={accesses || []}
      categories={categories || []}
      isLoading={isLoading}
    />
  );
}
