import { NextRequest, NextResponse } from 'next/server';
import * as srCtrl from '@/backend/controllers/service-request.controller';
import * as nurseCtrl from '@/backend/controllers/nurse.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import { Types } from 'mongoose';

export async function GET(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    if (!payload.role || payload.role !== 'Nurse') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    const tenantId = payload.tenantId;
    if (!tenantId || !Types.ObjectId.isValid(tenantId)) {
      return NextResponse.json({ success: false, error: 'Invalid tenant context' }, { status: 400 });
    }

    const params = await Promise.resolve(context.params);
    const requestId = params?.requestId;
    if (!requestId || !Types.ObjectId.isValid(requestId)) {
      return NextResponse.json({ success: false, error: 'invalid id' }, { status: 400 });
    }

    const profile = await nurseCtrl.getMyProfile(payload.userId, tenantId);
    if (!profile) return NextResponse.json({ success: false, error: 'Nurse profile not found' }, { status: 404 });
    const nurseId = String(profile._id);

    try {
      const sr = await srCtrl.getMyServiceRequestById(tenantId, nurseId, requestId);
      if (!sr) return NextResponse.json({ success: false, error: 'not found' }, { status: 404 });
      return NextResponse.json({ success: true, data: sr }, { status: 200 });
    } catch (err: any) {
      if (err?.message === 'forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      throw err;
    }
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
