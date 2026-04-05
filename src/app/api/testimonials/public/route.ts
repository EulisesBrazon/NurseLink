import { NextRequest, NextResponse } from 'next/server';
import * as testimonialCtrl from '@/backend/controllers/testimonial.controller';

function getErrorMessage(err: unknown) {
  return err instanceof Error ? err.message : String(err);
}

export async function GET(req: NextRequest) {
  try {
    const domain = req.nextUrl.searchParams.get('domain') || undefined;
    const data = await testimonialCtrl.listPublicTestimonials(domain);
    return NextResponse.json({ success: true, data }, { status: 200 });
  } catch (err: unknown) {
    return NextResponse.json({ success: false, error: getErrorMessage(err) }, { status: 500 });
  }
}
