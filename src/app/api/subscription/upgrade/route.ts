import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '../../../lib/auth';
import { createOrUpdateSubscription } from '../../../lib/database-extended';
import { PLAN_LIMITS, PlanType } from '../../../lib/subscription';

export async function POST(request: NextRequest) {
  try {
    const userId = await requireAuth();
    const { plan } = await request.json();

    if (!plan || !PLAN_LIMITS[plan as PlanType]) {
      return NextResponse.json({ error: 'Invalid plan' }, { status: 400 });
    }

    // In a real app, this is where Stripe Checkout Session would be created.
    // For now, we instantly upgrade the user.
    const updatedSub = await createOrUpdateSubscription(userId, plan, 'active');

    return NextResponse.json(updatedSub);
  } catch (error: any) {
    if (error.message === 'Unauthorized') {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    console.error('Upgrade subscription error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
