'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, Zap, AlertCircle, CheckCircle } from 'lucide-react';
import { useFirestore } from '@/src/firebase';
import { collection, addDoc, doc, setDoc, getDocs } from 'firebase/firestore';

export function SeedSystemsButton({ onSeedComplete }: { onSeedComplete?: () => void }) {
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [itemsCreated, setItemsCreated] = useState<number>(0);
  const firestore = useFirestore();

  const systemsData = [
    {
      id: 'docs-management',
      name: 'Gestión de Documentos',
      description: 'Sistema para gestionar, almacenar y compartir documentos',
      icon: 'FileText',
      accesses: [
        { name: 'Ver Documentos', description: 'Permiso para visualizar documentos' },
        { name: 'Crear Documentos', description: 'Permiso para crear nuevos documentos' },
        { name: 'Eliminar Documentos', description: 'Permiso para eliminar documentos' },
      ],
    },
    {
      id: 'reports-system',
      name: 'Sistema de Reportes',
      description: 'Generación y análisis de reportes empresariales',
      icon: 'BarChart3',
      accesses: [
        { name: 'Ver Reportes', description: 'Permiso para visualizar reportes' },
        { name: 'Generar Reportes', description: 'Permiso para generar nuevos reportes' },
        { name: 'Exportar Reportes', description: 'Permiso para exportar reportes' },
      ],
    },
    {
      id: 'inventory-control',
      name: 'Control de Inventario',
      description: 'Gestión y control de inventario de productos',
      icon: 'Package',
      accesses: [
        { name: 'Ver Inventario', description: 'Permiso para visualizar inventario' },
        { name: 'Modificar Stock', description: 'Permiso para modificar stock' },
        { name: 'Generar Pedidos', description: 'Permiso para generar pedidos' },
      ],
    },
    {
      id: 'calendar-events',
      name: 'Calendario de Eventos',
      description: 'Planificación y gestión de eventos y reuniones',
      icon: 'Calendar',
      accesses: [
        { name: 'Ver Calendario', description: 'Permiso para visualizar eventos' },
        { name: 'Crear Eventos', description: 'Permiso para crear nuevos eventos' },
        { name: 'Eliminar Eventos', description: 'Permiso para eliminar eventos' },
      ],
    },
    {
      id: 'tasks-manager',
      name: 'Gestor de Tareas',
      description: 'Asignación y seguimiento de tareas y proyectos',
      icon: 'CheckSquare',
      accesses: [
        { name: 'Ver Tareas', description: 'Permiso para visualizar tareas' },
        { name: 'Crear Tareas', description: 'Permiso para crear nuevas tareas' },
        { name: 'Completar Tareas', description: 'Permiso para marcar tareas como completadas' },
      ],
    },
  ];

  const handleSeed = async () => {
    setIsLoading(true);
    setError(null);
    setSuccess(false);
    setItemsCreated(0);

    try {
      if (!firestore) {
        throw new Error('Firestore no está disponible');
      }

      console.log('🌱 Iniciando seed de sistemas...');

      let totalCreated = 0;

      // Crear categorías (sistemas)
      for (const system of systemsData) {
        try {
          // Crear categoría
          console.log(`Creando categoría: ${system.id}`);
          await setDoc(doc(firestore, 'categories', system.id), {
            id: system.id,
            name: system.name,
            description: system.description,
            icon: system.icon,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
          totalCreated++;
          setItemsCreated(totalCreated);

          // Crear accesos para cada categoría
          for (const access of system.accesses) {
            console.log(`  └─ Creando acceso: ${access.name}`);
            await addDoc(collection(firestore, 'accesses'), {
              name: access.name,
              description: access.description,
              categoryId: system.id,
              createdAt: new Date().toISOString(),
            });
          }
        } catch (systemError) {
          console.error(`Error con sistema ${system.id}:`, systemError);
        }
      }

      console.log('✅ Seed completado');
      setSuccess(true);

      // Notificar al componente padre que el seed completó
      onSeedComplete?.();

      // Esperar antes de recargar
      await new Promise(resolve => setTimeout(resolve, 2000));
      window.location.reload();
    } catch (err) {
      console.error('❌ Error en seed:', err);
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setIsLoading(false);
    }
  };

  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  return (
    <Card className="border-primary/20 bg-primary/5">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Zap className="h-5 w-5 text-blue-600" />
          Generar Sistemas de Prueba
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-gray-700">
          Crea 5 sistemas mínimalistas para probar la generación de accesos masivos y el flujo de login.
        </p>
        
        {success && (
          <div className="bg-green-100 border border-green-400 text-green-700 dark:bg-green-900/20 dark:border-green-700 dark:text-green-400 px-4 py-3 rounded flex items-gap-2">
            <CheckCircle className="h-5 w-5 mt-0.5 mr-2 flex-shrink-0" />
            <div>
              <p className="font-semibold">✅ Sistemas creados correctamente</p>
              <p className="text-sm">Se crearon {itemsCreated} sistemas. Recargando página...</p>
            </div>
          </div>
        )}

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 dark:bg-red-900/20 dark:border-red-700 dark:text-red-400 px-4 py-3 rounded flex items-gap-2">
            <AlertCircle className="h-5 w-5 mt-0.5 mr-2 flex-shrink-0" />
            <div>
              <p className="font-semibold">Error</p>
              <p className="text-sm">{error}</p>
              <p className="text-xs mt-2 text-gray-600">Revisa la consola (F12) para más detalles</p>
            </div>
          </div>
        )}

        {isLoading && (
          <div className="bg-blue-100 border border-blue-400 text-blue-700 dark:bg-blue-900/20 dark:border-blue-700 dark:text-blue-400 px-4 py-3 rounded flex items-gap-2">
            <Loader2 className="h-5 w-5 animate-spin mt-0.5 mr-2 flex-shrink-0" />
            <div>
              <p className="font-semibold">Creando sistemas...</p>
              <p className="text-sm">{itemsCreated} sistemas completados</p>
            </div>
          </div>
        )}

        <Button
          onClick={handleSeed}
          disabled={isLoading || success}
          className="w-full"
          variant={success ? 'outline' : 'default'}
        >
          {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          {isLoading ? 'Creando sistemas...' : success ? '✓ Completado' : 'Generar Sistemas'}
        </Button>
      </CardContent>
    </Card>
  );
}
