import { NextResponse } from 'next/server';
import { retrieveSeeds } from '@/app/lib/seeds';

export async function POST(req: Request) {
  try {
    const { tags, limit = 10 } = await req.json();
    const seeds = await retrieveSeeds(tags, limit);
    return NextResponse.json({ success: true, data: seeds });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
