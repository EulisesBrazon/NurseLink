import { NextRequest, NextResponse } from 'next/server';
import * as paymentCtrl from '@/backend/controllers/payment.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';

export async function GET(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    const items = await paymentCtrl.listPayments(payload.tenantId);
    return NextResponse.json({ success: true, data: items }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { tenantId, serviceRequestId, amount, method } = body;
    const payment = await paymentCtrl.createPayment({ tenantId, serviceRequestId, amount, method });
    return NextResponse.json({ success: true, data: { id: payment._id ?? payment.id ?? payment } }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message ?? String(err) }, { status: 500 });
  }
}
