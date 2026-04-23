import { NextResponse } from 'next/server';
import { uploadRawData } from '@/app/lib/seeds';

export async function POST(req: Request) {
  try {
    const { source, content, metadata } = await req.json();
    if (!content) {
      return NextResponse.json({ error: 'Content is required' }, { status: 400 });
    }

    const rawData = await uploadRawData(source, content, metadata);
    return NextResponse.json({ success: true, data: rawData });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
