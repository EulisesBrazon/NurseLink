import { Types } from 'mongoose';
import { connectDB } from '../lib/mongodb';
import { FeeConfig } from '../entities/fee-config.entity';

function sanitizeFeePayload(payload: any) {
  const data: any = {};
  if (typeof payload?.name === 'string') data.name = payload.name.trim();
  if (payload?.type !== undefined) data.type = 'percent';
  if (payload?.calculationMode === 'above_base' || payload?.calculationMode === 'below_base') {
    data.calculationMode = payload.calculationMode;
  }
  if (payload?.value !== undefined) {
    const v = Number(payload.value);
    if (!Number.isNaN(v)) data.value = Math.max(0, v);
  }
  if (typeof payload?.description === 'string') data.description = payload.description.trim();
  if (typeof payload?.active === 'boolean') data.active = payload.active;
  if (payload?.sortOrder !== undefined) {
    const s = Number(payload.sortOrder);
    if (!Number.isNaN(s)) data.sortOrder = s;
  }
  return data;
}

export async function listFees(tenantId: string, options: { activeOnly?: boolean } = {}) {
  await connectDB();
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) return [];

  const q: any = { tenantId };
  if (options.activeOnly) q.active = true;

  return FeeConfig.find(q).sort({ sortOrder: 1, createdAt: 1 }).lean();
}

export async function listActiveFeesForTenant(tenantId: string) {
  return listFees(tenantId, { activeOnly: true });
}

export async function createFee(tenantId: string, payload: any) {
  await connectDB();
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

  const data = sanitizeFeePayload(payload);
  if (!data.name || data.value === undefined) throw new Error('Missing fields');
  if (data.value > 100) throw new Error('invalid percent value');

  const created = await FeeConfig.create({
    tenantId,
    type: 'percent',
    calculationMode: 'above_base',
    active: true,
    locked: false,
    lockedReason: '',
    sortOrder: 0,
    ...data,
  });

  return created.toObject ? created.toObject() : created;
}

export async function updateFee(id: string, tenantId: string, payload: any) {
  await connectDB();
  if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

  const current = await FeeConfig.findOne({ _id: id, tenantId }).lean();
  if (!current) throw new Error('not found');
  if (current?.locked) throw new Error('fee_locked');

  const data = sanitizeFeePayload(payload);
  if (data.value !== undefined && data.value > 100) throw new Error('invalid percent value');
  data.type = 'percent';

  const updated = await FeeConfig.findOneAndUpdate(
    { _id: id, tenantId },
    { $set: data },
    { new: true }
  ).lean();

  if (!updated) throw new Error('not found');
  return updated;
}

export async function disableFee(id: string, tenantId: string) {
  await connectDB();
  if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

  const current = await FeeConfig.findOne({ _id: id, tenantId }).lean();
  if (!current) throw new Error('not found');
  if (current?.locked) throw new Error('fee_locked');

  const updated = await FeeConfig.findOneAndUpdate(
    { _id: id, tenantId },
    { $set: { active: false } },
    { new: true }
  ).lean();

  if (!updated) throw new Error('not found');
  return updated;
}
