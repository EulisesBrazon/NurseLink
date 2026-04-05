import { NextRequest, NextResponse } from 'next/server';
import * as nurseCtrl from '@/backend/controllers/nurse.controller';
import * as srCtrl from '@/backend/controllers/service-request.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import { serviceRequestListQuerySchema } from '@/backend/types/api.types';
import { Types } from 'mongoose';

export async function GET(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    if (!payload.role || payload.role !== 'Nurse') {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    const tenantId = payload.tenantId;
    if (!tenantId || !Types.ObjectId.isValid(tenantId)) {
      return NextResponse.json({ success: false, error: 'Invalid tenant context' }, { status: 400 });
    }

    // Build query object from search params (preserve multiple values)
    const sp = req.nextUrl.searchParams;
    const query: any = {};
    sp.forEach((value, key) => {
      if (query[key] !== undefined) {
        if (Array.isArray(query[key])) query[key].push(value);
        else query[key] = [query[key], value];
      } else {
        query[key] = value;
      }
    });

    const parsed = serviceRequestListQuerySchema.safeParse(query);
    if (!parsed.success) {
      return NextResponse.json({ success: false, error: 'Invalid query' }, { status: 422 });
    }

    const profile = await nurseCtrl.getMyProfile(payload.userId, tenantId);
    if (!profile) return NextResponse.json({ success: false, error: 'Nurse profile not found' }, { status: 404 });

    const nurseId = String(profile._id);
    const res = await srCtrl.getMyServiceRequests(tenantId, nurseId, parsed.data);
    return NextResponse.json({ success: true, data: res }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'Forbidden') return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
