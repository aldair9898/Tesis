/**
 * Server Actions para Gestión de Accesos
 * Manejo de Categorías (Sistemas Externos) y Accesos Individuales
 */

'use server';

import { revalidatePath } from 'next/cache';
import { db } from '@/lib/firebase-admin';

// ======================== INTERFACES ========================

export interface Category {
  id: string;
  name: string;
  description?: string;
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
  updatedBy?: string;
}

export interface Access {
  id: string;
  name: string;
  description?: string;
  categoryId: string; // ID de la categoría a la que pertenece
  categoryName?: string; // Nombre de la categoría (para display)
  createdAt: string;
  createdBy: string;
  updatedAt?: string;
  updatedBy?: string;
}

interface ActionResult<T = void> {
  success: boolean;
  message?: string;
  error?: string;
  data?: T;
}

// ======================== CATEGORÍAS (SISTEMAS EXTERNOS) ========================

/**
 * Obtener todas las categorías (sistemas)
 */
export async function getCategories(): Promise<ActionResult<Category[]>> {
  try {
    console.log('🔍 [SERVER] getCategories - Iniciando...');
    
    // Usar datos reales de Firestore
    const USE_MOCK_DATA = false;
    
    if (USE_MOCK_DATA) {
      console.log('⚠️ [SERVER] Usando datos MOCK (Firestore quota exceeded)');
      const mockCategories: Category[] = [
        {
          id: 'accessmatrix',
          name: 'Access Matrix',
          description: 'Sistema central de gestión de accesos y permisos',
          createdAt: '2025-12-08T17:44:37.312Z',
          createdBy: 'system'
        },
        {
          id: 'cortex-xdr',
          name: 'Cortex XDR',
          description: 'Sistema de detección y respuesta extendida',
          createdAt: '2025-12-08T17:44:37.312Z',
          createdBy: 'system'
        },
        {
          id: 'qualys',
          name: 'Qualys',
          description: 'Plataforma de seguridad y cumplimiento',
          createdAt: '2025-12-08T17:44:37.312Z',
          createdBy: 'system'
        }
      ];
      
      console.log('✅ [SERVER] Mock categories:', mockCategories.length);
      return { success: true, data: mockCategories };
    }
    
    // Código real de Firestore (cuando no haya quota exceeded)
    const snapshot = await db.collection('categories').get();
    console.log('🔍 [SERVER] snapshot.docs.length:', snapshot.docs.length);
    
    const categories: Category[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      name: doc.data().name || '',
      description: doc.data().description || '',
      createdAt: doc.data().createdAt || new Date().toISOString(),
      createdBy: doc.data().createdBy || 'system',
      ...doc.data(),
    })) as Category[];

    categories.sort((a, b) => a.name.localeCompare(b.name));
    console.log('✅ [SERVER] getCategories SUCCESS');
    
    return { success: true, data: categories };
  } catch (error) {
    console.error('❌ [SERVER] Error al obtener categorías:', error);
    console.error('❌ [SERVER] Error message:', error instanceof Error ? error.message : String(error));
    return {
      success: false,
      error: 'Error al obtener las categorías',
      data: [],
    };
  }
}

/**
 * Crear nueva categoría
 */
export async function createCategory(
  data: {
    name: string;
    description?: string;
    createdBy: string;
  }
): Promise<ActionResult<string>> {
  try {
    // Validar nombre único
    const existingSnapshot = await db
      .collection('categories')
      .where('name', '==', data.name)
      .limit(1)
      .get();

    if (!existingSnapshot.empty) {
      return {
        success: false,
        error: `Ya existe una categoría con el nombre "${data.name}"`,
      };
    }

    // Crear categoría
    const docRef = await db.collection('categories').add({
      name: data.name,
      description: data.description || '',
      createdAt: new Date().toISOString(),
      createdBy: data.createdBy,
    });

    revalidatePath('/access/management');
    
    return {
      success: true,
      message: `Categoría "${data.name}" creada exitosamente`,
      data: docRef.id,
    };
  } catch (error) {
    console.error('Error al crear categoría:', error);
    return {
      success: false,
      error: 'Error al crear la categoría',
    };
  }
}

/**
 * Actualizar categoría existente
 */
