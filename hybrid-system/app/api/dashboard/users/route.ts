import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/firebase-admin';
import { withCache } from '@/app/lib/cache';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    // Cache for 5 minutes to reduce Firestore reads
    const users = await withCache('dashboard-users', async () => {
      const snapshot = await db.collection('users').limit(100).get();
      return snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
    }, 300); // 5 minute cache

    return NextResponse.json(users);
  } catch (error) {
    console.error('Dashboard users error:', error);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }
}
