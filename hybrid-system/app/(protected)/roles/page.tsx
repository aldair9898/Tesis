'use client';

import { useMemo } from 'react';
import { useCollection, useFirestore } from '@/src/firebase';
import { collection } from 'firebase/firestore';
import type { Role, Access, Category } from '@/app/lib/definitions';
import { RoleManager } from '@/components/management/role-manager';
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

function RolesContent({
  roles,
  accesses,
  categories,
  isLoading,
}: {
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
            <ToolbarTitle>Gestión de Roles IAM</ToolbarTitle>
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/">Home</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Roles IAM</BreadcrumbPage>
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
          <RoleManager 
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

export default function RolesPage() {
  const firestore = useFirestore();
  const { user } = useAuthContext();

  const rolesQuery = useMemo(() => (firestore && user ? collection(firestore, 'roles') : null), [firestore, user]);
  const accessesQuery = useMemo(() => (firestore && user ? collection(firestore, 'accesses') : null), [firestore, user]);
  const categoriesQuery = useMemo(() => (firestore && user ? collection(firestore, 'categories') : null), [firestore, user]);

  const { data: roles, isLoading: rolesLoading } = useCollection<Role>(rolesQuery);
  const { data: accesses, isLoading: accessesLoading } = useCollection<Access>(accessesQuery);
  const { data: categories, isLoading: categoriesLoading } = useCollection<Category>(categoriesQuery);

  const isLoading = useMemo(() => {
    return rolesLoading || accessesLoading || categoriesLoading;
  }, [rolesLoading, accessesLoading, categoriesLoading]);

  return (
    <RolesContent
      roles={roles || []}
      accesses={accesses || []}
      categories={categories || []}
      isLoading={isLoading}
    />
  );
}
