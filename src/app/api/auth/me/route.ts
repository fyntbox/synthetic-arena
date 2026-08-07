import { NextResponse } from 'next/server';
import { getSession } from '../../../lib/auth';
import { prisma } from '../../../lib/prisma';

export async function GET() {
  try {
    const session = await getSession();
    if (session?.user?.id && session.user.id !== '00000000-0000-0000-0000-000000000000') {
      const user = await prisma.user.findUnique({
        where: { id: session.user.id },
        select: { id: true, name: true, email: true }
      });
      if (user) return NextResponse.json({ user });
    }

    return NextResponse.json({
      user: session?.user || {
        id: '00000000-0000-0000-0000-000000000000',
        name: 'Guest User',
        email: 'guest@example.com'
      }
    });
  } catch (error) {
    return NextResponse.json({
      user: {
        id: '00000000-0000-0000-0000-000000000000',
        name: 'Guest User',
        email: 'guest@example.com'
      }
    });
  }
}
