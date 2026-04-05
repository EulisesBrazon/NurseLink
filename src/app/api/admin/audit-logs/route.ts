import { NextRequest, NextResponse } from 'next/server';
import * as adminCtrl from '@/backend/controllers/admin.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import { PaginationQuerySchema } from '@/backend/types/admin.types';

export async function GET(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    if (!payload.role || payload.role !== 'SuperAdmin') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    const sp = req.nextUrl.searchParams;
    const q: any = {};
    sp.forEach((v, k) => { q[k] = v; });
    const validated = PaginationQuerySchema.safeParse(q);
    if (!validated.success) return NextResponse.json({ success: false, error: 'Invalid query' }, { status: 422 });
    const res = await adminCtrl.listAuditLogs(validated.data);
    return NextResponse.json({ success: true, data: res }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
