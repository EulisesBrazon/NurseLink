import { NextRequest, NextResponse } from 'next/server';
import * as adminCtrl from '@/backend/controllers/admin.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import { validate } from '@/backend/middleware/validation.middleware';
import { TenantUpdateSchema } from '@/backend/types/admin.types';
import { Types } from 'mongoose';

export async function GET(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    if (!payload.role || payload.role !== 'SuperAdmin') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    const params = await Promise.resolve(context.params);
    const tenantId = params?.tenantId;
    if (!tenantId) return NextResponse.json({ success: false, error: 'invalid id' }, { status: 400 });
    const res = await adminCtrl.getTenantDetail(tenantId, { includeCounts: true });
    if (!res) return NextResponse.json({ success: false, error: 'not found' }, { status: 404 });
    return NextResponse.json({ success: true, data: res }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    if (!payload.role || payload.role !== 'SuperAdmin') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    const params = await Promise.resolve(context.params);
    const tenantId = params?.tenantId;
    if (!tenantId) return NextResponse.json({ success: false, error: 'invalid id' }, { status: 400 });
    const body = await validate(TenantUpdateSchema)(req);
    const updated = await adminCtrl.updateTenant(tenantId, body, payload);
    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg.startsWith('Validation error') || msg === 'Invalid JSON body') return NextResponse.json({ success: false, error: msg }, { status: 422 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    if (!payload.role || payload.role !== 'SuperAdmin') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    const params = await Promise.resolve(context.params);
    const tenantId = params?.tenantId;
    if (!tenantId) return NextResponse.json({ success: false, error: 'invalid id' }, { status: 400 });
    const url = req.nextUrl;
    const hard = url.searchParams.get('hard') === 'true';
    const force = url.searchParams.get('force') === 'true';
    const body = await req.json().catch(() => ({}));
    const res = await adminCtrl.deleteTenant(tenantId, { hard, force, reason: body?.reason }, payload);
    return NextResponse.json({ success: true, data: res }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
