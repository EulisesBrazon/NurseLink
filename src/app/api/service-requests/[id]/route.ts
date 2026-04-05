import { NextRequest, NextResponse } from 'next/server';
import * as srCtrl from '@/backend/controllers/service-request.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';

export async function GET(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin', 'Nurse'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    const params = await Promise.resolve(context.params);
    const id = params?.id;
    const sr = await srCtrl.getServiceRequest(id);
    if (!sr) return NextResponse.json({ success: false, error: 'not found' }, { status: 404 });
    return NextResponse.json({ success: true, data: sr }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    const params = await Promise.resolve(context.params);
    const id = params?.id;
    if (!id) return NextResponse.json({ success: false, error: 'missing id' }, { status: 400 });

    const body = await req.json().catch(() => ({} as any));
    const action = body?.action;

    if (action === 'assign') {
      const allowed = ['AdminTenant', 'SuperAdmin'];
      if (!payload.role || !allowed.includes(payload.role)) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }
      const nurseId = body?.nurseId;
      if (!nurseId) return NextResponse.json({ success: false, error: 'missing nurseId' }, { status: 400 });
      await srCtrl.assignNurse(id, nurseId);
      const updated = await srCtrl.getServiceRequest(id);
      return NextResponse.json({ success: true, data: updated }, { status: 200 });
    }

    if (action === 'status') {
      const allowed = ['AdminTenant', 'SuperAdmin', 'Nurse'];
      if (!payload.role || !allowed.includes(payload.role)) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }
      const status = body?.status;
      if (!status) return NextResponse.json({ success: false, error: 'missing status' }, { status: 400 });
      await srCtrl.updateServiceStatus(id, status);
      const updated = await srCtrl.getServiceRequest(id);
      return NextResponse.json({ success: true, data: updated }, { status: 200 });
    }

    if (action === 'checklist') {
      const allowed = ['AdminTenant', 'SuperAdmin', 'Nurse'];
      if (!payload.role || !allowed.includes(payload.role)) {
        return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      }

      const items = Array.isArray(body?.items) ? body.items : [];
      if (!items.length) return NextResponse.json({ success: false, error: 'missing checklist items' }, { status: 400 });

      await srCtrl.updateChecklistItems(id, { items });
      const updated = await srCtrl.getServiceRequest(id);
      return NextResponse.json({ success: true, data: updated }, { status: 200 });
    }

    return NextResponse.json({ success: false, error: 'invalid action' }, { status: 400 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
