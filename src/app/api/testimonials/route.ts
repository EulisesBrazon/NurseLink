import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import * as testimonialCtrl from '@/backend/controllers/testimonial.controller';

function getErrorMessage(err: unknown) {
  return err instanceof Error ? err.message : String(err);
}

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

    const items = await testimonialCtrl.listTestimonials(tenantId);
    return NextResponse.json({ success: true, data: items }, { status: 200 });
  } catch (err: unknown) {
    const msg = getErrorMessage(err);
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
    if (!tenantId) {
      return NextResponse.json({ success: false, error: 'Missing tenant context' }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const created = await testimonialCtrl.createTestimonial(tenantId, body);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err: unknown) {
    const msg = getErrorMessage(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'Missing fields' || msg === 'invalid rating') {
      return NextResponse.json({ success: false, error: msg }, { status: 422 });
    }
    if (msg === 'invalid tenantId') return NextResponse.json({ success: false, error: msg }, { status: 400 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
