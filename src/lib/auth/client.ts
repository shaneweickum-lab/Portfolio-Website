import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-key';
const JWT_EXPIRY = '7d';

export interface ClientSession {
  clientId: string;
  email: string;
  iat: number;
  exp: number;
}

export async function createSession(clientId: string, email: string): Promise<string> {
  const token = jwt.sign(
    { clientId, email },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRY }
  );

  const cookieStore = await cookies();
  cookieStore.set('client_session', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60, // 7 days
  });

  return token;
}

export async function getSession(): Promise<ClientSession | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('client_session')?.value;

    if (!token) return null;

    const session = jwt.verify(token, JWT_SECRET) as ClientSession;
    return session;
  } catch (error) {
    return null;
  }
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete('client_session');
}

export function verifyToken(token: string): ClientSession | null {
  try {
    const session = jwt.verify(token, JWT_SECRET) as ClientSession;
    return session;
  } catch (error) {
    return null;
  }
}
