import { NextRequest, NextResponse } from 'next/server';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import * as testimonialCtrl from '@/backend/controllers/testimonial.controller';

function getErrorMessage(err: unknown) {
  return err instanceof Error ? err.message : String(err);
}

export async function GET(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const tenantId = payload.tenantId;
    if (!tenantId) {
      return NextResponse.json({ success: false, error: 'Missing tenant context' }, { status: 400 });
    }

    const limit = Number(req.nextUrl.searchParams.get('limit') || '30');
    const items = await testimonialCtrl.listTestimonialInvites(tenantId, { limit });
    const withUrls = items.map((item: any) => ({
      ...item,
      url: `${req.nextUrl.origin}/opinion/${item.token}`,
    }));

    return NextResponse.json({ success: true, data: withUrls }, { status: 200 });
  } catch (err: unknown) {
    const msg = getErrorMessage(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const payload = requireAuth(req);
    const allowed = ['AdminTenant', 'SuperAdmin'];
    if (!payload.role || !allowed.includes(payload.role)) {
      return NextResponse.json({ success: false, error: 'Forbidden' }, { status: 403 });
    }

    const tenantId = payload.tenantId;
    if (!tenantId) {
      return NextResponse.json({ success: false, error: 'Missing tenant context' }, { status: 400 });
    }

    const body = await req.json().catch(() => ({}));
    const invite = await testimonialCtrl.createTestimonialInvite(tenantId, body, payload.userId);

    return NextResponse.json(
      {
        success: true,
        data: {
          ...invite,
          url: `${req.nextUrl.origin}/opinion/${invite.token}`,
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = getErrorMessage(err);
    if (msg === 'Unauthorized') return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    if (msg === 'service request not found') {
      return NextResponse.json(
        {
          success: false,
          error: 'No encontramos una solicitud con ese código de referencia. Verifica el código y vuelve a intentar.',
        },
        { status: 404 }
      );
    }
    if (msg === 'service request not completed') {
      return NextResponse.json(
        {
          success: false,
          error: 'Solo puedes generar el enlace cuando la solicitud esté en estado Completado.',
        },
        { status: 422 }
      );
    }
    if (msg === 'invalid tenantId') {
      return NextResponse.json({ success: false, error: 'Contexto de tenant inválido.' }, { status: 400 });
    }
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
