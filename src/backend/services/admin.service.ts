import { connectDB } from '../lib/mongodb';
import { Tenant } from '../entities/tenant.entity';
import { NurseProfile } from '../entities/nurse-profile.entity';
import { Patient } from '../entities/patient.entity';
import { ServiceRequest } from '../entities/service-request.entity';
import { AuditLog } from '../entities/audit-log.entity';
import { User } from '../entities/user.entity';
import * as tenantService from './tenant.service';
import * as authService from './auth.service';
import * as srService from './service-request.service';
import * as paymentService from './payment.service';

export async function listTenants(params: any = {}) {
  await connectDB();
  const page = Math.max(1, Number(params?.page ?? 1));
  const per_page = Math.max(1, Number(params?.per_page ?? 20));
  const q: any = {};
  if (params.q) q.name = { $regex: params.q, $options: 'i' };

  const items = await Tenant.find(q).skip((page - 1) * per_page).limit(per_page).lean();
  const total = await Tenant.countDocuments(q);

  // Compute simple counts per tenant (note: for large scale use aggregation)
  const withCounts = await Promise.all(
    items.map(async (t: any) => {
      const tenantId = String(t._id);
      const [nurses, patients, pendingRequests] = await Promise.all([
        NurseProfile.countDocuments({ tenantId }),
        Patient.countDocuments({ tenantId }),
        ServiceRequest.countDocuments({ tenantId, status: 'pending' }),
      ]);
      return { ...t, counts: { nurses, patients, pendingRequests } };
    })
  );

  return { total, page, per_page, items: withCounts };
}

export async function getTenantDetail(tenantId: string, opts: any = {}) {
  await connectDB();
  const t = await tenantService.getTenant(tenantId);
  if (!t) return null;
  const counts = {
    nurses: await NurseProfile.countDocuments({ tenantId }),
    patients: await Patient.countDocuments({ tenantId }),
    pendingRequests: await ServiceRequest.countDocuments({ tenantId, status: 'pending' }),
    totalSRs: await ServiceRequest.countDocuments({ tenantId }),
  };
  const financial = { balance: 0, revenueTotal: 0, refundsTotal: 0 };
  return { ...t, counts, financial };
}

export async function createTenant(payload: any, actor: any) {
  await connectDB();
  const t = await tenantService.createTenant(payload);
  // record audit
  try {
    await AuditLog.create({ actorId: actor?.userId ?? 'unknown', actorRole: actor?.role ?? 'SuperAdmin', action: 'tenant.create', target: { type: 'tenant', id: String(t._id) }, meta: { name: t.name } });
  } catch (err) {}
  return t;
}

export async function updateTenant(tenantId: string, payload: any, actor: any) {
  await connectDB();
  const updated = await tenantService.updateTenant(tenantId, payload);
  try { await AuditLog.create({ actorId: actor?.userId, actorRole: actor?.role, action: 'tenant.update', target: { type: 'tenant', id: tenantId }, meta: { payload } }); } catch (err) {}
  return updated;
}

export async function deleteTenant(tenantId: string, opts: any = {}, actor: any) {
  await connectDB();
  if (opts.hard) {
    // hard delete
    const removed = await tenantService.deleteTenant(tenantId);
    try { await AuditLog.create({ actorId: actor?.userId, actorRole: actor?.role, action: 'tenant.delete.hard', target: { type: 'tenant', id: tenantId }, meta: { reason: opts.reason } }); } catch (err) {}
    return removed;
  }
  // soft-delete: set status field if exists, else remove
  const updated = await tenantService.updateTenant(tenantId, { deletedAt: new Date(), status: 'deleted' });
  try { await AuditLog.create({ actorId: actor?.userId, actorRole: actor?.role, action: 'tenant.delete.soft', target: { type: 'tenant', id: tenantId }, meta: { reason: opts.reason } }); } catch (err) {}
  return updated;
}

export async function inviteTenantAdmin(tenantId: string, payload: any, actor: any) {
  await connectDB();
  const created = await authService.createUser({
    name: payload?.name,
    email: payload?.email,
    password: payload?.password ?? `Temp#${Math.random().toString(36).slice(2, 10)}`,
    tenantId,
    role: 'AdminTenant',
  });
  await AuditLog.create({ actorId: actor?.userId, actorRole: actor?.role, action: 'tenant.invite_admin', target: { type: 'tenant', id: tenantId }, meta: { userId: String((created as any)?._id ?? '') } });
  return created;
}

export async function listUsers(filters: any = {}) {
  await connectDB();
  const page = Math.max(1, Number(filters?.page ?? 1));
  const per_page = Math.max(1, Number(filters?.per_page ?? 20));
  const q: any = {};
  if (filters?.tenantId) q.tenantId = filters.tenantId;
  if (filters?.role) q.role = filters.role;
  if (filters?.q) q.$or = [
    { name: { $regex: filters.q, $options: 'i' } },
    { email: { $regex: filters.q, $options: 'i' } },
  ];

  const [items, total] = await Promise.all([
    User.find(q).sort({ createdAt: -1 }).skip((page - 1) * per_page).limit(per_page).lean(),
    User.countDocuments(q),
  ]);

  return { total, page, per_page, items };
}

