import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '../../lib/auth';
import { getSubscription } from '../../lib/database-extended';

export async function GET(request: NextRequest) {
  try {
    const userId = await requireAuth();
    const subscription = await getSubscription(userId);
    return NextResponse.json(subscription);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Get subscription error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
