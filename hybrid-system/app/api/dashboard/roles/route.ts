import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase-admin';
import { withCache } from '@/app/lib/cache';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Cache for 5 minutes to reduce Firestore reads
    const roles = await withCache('dashboard-roles', async () => {
      const snapshot = await db.collection('roles').limit(100).get();
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    }, 300); // 5 minute cache

    return NextResponse.json(roles);
  } catch (error) {
    console.error('Dashboard roles error:', error);
    return NextResponse.json({ error: 'Failed to fetch roles' }, { status: 500 });
  }
}
