import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase-admin';
import { withCache } from '@/app/lib/cache';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Cache for 5 minutes to reduce Firestore reads
    const systems = await withCache('dashboard-systems', async () => {
      const snapshot = await db.collection('categories').limit(100).get();
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    }, 300); // 5 minute cache

    return NextResponse.json(systems);
  } catch (error) {
    console.error('Dashboard systems error:', error);
    return NextResponse.json({ error: 'Failed to fetch systems' }, { status: 500 });
  }
}
