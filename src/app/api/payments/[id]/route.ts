import { NextRequest, NextResponse } from 'next/server';
import * as paymentCtrl from '@/backend/controllers/payment.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';

export async function GET(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    const params = await Promise.resolve(context.params);
    const id = params?.id;
    const p = await paymentCtrl.getPayment(id);
    if (!p) return NextResponse.json({ success: false, error: 'not found' }, { status: 404 });
    return NextResponse.json({ success: true, data: p }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
