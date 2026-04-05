import { NextRequest, NextResponse } from 'next/server';
import * as testimonialCtrl from '@/backend/controllers/testimonial.controller';

type RouteContext = {
  params: Promise<{ token: string }> | { token: string };
};

function getErrorMessage(err: unknown) {
  return err instanceof Error ? err.message : String(err);
}

export async function GET(_req: NextRequest, context: RouteContext) {
  try {
    const params = await Promise.resolve(context.params);
    const token = params?.token;
    const invite = await testimonialCtrl.getInviteByToken(token);

    if (!invite) {
      return NextResponse.json({ success: false, error: 'invite not found' }, { status: 404 });
    }

    const canSubmit = invite.status === 'pending';
    return NextResponse.json(
      {
        success: true,
        data: {
          token: invite.token,
          status: invite.status,
          patientName: invite.patientName,
          referenceCode: invite.referenceCode,
          expiresAt: invite.expiresAt,
          canSubmit,
        },
      },
      { status: 200 }
    );
  } catch (err: unknown) {
    return NextResponse.json({ success: false, error: getErrorMessage(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest, context: RouteContext) {
  try {
    const params = await Promise.resolve(context.params);
    const token = params?.token;
    const body = await req.json().catch(() => ({}));

    const result = await testimonialCtrl.submitInviteFeedback(token, body);

    return NextResponse.json(
      {
        success: true,
        data: {
          testimonialId: result?.testimonial?._id ?? result?.testimonial?.id,
          status: result?.invite?.status ?? 'submitted',
        },
      },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = getErrorMessage(err);
    if (msg === 'invite not found') return NextResponse.json({ success: false, error: msg }, { status: 404 });
    if (msg === 'invite expired') return NextResponse.json({ success: false, error: msg }, { status: 410 });
    if (msg === 'invite already used' || msg === 'invite cancelled') {
      return NextResponse.json({ success: false, error: msg }, { status: 409 });
    }
    if (msg === 'Missing fields' || msg === 'invalid rating') {
      return NextResponse.json({ success: false, error: msg }, { status: 422 });
    }
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
