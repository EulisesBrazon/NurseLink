import { NextRequest, NextResponse } from 'next/server';
import { randomUUID } from 'crypto';
import { requireAuth } from '@/backend/middleware/auth.middleware';
import { deleteImageFromCloudinary, uploadImageBufferToCloudinary } from '@/backend/lib/cloudinary';

export const runtime = 'nodejs';

const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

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

    const formData = await req.formData();
    const file = formData.get('file');
    const oldPublicIdRaw = formData.get('oldPublicId');
    const oldPublicId = typeof oldPublicIdRaw === 'string' ? oldPublicIdRaw.trim() : '';

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: 'Missing image file' }, { status: 400 });
    }

    if (!file.type.startsWith('image/')) {
      return NextResponse.json({ success: false, error: 'Only image files are allowed' }, { status: 422 });
    }

    if (file.size > MAX_IMAGE_SIZE_BYTES) {
      return NextResponse.json({ success: false, error: 'Image exceeds 5MB limit' }, { status: 422 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const result = await uploadImageBufferToCloudinary({
      fileBuffer: Buffer.from(arrayBuffer),
      publicId: `service-${tenantId}-${randomUUID()}`,
    });

    if (oldPublicId && oldPublicId !== result.public_id) {
      try {
        await deleteImageFromCloudinary(oldPublicId);
      } catch (_) {
        // Do not block successful upload if old cleanup fails.
      }
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          url: result.secure_url,
          publicId: result.public_id,
          width: result.width,
          height: result.height,
        },
      },
      { status: 200 }
    );
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    if (msg === 'Cloudinary env variables are missing') {
      return NextResponse.json(
        { success: false, error: 'Cloudinary is not configured in environment variables' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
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
    const publicId = typeof body?.publicId === 'string' ? body.publicId.trim() : '';

    if (!publicId) {
      return NextResponse.json({ success: false, error: 'Missing publicId' }, { status: 400 });
    }

    const result = await deleteImageFromCloudinary(publicId);

    return NextResponse.json({ success: true, data: result }, { status: 200 });
  } catch (err: any) {
    const msg = err?.message ?? String(err);
    if (msg === 'Unauthorized') {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    if (msg === 'Cloudinary env variables are missing') {
      return NextResponse.json(
        { success: false, error: 'Cloudinary is not configured in environment variables' },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