export async function updateCategory(
  categoryId: string,
  data: {
    name: string;
    description?: string;
    updatedBy: string;
  }
): Promise<ActionResult> {
  try {
    // Verificar que la categoría existe
    const categoryDoc = await db.collection('categories').doc(categoryId).get();
    
    if (!categoryDoc.exists) {
      return {
        success: false,
        error: 'La categoría no existe',
      };
    }

    // Verificar nombre único (excepto la misma categoría)
    const existingSnapshot = await db
      .collection('categories')
      .where('name', '==', data.name)
      .limit(2)
      .get();

    const duplicates = existingSnapshot.docs.filter(doc => doc.id !== categoryId);
    
    if (duplicates.length > 0) {
      return {
        success: false,
        error: `Ya existe otra categoría con el nombre "${data.name}"`,
      };
    }

    // Actualizar categoría
    await db.collection('categories').doc(categoryId).update({
      name: data.name,
      description: data.description || '',
      updatedAt: new Date().toISOString(),
      updatedBy: data.updatedBy,
    });

    revalidatePath('/access/management');
    
    return {
      success: true,
      message: `Categoría actualizada exitosamente`,
    };
  } catch (error) {
    console.error('Error al actualizar categoría:', error);
    return {
      success: false,
      error: 'Error al actualizar la categoría',
    };
  }
}

/**
 * Eliminar categoría
 */
export async function deleteCategory(
  categoryId: string
): Promise<ActionResult> {
  try {
    // Obtener todos los accesos asociados
    const accessesSnapshot = await db
      .collection('accesses')
      .where('categoryId', '==', categoryId)
      .get();

    // Eliminar todos los accesos asociados en primer lugar
    if (!accessesSnapshot.empty) {
      const batch = db.batch();
      accessesSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      await batch.commit();
    }

    // Luego eliminar la categoría
    await db.collection('categories').doc(categoryId).delete();

    revalidatePath('/access/management');
    
    return {
      success: true,
      message: `Categoría eliminada exitosamente${accessesSnapshot.docs.length > 0 ? ` (y ${accessesSnapshot.docs.length} accesos asociados)` : ''}`,
    };
  } catch (error) {
    console.error('Error al eliminar categoría:', error);
    return {
      success: false,
      error: 'Error al eliminar la categoría',
    };
  }
}

// ======================== ACCESOS INDIVIDUALES ========================

/**
 * Obtener todos los accesos
 */
export async function getAccesses(): Promise<ActionResult<Access[]>> {
  try {
    console.log('🔍 [SERVER] getAccesses - Iniciando...');
    
    // Sin orderBy para evitar necesidad de índice
    const snapshot = await db.collection('accesses').get();
    
    console.log('🔍 [SERVER] accesses snapshot.docs.length:', snapshot.docs.length);
    
    const accesses: Access[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Access[];

    console.log('🔍 [SERVER] accesses mapped:', accesses.length);

    // Obtener nombres de categorías
    const categoryIdsSet = new Set(accesses.map(a => a.categoryId));
    const categoryIds = Array.from(categoryIdsSet);
    const categoryMap = new Map<string, string>();

    console.log('🔍 [SERVER] categoryIds to fetch:', categoryIds);

    for (const categoryId of categoryIds) {
      const categoryDoc = await db.collection('categories').doc(categoryId).get();
      if (categoryDoc.exists) {
        categoryMap.set(categoryId, categoryDoc.data()?.name || 'Sin categoría');
      }
    }

    // Agregar nombre de categoría a cada acceso y ordenar en memoria
    const accessesWithCategory = accesses.map(access => ({
      ...access,
      categoryName: categoryMap.get(access.categoryId) || 'Sin categoría',
    }));

    console.log('🔍 [SERVER] accessesWithCategory:', accessesWithCategory.length);

    accessesWithCategory.sort((a, b) => a.name.localeCompare(b.name));

    console.log('✅ [SERVER] getAccesses SUCCESS');
    return {
      success: true,
      data: accessesWithCategory,
    };
  } catch (error) {
    console.error('❌ [SERVER] Error al obtener accesos:', error);
    console.error('❌ [SERVER] Error stack:', error instanceof Error ? error.stack : 'no stack');
    console.error('❌ [SERVER] Error message:', error instanceof Error ? error.message : String(error));
    return {
      success: false,
      error: 'Error al obtener los accesos',
      data: [],
    };
  }
}

/**
 * Obtener accesos de una categoría específica
 */
export async function getAccessesByCategory(categoryId: string): Promise<ActionResult<Access[]>> {
  try {
    const snapshot = await db
      .collection('accesses')
      .where('categoryId', '==', categoryId)
      .get();
    
    const accesses: Access[] = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    })) as Access[];

    // Ordenar en memoria
    accesses.sort((a, b) => a.name.localeCompare(b.name));

    return {
      success: true,
      data: accesses,
    };
  } catch (error) {
    console.error('Error al obtener accesos:', error);
    return {
      success: false,
      error: 'Error al obtener los accesos',
      data: [],
    };
  }
}

