import { NextRequest, NextResponse } from 'next/server';
import * as adminCtrl from '@/backend/controllers/admin.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import { validate } from '@/backend/middleware/validation.middleware';
import { ReassignSchema } from '@/backend/types/admin.types';

export async function POST(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    if (!payload.role || payload.role !== 'SuperAdmin') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    const params = await Promise.resolve(context.params);
    const id = params?.id;
    if (!id) return NextResponse.json({ success: false, error: 'missing id' }, { status: 400 });
    const body = await validate(ReassignSchema)(req);
    const res = await adminCtrl.reassignServiceRequest(id, body, payload);
    return NextResponse.json({ success: true, data: res }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg.startsWith('Validation error') || msg === 'Invalid JSON body') return NextResponse.json({ success: false, error: msg }, { status: 422 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
