import { connectDB } from '../lib/mongodb';
import { ServiceRequest } from '../entities/service-request.entity';
import { Intervention } from '../entities/intervention.entity';
import { NurseProfile } from '../entities/nurse-profile.entity';
import { Types } from 'mongoose';
import { ChecklistItem } from '../entities/checklist-item.entity';
import { sendWhatsAppNotification } from './notification.service';
import { Patient } from '../entities/patient.entity';
import { Tenant } from '../entities/tenant.entity';
import { listActiveFeesForTenant } from './fee.service';

function toIdString(value: any) {
	if (!value) return '';
	if (typeof value === 'object' && value._id) return String(value._id);
	return String(value);
}

const REFERENCE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function createReferenceCandidate(length = 8) {
	let out = '';
	for (let i = 0; i < length; i += 1) {
		out += REFERENCE_ALPHABET[Math.floor(Math.random() * REFERENCE_ALPHABET.length)];
	}
	return out;
}

async function buildUniqueReferenceCode(maxAttempts = 10) {
	for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
		const candidate = createReferenceCandidate(8);
		const exists = await ServiceRequest.exists({ referenceCode: candidate });
		if (!exists) return candidate;
	}
	throw new Error('failed to generate reference code');
}

function escapeRegex(input: string) {
	return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

async function enrichServiceRequests(items: any[]) {
	if (!Array.isArray(items) || items.length === 0) return [];

	const requestIds = Array.from(
		new Set(
			items
				.map((it) => toIdString(it?._id ?? it?.id))
				.filter((id) => id && Types.ObjectId.isValid(id))
		)
	).map((id) => new Types.ObjectId(id));

	const patientIds = Array.from(
		new Set(
			items
				.map((it) => toIdString(it?.patientId))
				.filter((id) => id && Types.ObjectId.isValid(id))
		)
	).map((id) => new Types.ObjectId(id));

	const nurseIds = Array.from(
		new Set(
			items
				.map((it) => toIdString(it?.nurseId))
				.filter((id) => id && Types.ObjectId.isValid(id))
		)
	).map((id) => new Types.ObjectId(id));

	const interventionIds = Array.from(
		new Set(
			items
				.map((it) => toIdString(it?.interventionId))
				.filter((id) => id && Types.ObjectId.isValid(id))
		)
	).map((id) => new Types.ObjectId(id));

	const [patients, nurses, interventions, checklistItems] = await Promise.all([
		patientIds.length
			? Patient.find({ _id: { $in: patientIds } }).select('_id name').lean()
			: Promise.resolve([]),
		nurseIds.length
			? NurseProfile.find({ _id: { $in: nurseIds } })
					.select('_id displayName userId')
					.populate({ path: 'userId', select: 'name email' })
					.lean()
			: Promise.resolve([]),
		interventionIds.length
			? Intervention.find({ _id: { $in: interventionIds } }).select('_id name description durationLabel quoteOnly').lean()
			: Promise.resolve([]),
		requestIds.length
			? ChecklistItem.find({ serviceRequestId: { $in: requestIds } }).select('_id serviceRequestId label completed').lean()
			: Promise.resolve([]),
	]);

	const patientById = new Map<string, string>();
	for (const p of patients as any[]) {
		patientById.set(String(p._id), String(p.name ?? ''));
	}

	const nurseById = new Map<string, { name: string; email: string }>();
	for (const n of nurses as any[]) {
		const user = n?.userId && typeof n.userId === 'object' ? n.userId : null;
		nurseById.set(String(n._id), {
			name: String(user?.name ?? n?.displayName ?? ''),
			email: String(user?.email ?? ''),
		});
	}

	const interventionById = new Map<string, any>();
	for (const i of interventions as any[]) {
		interventionById.set(String(i._id), i);
	}

	const checklistByRequestId = new Map<string, any[]>();
	for (const c of checklistItems as any[]) {
		const requestId = String(c.serviceRequestId);
		const list = checklistByRequestId.get(requestId) ?? [];
		list.push(c);
		checklistByRequestId.set(requestId, list);
	}

	return items.map((it) => {
		const requestId = toIdString(it?._id ?? it?.id);
		const patientId = toIdString(it?.patientId);
		const nurseId = toIdString(it?.nurseId);
		const interventionId = toIdString(it?.interventionId);
		const nurse = nurseById.get(nurseId);
		const intervention = interventionById.get(interventionId);
		return {
			...(it?.toObject ? it.toObject() : it),
			patientName: patientById.get(patientId) ?? it?.patientName ?? patientId,
			nurseName: nurse?.name ?? it?.nurseName ?? '',
			nurseEmail: nurse?.email ?? it?.nurseEmail ?? '',
			interventionName: intervention?.name ?? it?.interventionName ?? '',
			interventionDescription: intervention?.description ?? it?.interventionDescription ?? '',
			durationLabel: intervention?.durationLabel ?? it?.durationLabel ?? '',
			quoteOnly: Boolean(intervention?.quoteOnly ?? it?.quoteOnly),
			checklistItems: checklistByRequestId.get(requestId) ?? it?.checklistItems ?? [],
		};
	});
}

export async function createServiceRequest(payload: any) {
	await connectDB();
	let tenantId = payload?.tenantId;
	let patientId = payload?.patientId;
	let interventionId = payload?.interventionId;
	const scheduledDate = payload?.scheduledDate;
	const shift = payload?.shift === 'nocturno' ? 'nocturno' : 'diurno';

	const isPublicFlow = !patientId;

	if (!tenantId || !Types.ObjectId.isValid(tenantId)) {
		const domain = payload?.domain || process.env.DEFAULT_TENANT_DOMAIN || 'dev.local';
		const tenantByDomain = await Tenant.findOne({ domain }).lean();
		if (tenantByDomain?._id) tenantId = String(tenantByDomain._id);
	}

	if (!tenantId || !Types.ObjectId.isValid(tenantId)) {
		const firstTenant = await Tenant.findOne({}).sort({ createdAt: 1 }).lean();
		if (firstTenant?._id) tenantId = String(firstTenant._id);
	}

	if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');

	let intervention: any = null;
	if (interventionId && Types.ObjectId.isValid(interventionId)) {
		intervention = await Intervention.findById(interventionId).lean();
	} else if (typeof interventionId === 'string') {
		intervention = await Intervention.findOne({ tenantId, slug: interventionId, active: { $ne: false } }).lean();
		if (intervention?._id) interventionId = String(intervention._id);
	}

	if (!intervention || !interventionId || !Types.ObjectId.isValid(interventionId)) throw new Error('invalid interventionId');

	if (!patientId || !Types.ObjectId.isValid(patientId)) {
		if (!payload?.patientName) throw new Error('invalid patientId');
		if (isPublicFlow && payload?.acceptedTerms !== true) throw new Error('must accept terms');

		const createdPatient = await Patient.create({
			tenantId,
			name: String(payload.patientName).trim(),
			phone: payload?.phone ? String(payload.phone).trim() : '',
			address: payload?.address ? String(payload.address).trim() : '',
		});
		patientId = String(createdPatient._id);
	}

	if (!scheduledDate) throw new Error('missing scheduledDate');

	const upeCount = Number(intervention?.upeCount ?? 1);
	const baseByUpe = upeCount * (shift === 'nocturno' ? 5 : 3);
	const baseAmountUSD = intervention?.quoteOnly
		? 0
		: Number(intervention?.priceFromUSD ?? baseByUpe);

	const activeFees = await listActiveFeesForTenant(String(tenantId));
	const appliedFees = (activeFees || []).map((fee: any) => {
		const type = fee?.type === 'percent' ? 'percent' : 'fixed';
		const value = Number(fee?.value ?? 0);
		const amountUSD = type === 'percent'
			? (baseAmountUSD * value) / 100
			: value;
		return {
			feeId: fee?._id,
			name: fee?.name ?? 'Fee',
			type,
			value,
			amountUSD: Number(amountUSD.toFixed(2)),
		};
	});

	const feesTotalUSD = Number(appliedFees.reduce((acc: number, fee: any) => acc + Number(fee.amountUSD || 0), 0).toFixed(2));
	const totalUSD = Number((baseAmountUSD + feesTotalUSD).toFixed(2));

	for (let attempt = 0; attempt < 6; attempt += 1) {
		const referenceCode = await buildUniqueReferenceCode();
		try {
			const sr = await ServiceRequest.create({
				tenantId,
				patientId,
				interventionId,
				scheduledDate: new Date(scheduledDate),
				shift,
				upeCount,
				acceptedTerms: payload?.acceptedTerms === true,
				baseAmountUSD: Number(baseAmountUSD.toFixed(2)),
				feesTotalUSD,
				totalUSD,
				appliedFees,
				referenceCode,
			});
			return sr.toObject ? sr.toObject() : sr;
		} catch (err: any) {
			const isDuplicateRef = err?.code === 11000 && Boolean(err?.keyPattern?.referenceCode);
			if (!isDuplicateRef) throw err;
		}
	}

	throw new Error('failed to generate reference code');
}

export async function getServiceRequest(id: string) {
	await connectDB();
	if (!Types.ObjectId.isValid(id)) return null;
	const doc = await ServiceRequest.findById(id).lean();
	if (!doc) return null;
	const [enriched] = await enrichServiceRequests([doc]);
	return enriched ?? doc;
}

export async function listServiceRequests(tenantId?: string, filters: any = {}) {
	await connectDB();
	const q: any = {};
	if (tenantId && Types.ObjectId.isValid(tenantId)) q.tenantId = tenantId;
	if (filters) {
		if (filters.status) q.status = filters.status;
		if (filters.nurseId) q.nurseId = filters.nurseId;
		if (filters.patientId) q.patientId = filters.patientId;
		if (filters.shift) q.shift = filters.shift;
		if (filters.fromDate) {
			const d = new Date(filters.fromDate);
			if (!isNaN(d.getTime())) {
				q.scheduledDate = q.scheduledDate || {};
				q.scheduledDate.$gte = d;
			}
		}
		if (filters.toDate) {
			const d = new Date(filters.toDate);
			if (!isNaN(d.getTime())) {
				q.scheduledDate = q.scheduledDate || {};
				q.scheduledDate.$lte = d;
			}
		}

		// Full-text / quick search (search by SR id or patient name)
		if (filters.q) {
			const qstr = String(filters.q).trim();
			const orClauses: any[] = [];
			orClauses.push({ referenceCode: { $regex: `^${escapeRegex(qstr)}$`, $options: 'i' } });
			if (Types.ObjectId.isValid(qstr)) {
				try { orClauses.push({ _id: new Types.ObjectId(qstr) }); } catch (_) {}
			}
			// search patients by name within tenant
			try {
				const pFilter: any = { name: { $regex: qstr, $options: 'i' } };
				if (tenantId && Types.ObjectId.isValid(tenantId)) pFilter.tenantId = tenantId;
				const pts = await Patient.find(pFilter).select('_id').lean();
				if (pts && pts.length) orClauses.push({ patientId: { $in: pts.map((p: any) => p._id) } });
			} catch (_) {}
			if (orClauses.length) {
				q.$or = (q.$or || []).concat(orClauses);
			}
		}
	}

	const pageNum = Math.max(1, Number(filters?.page ?? 1));
	const limitNum = Math.max(1, Number(filters?.limit ?? 20));
	const skip = (pageNum - 1) * limitNum;

	// sorting: allow a few safe fields
	const allowedSortFields = ['scheduledDate', 'status', 'createdAt', 'upeCount'];
	let sortObj: any = { scheduledDate: -1 };
	if (filters?.sort_by && allowedSortFields.includes(String(filters.sort_by))) {
		const dir = String(filters.sort_dir) === 'asc' ? 1 : -1;
		sortObj = { [String(filters.sort_by)]: dir };
	}
	const items = await ServiceRequest.find(q).sort(sortObj).skip(skip).limit(limitNum).lean();
	const total = await ServiceRequest.countDocuments(q);
	const totalPages = Math.max(1, Math.ceil(total / limitNum));
	const enrichedItems = await enrichServiceRequests(items);
	return { items: enrichedItems, total, page: pageNum, limit: limitNum, totalPages };
}

export async function assignNurse(serviceId: string, nurseId: string) {
	await connectDB();
	if (!Types.ObjectId.isValid(serviceId) || !Types.ObjectId.isValid(nurseId)) throw new Error('invalid id');
	return ServiceRequest.findByIdAndUpdate(serviceId, { nurseId, status: 'assigned' }, { new: true }).lean();
}

export async function updateServiceStatus(serviceId: string, status: string) {
	await connectDB();
	if (!Types.ObjectId.isValid(serviceId)) throw new Error('invalid id');
	return ServiceRequest.findByIdAndUpdate(serviceId, { status }, { new: true }).lean();
}

export async function updateChecklistItemsByServiceId(serviceId: string, dto: any) {
	await connectDB();
	if (!Types.ObjectId.isValid(serviceId)) throw new Error('invalid id');

	const service = await ServiceRequest.findById(serviceId).lean();
	if (!service) throw new Error('not found');

	const results: any[] = [];
	for (const it of dto?.items || []) {
		if (!it?.itemId || !Types.ObjectId.isValid(String(it.itemId))) continue;
		const updated = await ChecklistItem.findOneAndUpdate(
			{ _id: String(it.itemId), serviceRequestId: serviceId },
			{ $set: { completed: !!it.completed } },
			{ new: true }
		).lean();
		if (updated) results.push(updated);
	}

	return { updated: results.length > 0, checklist: results };
}

// --- Nurse-specific service functions for dashboard ---
export async function listForNurse(tenantId: string, nurseId: string, query: any = {}) {
	await connectDB();
	const filters: any = { ...query };
	if (tenantId && Types.ObjectId.isValid(tenantId)) filters.tenantId = tenantId;
	if (nurseId && Types.ObjectId.isValid(nurseId)) filters.nurseId = nurseId;
	return listServiceRequests(tenantId, filters);
}

export async function getByIdForNurse(tenantId: string, nurseId: string, requestId: string) {
	await connectDB();
	if (!Types.ObjectId.isValid(requestId)) return null;
	const sr = await ServiceRequest.findById(requestId).lean();
	if (!sr) return null;
	if (tenantId && String(sr.tenantId) !== String(tenantId)) return null;
	// Allow read if assigned to nurse
	if (sr.nurseId && String(sr.nurseId) !== String(nurseId)) throw new Error('forbidden');
	return sr;
}

export async function updateStatusForNurse(tenantId: string, nurseId: string, requestId: string, dto: any) {
	await connectDB();
	if (!Types.ObjectId.isValid(requestId)) throw new Error('invalid id');
	const sr = await ServiceRequest.findById(requestId);
	if (!sr) throw new Error('not_found');
	if (tenantId && String(sr.tenantId) !== String(tenantId)) throw new Error('not_found');
	if (!sr.nurseId || String(sr.nurseId) !== String(nurseId)) throw new Error('forbidden');

	const current = String(sr.status);
	const next = String(dto.status);
	const allowedTransitions: Record<string, string[]> = {
		pending: ['validated','assigned','cancelled'],
		validated: ['assigned','cancelled'],
		assigned: ['in_progress','cancelled'],
		in_progress: ['completed','cancelled'],
		completed: [],
		cancelled: []
	};

	const allowed = allowedTransitions[current] || [];
	if (!allowed.includes(next)) throw new Error('invalid_transition');

	sr.status = next as any;
	await sr.save();

	// Optional: notify client/admin
	try { await sendWhatsAppNotification('client-phone', `Status updated to ${next}`); } catch(_){}

	return sr.toObject ? sr.toObject() : sr;
}

export async function updateChecklistItemsForNurse(tenantId: string, nurseId: string, requestId: string, dto: any) {
	await connectDB();
	if (!Types.ObjectId.isValid(requestId)) throw new Error('invalid id');
	const sr = await ServiceRequest.findById(requestId).lean();
	if (!sr) throw new Error('not_found');
	if (tenantId && String(sr.tenantId) !== String(tenantId)) throw new Error('not_found');
	if (!sr.nurseId || String(sr.nurseId) !== String(nurseId)) throw new Error('forbidden');

	const results: any[] = [];
	for (const it of dto.items || []) {
		const q: any = { _id: it.itemId, serviceRequestId: requestId };
		const update = { completed: !!it.completed } as any;
		if (it.comment) update['comment'] = it.comment;
		const r = await ChecklistItem.findOneAndUpdate(q, update, { new: true, upsert: false }).lean();
		if (r) results.push(r);
	}

	return { updated: results.length > 0, checklist: results };
}

export async function addEvidenceForNurse(tenantId: string, nurseId: string, requestId: string, files: any[]) {
	// Minimal stub: in future persist attachments and link to ServiceRequest
	return { uploaded: true, attachments: files || [] };
}
