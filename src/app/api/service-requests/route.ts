import { NextRequest, NextResponse } from 'next/server';
import * as srCtrl from '@/backend/controllers/service-request.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';

export async function GET(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin', 'Nurse'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    const url = req.nextUrl;
    const search = url.searchParams;
    const page = Number(search.get('page') || '1');
    const limit = Number(search.get('limit') || '10');
    const filters: any = {};
    const status = search.get('status');
    const nurseId = search.get('nurseId');
    const patientId = search.get('patientId');
    const fromDate = search.get('fromDate');
    const toDate = search.get('toDate');
    const shift = search.get('shift');
    const qParam = search.get('q');
    const sort_by = search.get('sort_by');
    const sort_dir = search.get('sort_dir');
    if (status) filters.status = status;
    if (nurseId) filters.nurseId = nurseId;
    if (patientId) filters.patientId = patientId;
    if (fromDate) filters.fromDate = fromDate;
    if (toDate) filters.toDate = toDate;
    if (shift) filters.shift = shift;
    if (qParam) filters.q = qParam;
    if (sort_by) filters.sort_by = sort_by;
    if (sort_dir) filters.sort_dir = sort_dir;
    filters.page = page;
    filters.limit = limit;

    const result = await srCtrl.listServiceRequests(payload.tenantId, filters);
    return NextResponse.json({ success: true, data: result }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const sr = await srCtrl.createServiceRequest(body);
    return NextResponse.json(
      {
        success: true,
        data: {
          id: sr._id ?? sr.id ?? sr,
          reference: sr.referenceCode ?? null,
        },
      },
      { status: 201 }
    );
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'must accept terms') {
      return NextResponse.json({ success: false, error: 'Debes aceptar los términos y condiciones.' }, { status: 422 });
    }
    if (msg === 'missing scheduledDate' || msg.startsWith('invalid ') || msg.startsWith('missing ')) {
      return NextResponse.json({ success: false, error: msg }, { status: 422 });
    }
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
