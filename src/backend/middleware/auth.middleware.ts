import { NextRequest } from 'next/server';
import { verifyAccess } from '../lib/jwt';

export interface AuthPayload {
  userId: string;
  role?: string;
  tenantId?: string;
  [key: string]: any;
}

export function getAuthPayload(req: NextRequest): AuthPayload | null {
  const auth = req.headers.get('authorization') || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return null;
  try {
    const payload = verifyAccess(token) as AuthPayload;
    return payload;
  } catch (err) {
    return null;
  }
}

export function requireAuth(req: NextRequest): AuthPayload {
  const payload = getAuthPayload(req);
  if (!payload) throw new Error('Unauthorized');
  return payload;
}
