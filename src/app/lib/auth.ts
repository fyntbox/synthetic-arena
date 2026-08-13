import { SignJWT, jwtVerify } from 'jose';
import { cookies } from 'next/headers';
import { prisma } from './prisma';

const secretKey = process.env.JWT_SECRET_KEY || 'default_super_secret_key_for_development';
const key = new TextEncoder().encode(secretKey);

export async function encrypt(payload: any) {
  return await new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(key);
}

export async function decrypt(input: string): Promise<any> {
  const { payload } = await jwtVerify(input, key, {
    algorithms: ['HS256'],
  });
  return payload;
}

export async function createSession(userId: string) {
  const expires = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const session = await encrypt({ user: { id: userId }, expires });
  
  const cookieStore = await cookies();
  cookieStore.set('session', session, { expires, httpOnly: true, secure: process.env.NODE_ENV === 'production' });
}

export async function getSession() {
  try {
    const cookieStore = await cookies();
    const session = cookieStore.get('session')?.value;
    if (session) {
      const decrypted = await decrypt(session);
      if (decrypted?.user) return decrypted;
    }
  } catch {
    // Fallback to guest user
  }

  return {
    user: {
      id: '00000000-0000-0000-0000-000000000000',
      name: 'Guest User',
      email: 'guest@example.com'
    }
  };
}

export async function destroySession() {
  const cookieStore = await cookies();
  cookieStore.delete('session');
}

export async function requireAuth() {
  const session = await getSession();
  return session.user.id;
}

export async function getValidUserId(): Promise<string | null> {
  const userId = await requireAuth();
  if (!userId || userId === '00000000-0000-0000-0000-000000000000') {
    return null;
  }
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true },
    });
    return user ? user.id : null;
  } catch {
    return null;
  }
}

