import { NextResponse } from 'next/server';
import { verifyRefreshToken } from '@/backend/services/auth.service';
import { signAccess, signRefresh } from '@/backend/lib/jwt';

function getCookieFromHeader(cookieHeader: string | null, name: string) {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(';').map((p) => p.trim());
  const found = parts.find((p) => p.startsWith(name + '='));
  if (!found) return null;
  return decodeURIComponent(found.split('=').slice(1).join('='));
}

export async function POST(req: Request) {
  const cookieHeader = req.headers.get('cookie');
  const refreshCookie = getCookieFromHeader(cookieHeader, 'refreshToken');
  if (!refreshCookie) return NextResponse.json({ success: false, error: 'no token' }, { status: 401 });

  const payload: any = verifyRefreshToken(refreshCookie as string);
  if (!payload) return NextResponse.json({ success: false, error: 'invalid token' }, { status: 401 });

  const access = signAccess(payload);
  const refresh = signRefresh(payload);

  const res = NextResponse.json({ success: true, data: { access } });
  res.cookies.set('refreshToken', refresh, { httpOnly: true, path: '/', maxAge: 60 * 60 * 24 * 7, sameSite: 'lax' });
  return res;
}