/**
 * Crear nuevo acceso
 */
export async function createAccess(
  data: {
    name: string;
    description?: string;
    categoryId: string;
    createdBy: string;
  }
): Promise<ActionResult<string>> {
  try {
    // Verificar que la categoría existe
    const categoryDoc = await db.collection('categories').doc(data.categoryId).get();
    
    if (!categoryDoc.exists) {
      return {
        success: false,
        error: 'La categoría seleccionada no existe',
      };
    }

    // Validar nombre único dentro de la categoría
    const existingSnapshot = await db
      .collection('accesses')
      .where('categoryId', '==', data.categoryId)
      .where('name', '==', data.name)
      .limit(1)
      .get();

    if (!existingSnapshot.empty) {
      return {
        success: false,
        error: `Ya existe un acceso con el nombre "${data.name}" en esta categoría`,
      };
    }

    // Crear acceso
    const docRef = await db.collection('accesses').add({
      name: data.name,
      description: data.description || '',
      categoryId: data.categoryId,
      createdAt: new Date().toISOString(),
      createdBy: data.createdBy,
    });

    revalidatePath('/access/management');
    
    return {
      success: true,
      message: `Acceso "${data.name}" creado exitosamente`,
      data: docRef.id,
    };
  } catch (error) {
    console.error('Error al crear acceso:', error);
    return {
      success: false,
      error: 'Error al crear el acceso',
    };
  }
}

/**
 * Actualizar acceso existente
 */
export async function updateAccess(
  accessId: string,
  data: {
    name: string;
    description?: string;
    categoryId?: string;
    updatedBy: string;
  }
): Promise<ActionResult> {
  try {
    // Verificar que el acceso existe
    const accessDoc = await db.collection('accesses').doc(accessId).get();
    
    if (!accessDoc.exists) {
      return {
        success: false,
        error: 'El acceso no existe',
      };
    }

    const currentData = accessDoc.data();
    const targetCategoryId = data.categoryId || currentData?.categoryId;

    // Verificar nombre único en la categoría
    const existingSnapshot = await db
      .collection('accesses')
      .where('categoryId', '==', targetCategoryId)
      .where('name', '==', data.name)
      .limit(2)
      .get();

    const duplicates = existingSnapshot.docs.filter(doc => doc.id !== accessId);
    
    if (duplicates.length > 0) {
      return {
        success: false,
        error: `Ya existe otro acceso con el nombre "${data.name}" en esta categoría`,
      };
    }

    // Actualizar acceso
    const updateData: any = {
      name: data.name,
      description: data.description || '',
      updatedAt: new Date().toISOString(),
      updatedBy: data.updatedBy,
    };

    if (data.categoryId) {
      updateData.categoryId = data.categoryId;
    }

    await db.collection('accesses').doc(accessId).update(updateData);

    revalidatePath('/access/management');
    
    return {
      success: true,
      message: 'Acceso actualizado exitosamente',
    };
  } catch (error) {
    console.error('Error al actualizar acceso:', error);
    return {
      success: false,
      error: 'Error al actualizar el acceso',
    };
  }
}

/**
 * Eliminar acceso
 */
export async function deleteAccess(
  accessId: string
): Promise<ActionResult> {
  try {
    // Aquí podrías agregar validación para verificar si el acceso está siendo usado
    // en roles o perfiles antes de eliminarlo

    await db.collection('accesses').doc(accessId).delete();

    revalidatePath('/access/management');
    
    return {
      success: true,
      message: 'Acceso eliminado exitosamente',
    };
  } catch (error) {
    console.error('Error al eliminar acceso:', error);
    return {
      success: false,
      error: 'Error al eliminar el acceso',
    };
  }
}

/**
 * Obtener estadísticas
 */
