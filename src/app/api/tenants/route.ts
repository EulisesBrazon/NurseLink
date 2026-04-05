import { NextResponse } from 'next/server';
import * as tenantCtrl from '@/backend/controllers/tenant.controller';

export async function GET() {
  try {
    const tenants = await tenantCtrl.listTenants();
    return NextResponse.json({ success: true, data: tenants }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message ?? String(err) }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { name, domain } = body;
    if (!name) return NextResponse.json({ success: false, error: 'name is required' }, { status: 400 });

    const tenant = await tenantCtrl.createTenant({ name, domain });
    return NextResponse.json({ success: true, data: { id: tenant._id ?? tenant.id ?? tenant, name: tenant.name } }, { status: 201 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message ?? String(err) }, { status: 500 });
  }
}
