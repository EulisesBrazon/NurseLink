import { Types } from 'mongoose';
import { connectDB } from '../lib/mongodb';
import { Intervention } from '../entities/intervention.entity';
import { Tenant } from '../entities/tenant.entity';

const DEFAULT_INTERVENTIONS = [
  { slug: 'acompanante', name: 'Acompañante del paciente', durationLabel: '60 min', upeCount: 20, priceFromUSD: 60, sortOrder: 10 },
  { slug: 'pie-diabetico', name: 'Cura de pie diabético', durationLabel: '45 min', upeCount: 10, priceFromUSD: 30, sortOrder: 20 },
  { slug: 'medicamento-iv', name: 'Medicamento IV', durationLabel: '45 min', upeCount: 10, priceFromUSD: 30, sortOrder: 30 },
  { slug: 'bano-cama', name: 'Baño total en cama', durationLabel: '30 min', upeCount: 10, priceFromUSD: 30, sortOrder: 40 },
  { slug: 'nutricion', name: 'Nutrición enteral', durationLabel: '45 min', upeCount: 15, priceFromUSD: 45, sortOrder: 50 },
  { slug: 'nebulizacion', name: 'Nebulizaciones', durationLabel: '12 min', upeCount: 4, priceFromUSD: 12, sortOrder: 60 },
];

function sanitizeInterventionPayload(payload: any) {
  const data: any = {};
  if (typeof payload?.slug === 'string') data.slug = payload.slug.trim().toLowerCase();
  if (typeof payload?.name === 'string') data.name = payload.name.trim();
  if (typeof payload?.description === 'string') data.description = payload.description.trim();
  if (typeof payload?.imageUrl === 'string') data.imageUrl = payload.imageUrl.trim();
  if (typeof payload?.imagePublicId === 'string') data.imagePublicId = payload.imagePublicId.trim();
  if (typeof payload?.durationLabel === 'string') data.durationLabel = payload.durationLabel.trim();
  if (payload?.upeCount !== undefined) {
    const upe = Number(payload.upeCount);
    if (!Number.isNaN(upe)) data.upeCount = Math.max(0, upe);
  }
  if (payload?.priceFromUSD !== undefined && payload?.priceFromUSD !== null && payload?.priceFromUSD !== '') {
    const price = Number(payload.priceFromUSD);
    if (!Number.isNaN(price)) data.priceFromUSD = Math.max(0, price);
  }
  if (typeof payload?.quoteOnly === 'boolean') data.quoteOnly = payload.quoteOnly;
  if (typeof payload?.visibleInHome === 'boolean') data.visibleInHome = payload.visibleInHome;
  if (typeof payload?.active === 'boolean') data.active = payload.active;
  if (payload?.sortOrder !== undefined) {
    const order = Number(payload.sortOrder);
    if (!Number.isNaN(order)) data.sortOrder = order;
  }
  return data;
}

export async function getDefaultTenantId() {
  await connectDB();
  const preferredDomain = process.env.DEFAULT_TENANT_DOMAIN || 'dev.local';
  const byDomain = await Tenant.findOne({ domain: preferredDomain }).lean();
  if (byDomain?._id) return String(byDomain._id);

  const first = await Tenant.findOne({}).sort({ createdAt: 1 }).lean();
  return first?._id ? String(first._id) : null;
}

export async function ensureDefaultInterventions(tenantId: string) {
  await connectDB();
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) return;

  const count = await Intervention.countDocuments({ tenantId });
  if (count > 0) return;

  const tenantObjectId = new Types.ObjectId(tenantId);
  await Intervention.insertMany(
    DEFAULT_INTERVENTIONS.map((item) => ({
      tenantId: tenantObjectId,
      quoteOnly: false,
      visibleInHome: true,
      active: true,
      ...item,
    }))
  );
}

export async function listInterventions(tenantId: string, options: { visibleInHome?: boolean; activeOnly?: boolean } = {}) {
  await connectDB();
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) return [];

  const q: any = { tenantId };
  if (options.activeOnly) q.active = { $ne: false };
  if (options.visibleInHome) q.visibleInHome = true;

  const docs = await Intervention.find(q).sort({ sortOrder: 1, createdAt: 1 }).lean();
  return docs;
}

export async function getIntervention(id: string, tenantId?: string) {
  await connectDB();
  if (!Types.ObjectId.isValid(id)) return null;
  const q: any = { _id: id };
  if (tenantId && Types.ObjectId.isValid(tenantId)) q.tenantId = tenantId;
  return Intervention.findOne(q).lean();
}

export async function getInterventionBySlug(tenantId: string, slug: string) {
  await connectDB();
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) return null;
  return Intervention.findOne({ tenantId, slug, active: { $ne: false } }).lean();
}

export async function createIntervention(tenantId: string, payload: any) {
  await connectDB();
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

  const data = sanitizeInterventionPayload(payload);
  if (!data.name || !data.slug) throw new Error('Missing fields');

  const doc = await Intervention.create({
    tenantId,
    quoteOnly: false,
    visibleInHome: true,
    active: true,
    ...data,
  });

  return doc.toObject ? doc.toObject() : doc;
}

export async function updateIntervention(id: string, tenantId: string, payload: any) {
  await connectDB();
  if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

  const data = sanitizeInterventionPayload(payload);
  const updated = await Intervention.findOneAndUpdate({ _id: id, tenantId }, { $set: data }, { new: true }).lean();
  if (!updated) throw new Error('not found');
  return updated;
}

export async function disableIntervention(id: string, tenantId: string) {
  await connectDB();
  if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

  const updated = await Intervention.findOneAndUpdate({ _id: id, tenantId }, { $set: { active: false } }, { new: true }).lean();
  if (!updated) throw new Error('not found');
  return updated;
}
