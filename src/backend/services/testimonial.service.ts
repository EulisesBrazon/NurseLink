import { Types } from 'mongoose';
import { customAlphabet } from 'nanoid';
import { connectDB } from '../lib/mongodb';
import { Testimonial } from '../entities/testimonial.entity';
import { TestimonialInvite } from '../entities/testimonial-invite.entity';
import { Tenant } from '../entities/tenant.entity';
import { ServiceRequest } from '../entities/service-request.entity';
import { Patient } from '../entities/patient.entity';
import type {
  ListTestimonialsOptions,
  TestimonialInviteCreatePayload,
  TestimonialInviteSubmitPayload,
  TestimonialWritePayload,
} from '../types/testimonial.types';
import * as interventionService from './intervention.service';

const makeInviteToken = customAlphabet('0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ', 28);

function parseExpiresInDays(input: unknown) {
  const n = Number(input ?? 30);
  if (Number.isNaN(n)) return 30;
  return Math.min(90, Math.max(1, Math.trunc(n)));
}

function isExpired(expiresAt?: Date | null) {
  if (!expiresAt) return false;
  return expiresAt.getTime() < Date.now();
}

async function generateUniqueInviteToken(maxAttempts = 10) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const token = makeInviteToken();
    const exists = await TestimonialInvite.exists({ token });
    if (!exists) return token;
  }
  throw new Error('failed to generate invite token');
}

async function resolveServiceRequestForInvite(
  tenantId: string,
  payload: TestimonialInviteCreatePayload
) {
  let serviceRequest: any = null;

  const serviceRequestId = typeof payload?.serviceRequestId === 'string' ? payload.serviceRequestId.trim() : '';
  const referenceCode = typeof payload?.referenceCode === 'string' ? payload.referenceCode.trim().toUpperCase() : '';

  if (serviceRequestId && Types.ObjectId.isValid(serviceRequestId)) {
    serviceRequest = await ServiceRequest.findOne({ _id: serviceRequestId, tenantId }).lean();
  }

  if (!serviceRequest && referenceCode) {
    serviceRequest = await ServiceRequest.findOne({ tenantId, referenceCode }).lean();
  }

  return serviceRequest;
}

function sanitizeTestimonialPayload(payload: TestimonialWritePayload) {
  const data: Partial<TestimonialWritePayload> & {
    rating?: number;
    sortOrder?: number;
  } = {};

  if (typeof payload?.authorName === 'string') data.authorName = payload.authorName.trim();
  if (typeof payload?.roleLabel === 'string') data.roleLabel = payload.roleLabel.trim();
  if (typeof payload?.quote === 'string') data.quote = payload.quote.trim();

  if (payload?.rating !== undefined && payload?.rating !== null && payload?.rating !== '') {
    const rating = Number(payload.rating);
    if (!Number.isNaN(rating)) {
      const integerRating = Math.trunc(rating);
      if (integerRating < 1 || integerRating > 5) throw new Error('invalid rating');
      data.rating = integerRating;
    }
  }

  if (payload?.sortOrder !== undefined && payload?.sortOrder !== null && payload?.sortOrder !== '') {
    const order = Number(payload.sortOrder);
    if (!Number.isNaN(order)) data.sortOrder = Math.trunc(order);
  }

  if (typeof payload?.active === 'boolean') data.active = payload.active;

  return data;
}

export async function resolveTenantFromDomain(domain?: string) {
  await connectDB();

  const d = domain || process.env.DEFAULT_TENANT_DOMAIN || 'dev.local';
  const tenant = await Tenant.findOne({ domain: d }).lean();
  if (tenant?._id) return String(tenant._id);

  return interventionService.getDefaultTenantId();
}

export async function listTestimonials(tenantId: string, options: ListTestimonialsOptions = {}) {
  await connectDB();
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) return [];

  const q: { tenantId: string; active?: true } = { tenantId };
  if (options.activeOnly) q.active = true;

  return Testimonial.find(q).sort({ sortOrder: 1, createdAt: -1 }).lean();
}

export async function getTestimonial(id: string, tenantId?: string) {
  await connectDB();

  if (!Types.ObjectId.isValid(id)) return null;
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) return null;

  return Testimonial.findOne({ _id: id, tenantId }).lean();
}

export async function createTestimonial(tenantId: string, payload: TestimonialWritePayload) {
  await connectDB();

  if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

  const data = sanitizeTestimonialPayload(payload);
  if (!data.authorName || !data.quote) throw new Error('Missing fields');

  const created = await Testimonial.create({
    tenantId,
    rating: 5,
    sortOrder: 0,
    active: true,
    ...data,
  });

  return created.toObject ? created.toObject() : created;
}

