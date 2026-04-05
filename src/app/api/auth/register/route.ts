import { NextResponse } from 'next/server';
import { registerUser } from '@/backend/services/auth.service';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { name, email, password, tenantId } = body;
    if (!name || !email || !password) {
      return NextResponse.json({ success: false, error: 'Missing fields' }, { status: 400 });
    }

    const { user, access, refresh } = await registerUser({ name, email, password, tenantId, role: 'Client' });

    const res = NextResponse.json(
      { success: true, data: { user: { id: user._id || user.id, name: user.name, email: user.email }, access } },
      { status: 201 }
    );

    res.cookies.set('refreshToken', refresh, { httpOnly: true, path: '/', maxAge: 60 * 60 * 24 * 7, sameSite: 'lax' });
    return res;
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message || 'error' }, { status: 400 });
  }
}
