import { NextRequest, NextResponse } from 'next/server';
import * as patientCtrl from '@/backend/controllers/patient.controller';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import { Types } from 'mongoose';

export async function GET(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin', 'Nurse'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    const params = await Promise.resolve(context.params);
    const id = params?.id;
    if (!id || !Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'invalid id' }, { status: 400 });
    }
    const p = await patientCtrl.getPatient(id);
    if (!p) return NextResponse.json({ success: false, error: 'not found' }, { status: 404 });
    return NextResponse.json({ success: true, data: p }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PUT(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    const params = await Promise.resolve(context.params);
    const id = params?.id;
    if (!id || !Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'invalid id' }, { status: 400 });
    }
    const body = await req.json().catch(() => ({}));
    const updated = await patientCtrl.updatePatient(id, body);
    return NextResponse.json({ success: true, data: updated }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, context: { params: any }) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }
    const params = await Promise.resolve(context.params);
    const id = params?.id;
    if (!id || !Types.ObjectId.isValid(id)) {
      return NextResponse.json({ success: false, error: 'invalid id' }, { status: 400 });
    }
    // Soft delete using updatePatient if delete is not implemented in service
    const removed = await patientCtrl.updatePatient(id, { active: false, deleted: true });
    return NextResponse.json({ success: true, data: removed }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
