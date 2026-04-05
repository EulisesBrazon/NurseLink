import { Types } from 'mongoose';
import { connectDB } from '../lib/mongodb';
import { LegalContent } from '../entities/legal-content.entity';
import { Tenant } from '../entities/tenant.entity';
import * as interventionService from './intervention.service';

const DEFAULT_TERMS = `Al solicitar un servicio aceptas las condiciones de atención, validación y coordinación del equipo de enfermería.`;
const DEFAULT_POLICY = `Tus datos se utilizan únicamente para gestionar la solicitud, coordinar el servicio y cumplir obligaciones administrativas.`;

export async function resolveTenantFromDomain(domain?: string) {
  await connectDB();
  const d = domain || process.env.DEFAULT_TENANT_DOMAIN || 'dev.local';
  const tenant = await Tenant.findOne({ domain: d }).lean();
  if (tenant?._id) return String(tenant._id);
  return interventionService.getDefaultTenantId();
}

export async function getLegalContentByTenant(tenantId: string) {
  await connectDB();
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) return null;

  const doc = await LegalContent.findOne({ tenantId }).lean();
  if (doc) return doc;

  const created = await LegalContent.create({
    tenantId,
    termsOfUse: DEFAULT_TERMS,
    privacyPolicy: DEFAULT_POLICY,
  });

  return created.toObject ? created.toObject() : created;
}

export async function upsertLegalContent(tenantId: string, payload: any) {
  await connectDB();
  if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

  const termsOfUse = typeof payload?.termsOfUse === 'string' ? payload.termsOfUse : DEFAULT_TERMS;
  const privacyPolicy = typeof payload?.privacyPolicy === 'string' ? payload.privacyPolicy : DEFAULT_POLICY;

  const updated = await LegalContent.findOneAndUpdate(
    { tenantId },
    { $set: { termsOfUse, privacyPolicy } },
    { new: true, upsert: true }
  ).lean();

  return updated;
}

export async function getPublicLegalContent(domain?: string) {
  const tenantId = await resolveTenantFromDomain(domain);
  if (!tenantId) {
    return {
      tenantId: null,
      termsOfUse: DEFAULT_TERMS,
      privacyPolicy: DEFAULT_POLICY,
    };
  }

  const legal = await getLegalContentByTenant(tenantId);
  if (!legal) {
    return {
      tenantId,
      termsOfUse: DEFAULT_TERMS,
      privacyPolicy: DEFAULT_POLICY,
    };
  }

  return {
    tenantId,
    termsOfUse: legal.termsOfUse || DEFAULT_TERMS,
    privacyPolicy: legal.privacyPolicy || DEFAULT_POLICY,
  };
}
