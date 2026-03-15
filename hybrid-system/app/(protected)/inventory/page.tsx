'use client';

import { useMemo } from 'react';
import { useCollection, useFirestore } from '@/src/firebase';
import { collection } from 'firebase/firestore';
import type { User, Role, Access, Category } from '@/app/lib/definitions';
import { InventoryList } from '@/components/management/inventory-list';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuthContext } from '@/src/context/auth-context';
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

function InventoryContent({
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
  return (
    <>
      <Container>
        <Toolbar>
          <ToolbarHeading>
            <ToolbarTitle>Inventario de Accesos</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/">Inicio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Inventario</BreadcrumbPage>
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
          <InventoryList 
            users={users} 
            roles={roles} 
            accesses={accesses} 
            categories={categories}
            isLoading={false}
          />
        )}
      </Container>
    </>
  );
}

export default function InventoryPage() {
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
    <InventoryContent
      users={users || []}
      roles={roles || []}
      accesses={accesses || []}
      categories={categories || []}
      isLoading={isLoading}
    />
  );
}