export async function getAccessManagementStats(): Promise<ActionResult<{
  totalCategories: number;
  totalAccesses: number;
  accessesByCategory: { [key: string]: number };
}>> {
  try {
    const [categoriesSnapshot, accessesSnapshot] = await Promise.all([
      db.collection('categories').get(),
      db.collection('accesses').get(),
    ]);

    const categories = categoriesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    const accesses = accessesSnapshot.docs.map(doc => doc.data());

    // Contar accesos por categoría
    const accessesByCategory: { [key: string]: number } = {};
    
    categories.forEach(cat => {
      accessesByCategory[cat.id] = accesses.filter(acc => acc.categoryId === cat.id).length;
    });

    return {
      success: true,
      data: {
        totalCategories: categories.length,
        totalAccesses: accesses.length,
        accessesByCategory,
      },
    };
  } catch (error) {
    console.error('Error al obtener estadísticas:', error);
    return {
      success: false,
      error: 'Error al obtener estadísticas',
      data: {
        totalCategories: 0,
        totalAccesses: 0,
        accessesByCategory: {},
      },
    };
  }
}

/**
 * FUNCIÓN TEMPORAL: Generar accesos estándar (A, R, RW, X) para todos los sistemas
 * Esta función es SOLO PARA DESARROLLO y debe ser eliminada después del primer uso
 * 
 * Crea automáticamente 4 accesos por cada sistema:
 * - A: Administrador
 * - R: Lectura
 * - RW: Lectura / Escritura
 * - X: Sin acceso
 */
export async function generateStandardAccessesForAllSystems(createdBy: string): Promise<ActionResult<{
  created: number;
  skipped: number;
  total: number;
  details: Array<{ category: string; accesses: string[] }>;
}>> {
  try {
    console.log('🔧 Iniciando generación de accesos estándar...');

    // Obtener todas las categorías (sistemas)
    const categoriesSnapshot = await db.collection('categories').get();
    const categories = categoriesSnapshot.docs.map(doc => ({
      id: doc.id,
      name: doc.data().name,
    }));

    if (categories.length === 0) {
      return {
        success: false,
        error: 'No hay sistemas para generar accesos',
      };
    }

    const accessLevels = [
      { code: 'A', label: 'Administrador' },
      { code: 'R', label: 'Lectura' },
      { code: 'RW', label: 'Lectura / Escritura' },
      { code: 'X', label: 'Sin acceso' },
    ];

    let createdCount = 0;
    let skippedCount = 0;
    const details: Array<{ category: string; accesses: string[] }> = [];

    for (const category of categories) {
      const categoryAccesses: string[] = [];

      for (const level of accessLevels) {
        const accessName = `${level.code} - ${category.name}`;

        // Verificar si el acceso ya existe
        const existingSnapshot = await db
          .collection('accesses')
          .where('categoryId', '==', category.id)
          .where('name', '==', accessName)
          .limit(1)
          .get();

        if (existingSnapshot.empty) {
          // Crear el acceso
          const docRef = await db.collection('accesses').add({
            name: accessName,
            description: `${level.label} para ${category.name}`,
            categoryId: category.id,
            createdAt: new Date().toISOString(),
            createdBy,
          });

          createdCount++;
          categoryAccesses.push(`✅ ${accessName} (${docRef.id})`);
          console.log(`✅ Acceso creado: ${accessName}`);
        } else {
          skippedCount++;
          categoryAccesses.push(`⏭️ ${accessName} (ya existe)`);
          console.log(`⏭️ Acceso ya existe: ${accessName}`);
        }
      }

      details.push({
        category: category.name,
        accesses: categoryAccesses,
      });
    }

    revalidatePath('/access/management');

    console.log(`
🎉 Generación completada:
   ✅ Accesos creados: ${createdCount}
   ⏭️ Accesos saltados: ${skippedCount}
   📊 Total de sistemas: ${categories.length}
   📦 Total de accesos: ${createdCount + skippedCount}
    `);

    return {
      success: true,
      message: `Se generaron ${createdCount} accesos estándar. ${skippedCount} ya existían.`,
      data: {
        created: createdCount,
        skipped: skippedCount,
        total: createdCount + skippedCount,
        details,
      },
    };
  } catch (error) {
    console.error('❌ Error en generación de accesos:', error);
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Error al generar accesos estándar',
    };
  }
}
