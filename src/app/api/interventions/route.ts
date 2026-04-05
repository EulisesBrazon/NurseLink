import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import * as interventionCtrl from '@/backend/controllers/intervention.controller';

export async function GET(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const tenantId = payload.tenantId;
    if (!tenantId) return NextResponse.json({ success: false, error: 'Missing tenant context' }, { status: 400 });

    await interventionCtrl.ensureDefaultInterventions(tenantId);
    const items = await interventionCtrl.listInterventions(tenantId);
    return NextResponse.json({ success: true, data: items }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const tenantId = payload.tenantId;
    if (!tenantId) return NextResponse.json({ success: false, error: 'Missing tenant context' }, { status: 400 });

    const body = await req.json().catch(() => ({}));
    const created = await interventionCtrl.createIntervention(tenantId, body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'Missing fields') return NextResponse.json({ success: false, error: msg }, { status: 422 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
