/**
 * API Route para inicializar datos de prueba en Firestore
 * Categorías y Accesos para testing
 */

import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase-admin';

export async function POST() {
  try {
    const batch = db.batch();

    // Categorías (Sistemas Externos)
    const categories = [
      {
        id: 'cortex-xdr',
        name: 'Cortex XDR',
        description: 'Palo Alto Cortex XDR - Extended Detection and Response',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        id: 'datalakes',
        name: 'DataLakes',
        description: 'Palo Alto DataLakes - Log Management',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        id: 'qualys',
        name: 'Qualys',
        description: 'Qualys Vulnerability Management',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        id: 'crm-finance',
        name: 'CRM Finance',
        description: 'Sistema CRM y Finanzas',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        id: 'calendar-events',
        name: 'Calendar Events',
        description: 'Gestor de Eventos y Calendario',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
    ];

    // Crear categorías
    for (const category of categories) {
      const docRef = db.collection('categories').doc(category.id);
      batch.set(docRef, category);
    }

    // Accesos individuales
    const accesses = [
      // Cortex XDR
      {
        name: 'Ver Incidentes',
        description: 'Visualizar incidentes de seguridad',
        categoryId: 'cortex-xdr',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        name: 'Gestionar Incidentes',
        description: 'Crear, editar y eliminar incidentes',
        categoryId: 'cortex-xdr',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        name: 'Ver Alertas',
        description: 'Visualizar alertas de seguridad',
        categoryId: 'cortex-xdr',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      
      // DataLakes
      {
        name: 'Ver Logs',
        description: 'Acceso a visualización de logs',
        categoryId: 'datalakes',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        name: 'Consultar Logs',
        description: 'Ejecutar consultas sobre logs',
        categoryId: 'datalakes',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        name: 'Exportar Logs',
        description: 'Exportar resultados de consultas',
        categoryId: 'datalakes',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      
      // Qualys
      {
        name: 'Ver Vulnerabilidades',
        description: 'Visualizar vulnerabilidades detectadas',
        categoryId: 'qualys',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        name: 'Ejecutar Escaneos',
        description: 'Lanzar escaneos de vulnerabilidades',
        categoryId: 'qualys',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        name: 'Gestionar Reportes',
        description: 'Crear y administrar reportes',
        categoryId: 'qualys',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      
      // CRM Finance
      {
        name: 'Ver Clientes',
        description: 'Visualizar información de clientes',
        categoryId: 'crm-finance',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        name: 'Gestionar Clientes',
        description: 'Crear, editar y eliminar clientes',
        categoryId: 'crm-finance',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        name: 'Ver Finanzas',
        description: 'Acceso a información financiera',
        categoryId: 'crm-finance',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      
      // Calendar Events
      {
        name: 'Ver Eventos',
        description: 'Visualizar eventos del calendario',
        categoryId: 'calendar-events',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        name: 'Crear Eventos',
        description: 'Crear nuevos eventos',
        categoryId: 'calendar-events',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
      {
        name: 'Gestionar Eventos',
        description: 'Editar y eliminar eventos',
        categoryId: 'calendar-events',
        createdAt: new Date().toISOString(),
        createdBy: 'system',
      },
    ];

    // Crear accesos (sin batch para generar IDs automáticos)
    for (const access of accesses) {
      await db.collection('accesses').add(access);
    }

    // Commit batch para categorías
    await batch.commit();

    return NextResponse.json({
      success: true,
      message: 'Datos de prueba creados exitosamente',
      data: {
        categoriesCreated: categories.length,
        accessesCreated: accesses.length,
      },
    });
  } catch (error) {
    console.error('Error al inicializar datos:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Error al crear datos de prueba',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