export async function listTestimonialInvites(tenantId: string, options: { limit?: number } = {}) {
  await connectDB();
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) return [];

  await TestimonialInvite.updateMany(
    { tenantId, status: 'pending', expiresAt: { $lt: new Date() } },
    { $set: { status: 'expired' } }
  );

  const limit = Math.min(100, Math.max(1, Number(options?.limit ?? 30)));
  return TestimonialInvite.find({ tenantId }).sort({ createdAt: -1 }).limit(limit).lean();
}

export async function createTestimonialInvite(
  tenantId: string,
  payload: TestimonialInviteCreatePayload,
  createdByUserId?: string
) {
  await connectDB();
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

  const serviceRequest = await resolveServiceRequestForInvite(tenantId, payload);
  if (!serviceRequest) throw new Error('service request not found');
  if (serviceRequest.status !== 'completed') throw new Error('service request not completed');

  const patientId = serviceRequest?.patientId ? String(serviceRequest.patientId) : '';
  let patientName = '';

  if (patientId && Types.ObjectId.isValid(patientId)) {
    const patient = await Patient.findById(patientId).select('name').lean();
    patientName = String(patient?.name ?? '');
  }

  const expiresInDays = parseExpiresInDays(payload?.expiresInDays);
  const expiresAt = new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000);
  const token = await generateUniqueInviteToken();

  const invite = await TestimonialInvite.create({
    tenantId,
    serviceRequestId: serviceRequest._id,
    patientId: patientId || undefined,
    patientName,
    referenceCode: String(serviceRequest?.referenceCode ?? ''),
    token,
    status: 'pending',
    expiresAt,
    createdByUserId: createdByUserId || '',
  });

  return invite.toObject ? invite.toObject() : invite;
}

export async function getInviteByToken(token: string) {
  await connectDB();
  const cleanToken = String(token || '').trim();
  if (!cleanToken) return null;

  const invite = await TestimonialInvite.findOne({ token: cleanToken }).lean();
  if (!invite) return null;

  if (invite.status === 'pending' && isExpired(invite.expiresAt as Date | undefined)) {
    const updated = await TestimonialInvite.findOneAndUpdate(
      { _id: invite._id },
      { $set: { status: 'expired' } },
      { new: true }
    ).lean();
    return updated;
  }

  return invite;
}

export async function submitInviteFeedback(token: string, payload: TestimonialInviteSubmitPayload) {
  await connectDB();
  const invite = await TestimonialInvite.findOne({ token: String(token || '').trim() });

  if (!invite) throw new Error('invite not found');
  if (invite.status === 'cancelled') throw new Error('invite cancelled');
  if (invite.status === 'submitted' || invite.usedAt) throw new Error('invite already used');
  if (isExpired(invite.expiresAt)) {
    invite.status = 'expired';
    await invite.save();
    throw new Error('invite expired');
  }

  const data = sanitizeTestimonialPayload(payload as TestimonialWritePayload);
  if (!data.authorName || !data.quote) throw new Error('Missing fields');

  const created = await Testimonial.create({
    tenantId: invite.tenantId,
    authorName: data.authorName,
    roleLabel: data.roleLabel ?? '',
    quote: data.quote,
    rating: data.rating ?? 5,
    sortOrder: 0,
    active: false,
  });

  invite.status = 'submitted';
  invite.usedAt = new Date();
  invite.testimonialId = created._id;
  await invite.save();

  return {
    invite: invite.toObject ? invite.toObject() : invite,
    testimonial: created.toObject ? created.toObject() : created,
  };
}

export async function updateTestimonial(id: string, tenantId: string, payload: TestimonialWritePayload) {
  await connectDB();

  if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

  const data = sanitizeTestimonialPayload(payload);
  if (data.authorName !== undefined && !data.authorName) throw new Error('Missing fields');
  if (data.quote !== undefined && !data.quote) throw new Error('Missing fields');

  const updated = await Testimonial.findOneAndUpdate({ _id: id, tenantId }, { $set: data }, { new: true }).lean();
  if (!updated) throw new Error('not found');

  return updated;
}

export async function disableTestimonial(id: string, tenantId: string) {
  await connectDB();

  if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

  const updated = await Testimonial.findOneAndUpdate(
    { _id: id, tenantId },
    { $set: { active: false } },
    { new: true }
  ).lean();

  if (!updated) throw new Error('not found');
  return updated;
}

export async function listPublicTestimonials(domain?: string) {
  const tenantId = await resolveTenantFromDomain(domain);
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) return [];

  return Testimonial.find({ tenantId, active: true })
    .sort({ sortOrder: 1, createdAt: -1 })
    .limit(12)
    .lean();
}
