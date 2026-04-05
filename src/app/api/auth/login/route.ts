import { NextResponse } from 'next/server';
import { loginUser } from '@/backend/services/auth.service';

export async function POST(req: Request) {
  try {
    const { email, password, tenantId } = await req.json();
    if (!email || !password) return NextResponse.json({ success: false, error: 'Missing fields' }, { status: 400 });

    const { user, access, refresh } = await loginUser({ email, password, tenantId });
    const res = NextResponse.json({ success: true, data: { user: { id: user._id || user.id, name: user.name, email: user.email, role: user.role, tenantId: user.tenantId ? String(user.tenantId) : undefined }, access } });
    res.cookies.set('refreshToken', refresh, { httpOnly: true, path: '/', maxAge: 60 * 60 * 24 * 7, sameSite: 'lax' });
    return res;
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'invalid credentials' }, { status: 401 });
  }
}
