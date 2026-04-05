import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import * as interventionCtrl from '@/backend/controllers/intervention.controller';

export async function GET(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const tenantId = payload.tenantId;
    if (!tenantId) return NextResponse.json({ success: false, error: 'Missing tenant context' }, { status: 400 });

    const params = await Promise.resolve(context.params);
    const id = params?.id;
    const item = await interventionCtrl.getIntervention(id, tenantId);
    if (!item) return NextResponse.json({ success: false, error: 'not found' }, { status: 404 });

    return NextResponse.json({ success: true, data: item }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const tenantId = payload.tenantId;
    if (!tenantId) return NextResponse.json({ success: false, error: 'Missing tenant context' }, { status: 400 });

    const params = await Promise.resolve(context.params);
    const id = params?.id;
    const body = await req.json().catch(() => ({}));
    const updated = await interventionCtrl.updateIntervention(id, tenantId, body);

    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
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
    if (!tenantId) return NextResponse.json({ success: false, error: 'Missing tenant context' }, { status: 400 });

    const params = await Promise.resolve(context.params);
    const id = params?.id;
    const removed = await interventionCtrl.disableIntervention(id, tenantId);

    return NextResponse.json({ success: true, data: removed }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'not found') return NextResponse.json({ success: false, error: msg }, { status: 404 });
    if (msg === 'invalid id' || msg === 'invalid tenantId') return NextResponse.json({ success: false, error: msg }, { status: 400 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
