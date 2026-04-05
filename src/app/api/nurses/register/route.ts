import { NextRequest, NextResponse } from 'next/server';
import * as nurseCtrl from '@/backend/controllers/nurse.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import { createUser } from '@/backend/services/auth.service';

export async function POST(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const body = await req.json().catch(() => ({} as any));
    const { name, email, password, specialties, availability } = body;
    if (!name || !email || !password) {
      return NextResponse.json({ success: false, error: 'Missing fields' }, { status: 400 });
    }

    const tenantId = payload.tenantId;
    const user = await createUser({ name, email, password, tenantId, role: 'Nurse' });
    const nurse = await nurseCtrl.createNurse({ tenantId, userId: String(user._id ?? user.id), specialties, availability });

    return NextResponse.json(
      { success: true, data: { nurse, user: { id: user._id ?? user.id, name: user.name, email: user.email } } },
      { status: 201 }
    );
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
