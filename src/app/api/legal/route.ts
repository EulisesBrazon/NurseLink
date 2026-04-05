import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import * as legalCtrl from '@/backend/controllers/legal-content.controller';

export async function GET(req: NextRequest) {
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

    const legal = await legalCtrl.getLegalContentByTenant(tenantId);
    return NextResponse.json({ success: true, data: legal }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest) {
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

    const body = await req.json().catch(() => ({}));
    const updated = await legalCtrl.upsertLegalContent(tenantId, body);
    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
