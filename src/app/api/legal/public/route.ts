import { NextRequest, NextResponse } from 'next/server';
import * as legalCtrl from '@/backend/controllers/legal-content.controller';

export async function GET(req: NextRequest) {
  try {
    const domain = req.nextUrl.searchParams.get('domain') || undefined;
    const data = await legalCtrl.getPublicLegalContent(domain);
    return NextResponse.json({ success: true, data }, { status: 200 });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message ?? String(err) }, { status: 500 });
  }
}
