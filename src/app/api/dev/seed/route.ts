import { NextResponse } from 'next/server';
import { connectDB } from '@/backend/lib/mongodb';
import { Tenant } from '@/backend/entities/tenant.entity';

export async function POST(req: Request) {
  if (process.env.NODE_ENV !== 'development') {
    return NextResponse.json({ success: false, error: 'Not allowed in production' }, { status: 403 });
  }

  try {
    await connectDB();
    const body = await req.json().catch(() => ({}));
    const name = body.name || 'Test Tenant';
    const domain = body.domain || 'local';

    const existing = await Tenant.findOne({ name, domain });
    if (existing) {
      return NextResponse.json({ success: true, data: { id: existing._id, name: existing.name, existing: true } }, { status: 200 });
    }

    const tenant = await Tenant.create({ name, domain });
    return NextResponse.json({ success: true, data: { id: tenant._id, name: tenant.name } }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message ?? String(err) }, { status: 500 });
  }
}
