import { NextResponse } from 'next/server';
import { db } from '@/lib/firebase-admin';

export async function GET() {
  try {
    console.log('🔍 [API] Testing Firestore connection...');
    console.log('🔍 [API] db object:', typeof db);
    
    // Test 1: Get systems collection
    const systemsSnapshot = await db.collection('systems').limit(5).get();
    console.log('🔍 [API] systems docs count:', systemsSnapshot.docs.length);
    
    const systems = systemsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    console.log('✅ [API] systems data:', systems);
    
    // Test 2: Get accesses collection
    const accessesSnapshot = await db.collection('accesses').limit(5).get();
    console.log('🔍 [API] accesses docs count:', accessesSnapshot.docs.length);
    
    const accesses = accessesSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    console.log('✅ [API] accesses data:', accesses);
    
    return NextResponse.json({
      success: true,
      systemsCount: systemsSnapshot.docs.length,
      accessesCount: accessesSnapshot.docs.length,
      systems,
      accesses
    });
    
  } catch (error) {
    console.error('❌ [API] Error:', error);
    console.error('❌ [API] Error message:', error instanceof Error ? error.message : String(error));
    console.error('❌ [API] Error stack:', error instanceof Error ? error.stack : 'no stack');
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined
    }, { status: 500 });
  }
}
