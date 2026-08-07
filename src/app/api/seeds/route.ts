import { NextResponse } from 'next/server';
import { getRealitySeeds, createRealitySeed } from '@/app/lib/seeds';

export async function GET() {
  try {
    const seeds = await getRealitySeeds();
    return NextResponse.json({ success: true, data: seeds });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const data = await req.json();
    if (!data.content) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    const seed = await createRealitySeed(data);
    return NextResponse.json({ success: true, data: seed });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
