/**
 * API para depurar datos de Firestore
 */

import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase-admin';

export async function GET() {
  try {
    const [categoriesSnapshot, accessesSnapshot] = await Promise.all([
      db.collection('categories').limit(100).get(),
      db.collection('accesses').limit(100).get(),
    ]);

    const categories = categoriesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    const accesses = accessesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data(),
    }));

    return NextResponse.json({
      success: true,
      data: {
        categories: {
          count: categories.length,
          items: categories,
        },
        accesses: {
          count: accesses.length,
          items: accesses,
        },
      },
    });
  } catch (error) {
    console.error('Error al consultar Firestore:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
