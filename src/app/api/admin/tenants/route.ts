import { NextRequest, NextResponse } from 'next/server';
import * as adminCtrl from '@/backend/controllers/admin.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import { validate } from '@/backend/middleware/validation.middleware';
import { TenantCreateSchema, PaginationQuerySchema } from '@/backend/types/admin.types';

export async function GET(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    if (!payload.role || payload.role !== 'SuperAdmin') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const sp = req.nextUrl.searchParams;
    const q: any = {};
    sp.forEach((v, k) => { q[k] = v; });

    // Validate pagination
    const validated = PaginationQuerySchema.safeParse(q);
    if (!validated.success) return NextResponse.json({ success: false, error: 'Invalid query' }, { status: 422 });

    const res = await adminCtrl.listTenants(validated.data);
    return NextResponse.json({ success: true, data: res }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    if (!payload.role || payload.role !== 'SuperAdmin') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const body = await validate(TenantCreateSchema)(req);
    const created = await adminCtrl.createTenant(body, payload);
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg.startsWith('Validation error') || msg === 'Invalid JSON body') return NextResponse.json({ success: false, error: msg }, { status: 422 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
