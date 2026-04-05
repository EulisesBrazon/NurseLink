import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import * as feeCtrl from '@/backend/controllers/fee.controller';

export async function PUT(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const tenantId = payload.tenantId;
    if (!tenantId) {
      return NextResponse.json({ success: false, error: 'Missing tenant context' }, { status: 400 });
    }

    const params = await Promise.resolve(context.params);
    const id = params?.id;
    const body = await req.json().catch(() => ({}));

    const updated = await feeCtrl.updateFee(id, tenantId, body);
    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'fee_locked') return NextResponse.json({ success: false, error: 'Este fee está bloqueado y no puede modificarse desde backoffice.' }, { status: 423 });
    if (msg === 'not found') return NextResponse.json({ success: false, error: msg }, { status: 404 });
    if (msg === 'invalid id' || msg === 'invalid tenantId') return NextResponse.json({ success: false, error: msg }, { status: 400 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const tenantId = payload.tenantId;
    if (!tenantId) {
      return NextResponse.json({ success: false, error: 'Missing tenant context' }, { status: 400 });
    }

    const params = await Promise.resolve(context.params);
    const id = params?.id;
    const removed = await feeCtrl.disableFee(id, tenantId);
    return NextResponse.json({ success: true, data: removed }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'fee_locked') return NextResponse.json({ success: false, error: 'Este fee está bloqueado y no puede modificarse desde backoffice.' }, { status: 423 });
    if (msg === 'not found') return NextResponse.json({ success: false, error: msg }, { status: 404 });
    if (msg === 'invalid id' || msg === 'invalid tenantId') return NextResponse.json({ success: false, error: msg }, { status: 400 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
