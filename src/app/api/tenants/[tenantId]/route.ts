import { NextRequest, NextResponse } from 'next/server';
import * as tenantCtrl from '@/backend/controllers/tenant.controller';

export async function GET(_req: NextRequest, context: { params: any }) {
  try {
    const params = await Promise.resolve(context.params);
    const tenantId = params?.tenantId;
    const tenant = await tenantCtrl.getTenant(tenantId);
    if (!tenant) return NextResponse.json({ success: false, error: 'not found' }, { status: 404 });
    return NextResponse.json({ success: true, data: tenant }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message ?? String(err) }, { status: 500 });
  }
}
