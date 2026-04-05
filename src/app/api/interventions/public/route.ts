import { NextRequest, NextResponse } from 'next/server';
import { Tenant } from '@/backend/entities/tenant.entity';
import { connectDB } from '@/backend/lib/mongodb';
import * as interventionCtrl from '@/backend/controllers/intervention.controller';

export async function GET(req: NextRequest) {
  try {
    await connectDB();

    const sp = req.nextUrl.searchParams;
    const domain = sp.get('domain') || process.env.DEFAULT_TENANT_DOMAIN || 'dev.local';

    const tenant = await Tenant.findOne({ domain }).lean();
    const fallbackTenantId = await interventionCtrl.getDefaultTenantId();
    const tenantId = tenant?._id ? String(tenant._id) : fallbackTenantId;

    if (!tenantId) {
      return NextResponse.json({ success: true, data: [] }, { status: 200 });
    }

    await interventionCtrl.ensureDefaultInterventions(tenantId);
    const items = await interventionCtrl.listInterventions(tenantId, { visibleInHome: true, activeOnly: true });

    return NextResponse.json({ success: true, data: items }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message ?? String(err) }, { status: 500 });
  }
}