export async function getUser(userId: string) {
  await connectDB();
  return User.findById(userId).lean();
}

export async function inviteUser(payload: any, actor: any) {
  await connectDB();
  const created = await authService.createUser({
    name: payload?.name,
    email: payload?.email,
    password: payload?.password ?? `Temp#${Math.random().toString(36).slice(2, 10)}`,
    tenantId: payload?.tenantId,
    role: payload?.role ?? 'Client',
  });
  await AuditLog.create({ actorId: actor?.userId, actorRole: actor?.role, action: 'user.invite', target: { type: 'user', id: String((created as any)?._id ?? '') }, meta: { payload: { role: payload?.role, tenantId: payload?.tenantId } } });
  return created;
}

export async function updateUser(userId: string, payload: any, actor: any) {
  await connectDB();
  const allowed: any = {};
  if (typeof payload?.name === 'string') allowed.name = payload.name;
  if (typeof payload?.email === 'string') allowed.email = payload.email;
  if (typeof payload?.role === 'string') allowed.role = payload.role;
  const u = await User.findByIdAndUpdate(userId, { $set: allowed }, { new: true }).lean();
  await AuditLog.create({ actorId: actor?.userId, actorRole: actor?.role, action: 'user.update', target: { type: 'user', id: userId }, meta: { payload: allowed } });
  return u;
}

export async function deleteUser(userId: string, opts: any = {}, actor: any) {
  await connectDB();
  const res = await User.findByIdAndDelete(userId).lean();
  await AuditLog.create({ actorId: actor?.userId, actorRole: actor?.role, action: 'user.delete.soft', target: { type: 'user', id: userId }, meta: { opts } });
  return res;
}

export async function listServiceRequests(filters: any = {}) {
  await connectDB();
  return srService.listServiceRequests(filters?.tenantId, filters || {});
}

export async function cancelServiceRequest(id: string, dto: any, actor: any) {
  await connectDB();
  const sr = await srService.getServiceRequest(id);
  if (!sr) throw new Error('not_found');
  if (sr.status === 'completed') throw new Error('invalid_state');
  const updated = await srService.updateServiceStatus(id, 'cancelled');
  let refundResult: any = null;
  try {
    if (dto.refund && sr.paymentId && paymentService.rejectPayment) {
      refundResult = await paymentService.rejectPayment(String(sr.paymentId), dto.reason);
    }
  } catch (err) {
    // log but don't fail the cancel operation
    refundResult = { error: String(err) };
  }
  try { await AuditLog.create({ actorId: actor?.userId, actorRole: actor?.role, action: 'serviceRequest.cancel.forced', target: { type: 'serviceRequest', id }, meta: { dto, refundResult } }); } catch (err) {}
  return { updated, refundResult };
}

export async function reassignServiceRequest(id: string, dto: any, actor: any) {
  await connectDB();
  // minimal: call existing assign function
  if (!dto || !dto.newNurseId) throw new Error('invalid_payload');
  const updated = await srService.assignNurse(id, dto.newNurseId);
  try { await AuditLog.create({ actorId: actor?.userId, actorRole: actor?.role, action: 'serviceRequest.reassign', target: { type: 'serviceRequest', id }, meta: { dto } }); } catch (err) {}
  return updated;
}

export async function refundServiceRequest(id: string, dto: any, actor: any) {
  await connectDB();
  // placeholder to call payment refund flow (not present) -> use rejectPayment if paymentId
  const sr = await srService.getServiceRequest(id);
  if (!sr) throw new Error('not_found');
  let refundResult = null;
  if (sr.paymentId && paymentService.rejectPayment) {
    refundResult = await paymentService.rejectPayment(String(sr.paymentId), dto.reason);
  } else {
    throw new Error('no_payment');
  }
  try { await AuditLog.create({ actorId: actor?.userId, actorRole: actor?.role, action: 'serviceRequest.refund.forced', target: { type: 'serviceRequest', id }, meta: { dto, refundResult } }); } catch (err) {}
  return refundResult;
}

export async function getGlobalMetrics(query: any = {}) {
  await connectDB();
  // basic metrics using counts (expensive; use aggregations in production)
  const totalTenants = await Tenant.countDocuments();
  const totalNurses = await NurseProfile.countDocuments();
  const totalPatients = await Patient.countDocuments();
  const totalSRs = await ServiceRequest.countDocuments();
  const srByStatusAgg: any = await ServiceRequest.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]);
  const srByStatus: Record<string, number> = {};
  srByStatusAgg.forEach((r: any) => (srByStatus[r._id] = r.count));
  return { totalTenants, totalNurses, totalPatients, totalSRs, srByStatus, revenueTotal: 0, refundsTotal: 0, avgUPE: { diurno: 0, nocturno: 0 } };
}

export async function listAuditLogs(query: any = {}) {
  await connectDB();
  const q: any = {};
  if (query.actorId) q.actorId = query.actorId;
  if (query.action) q.action = query.action;
  const page = Math.max(1, Number(query?.page ?? 1));
  const per_page = Math.max(1, Number(query?.per_page ?? 50));
  const items = await AuditLog.find(q).sort({ timestamp: -1 }).skip((page - 1) * per_page).limit(per_page).lean();
  const total = await AuditLog.countDocuments(q);
  return { total, page, per_page, items };
}
