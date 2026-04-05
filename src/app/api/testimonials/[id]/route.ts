import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import * as testimonialCtrl from '@/backend/controllers/testimonial.controller';

type RouteContext = {
  params: Promise<{ id: string }> | { id: string };
};

function getErrorMessage(err: unknown) {
  return err instanceof Error ? err.message : String(err);
}

export async function GET(req: NextRequest, context: RouteContext) {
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
    const item = await testimonialCtrl.getTestimonial(id, tenantId);
    if (!item) return NextResponse.json({ success: false, error: 'not found' }, { status: 404 });

    return NextResponse.json({ success: true, data: item }, { status: 200 });
  } catch (err: unknown) {
    const msg = getErrorMessage(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, context: RouteContext) {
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
    const updated = await testimonialCtrl.updateTestimonial(id, tenantId, body);

    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  } catch (err: unknown) {
    const msg = getErrorMessage(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'not found') return NextResponse.json({ success: false, error: msg }, { status: 404 });
    if (msg === 'invalid id' || msg === 'invalid tenantId') {
      return NextResponse.json({ success: false, error: msg }, { status: 400 });
    }
    if (msg === 'Missing fields' || msg === 'invalid rating') {
      return NextResponse.json({ success: false, error: msg }, { status: 422 });
    }
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: RouteContext) {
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
    const disabled = await testimonialCtrl.disableTestimonial(id, tenantId);

    return NextResponse.json({ success: true, data: disabled }, { status: 200 });
  } catch (err: unknown) {
    const msg = getErrorMessage(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'not found') return NextResponse.json({ success: false, error: msg }, { status: 404 });
    if (msg === 'invalid id' || msg === 'invalid tenantId') {
      return NextResponse.json({ success: false, error: msg }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
