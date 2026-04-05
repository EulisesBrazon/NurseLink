import { NextRequest, NextResponse } from 'next/server';
import * as patientCtrl from '@/backend/controllers/patient.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';

export async function GET(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin', 'Nurse'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    const items = await patientCtrl.listPatients(payload.tenantId);
    return NextResponse.json({ success: true, data: items }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin', 'Nurse'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    const body = await req.json().catch(() => ({}));
    const tenantId = payload.tenantId;
    const created = await patientCtrl.createPatient({
      tenantId,
      name: body.name,
      firstName: body.firstName,
      lastName: body.lastName,
      phone: body.phone,
      address: body.address,
      description: body.description,
    });
    return NextResponse.json({ success: true, data: created }, { status: 201 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
