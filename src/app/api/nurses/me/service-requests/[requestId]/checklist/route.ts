import { NextRequest, NextResponse } from 'next/server';
import * as srCtrl from '@/backend/controllers/service-request.controller';
import * as nurseCtrl from '@/backend/controllers/nurse.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import { validate } from '@/backend/middleware/validation.middleware';
import { checklistBulkUpdateSchema } from '@/backend/types/api.types';
import { Types } from 'mongoose';

export async function PATCH(req: NextRequest, context: { params: any }) {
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

    const dto = await validate(checklistBulkUpdateSchema)(req);

    const profile = await nurseCtrl.getMyProfile(payload.userId, tenantId);
    if (!profile) return NextResponse.json({ success: false, error: 'Nurse profile not found' }, { status: 404 });
    const nurseId = String(profile._id);

    try {
      const updated = await srCtrl.updateChecklistForNurse(tenantId, nurseId, requestId, dto);
      return NextResponse.json({ success: true, data: updated }, { status: 200 });
    } catch (err: any) {
      const m = err?.message ?? String(err);
      if (m === 'forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
      if (m === 'not_found') return NextResponse.json({ success: false, error: 'not found' }, { status: 404 });
      if (m === 'invalid_transition') return NextResponse.json({ success: false, error: 'Invalid transition' }, { status: 409 });
      throw err;
    }
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg.startsWith('Validation error') || msg === 'Invalid JSON body') return NextResponse.json({ success: false, error: msg }, { status: 422 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
