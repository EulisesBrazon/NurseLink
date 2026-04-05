import { connectDB } from '../lib/mongodb';
import { NurseProfile } from '../entities/nurse-profile.entity';
import { Types } from 'mongoose';

function serializeNurse(doc: any) {
  const plain = doc?.toObject ? doc.toObject() : doc;
  const user = plain?.userId && typeof plain.userId === 'object' ? plain.userId : null;
  return {
    ...plain,
    userId: user?._id ? String(user._id) : String(plain?.userId ?? ''),
    name: user?.name ?? plain?.displayName ?? '',
    email: user?.email ?? '',
    displayName: plain?.displayName ?? user?.name ?? '',
    specialties: plain?.specialties ?? [],
    showInLanding: Boolean(plain?.showInLanding),
    active: plain?.active !== false,
  };
}

export async function listNurses(tenantId?: string, options: { publicOnly?: boolean } = {}) {
	await connectDB();
	const q: any = {};
	if (tenantId && Types.ObjectId.isValid(tenantId)) q.tenantId = tenantId;
	if (options.publicOnly) {
		q.showInLanding = true;
		q.active = { $ne: false };
	}

	const docs = await NurseProfile.find(q)
		.populate({ path: 'userId', select: 'name email' })
		.sort({ createdAt: -1 })
		.lean();

	return docs.map((d: any) => serializeNurse(d));
}

export async function getNurse(id: string) {
	await connectDB();
	if (!Types.ObjectId.isValid(id)) return null;
	const doc = await NurseProfile.findById(id).populate({ path: 'userId', select: 'name email' }).lean();
	if (!doc) return null;
	return serializeNurse(doc);
}

export async function createNurse(data: {
	tenantId: string;
	userId: string;
	displayName?: string;
	bio?: string;
	yearsExperience?: number;
	phone?: string;
	zone?: string;
	photoUrl?: string;
	showInLanding?: boolean;
	specialties?: string[];
	availability?: any;
}) {
	await connectDB();
	const doc = await NurseProfile.create(data);
	return doc.toObject ? doc.toObject() : doc;
}

export async function updateNurse(id: string, data: any) {
	await connectDB();
	if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');

	const allowed: any = {};
	if (Array.isArray(data?.specialties)) allowed.specialties = data.specialties;
	if (data?.availability && typeof data.availability === 'object') allowed.availability = data.availability;
	if (typeof data?.displayName === 'string') allowed.displayName = data.displayName;
	if (typeof data?.bio === 'string') allowed.bio = data.bio;
	if (typeof data?.phone === 'string') allowed.phone = data.phone;
	if (typeof data?.zone === 'string') allowed.zone = data.zone;
	if (typeof data?.photoUrl === 'string') allowed.photoUrl = data.photoUrl;
	if (typeof data?.showInLanding === 'boolean') allowed.showInLanding = data.showInLanding;
	if (typeof data?.active === 'boolean') allowed.active = data.active;
	if (data?.yearsExperience !== undefined) {
		const years = Number(data.yearsExperience);
		if (!Number.isNaN(years)) allowed.yearsExperience = Math.max(0, years);
	}

	const updated = await NurseProfile.findByIdAndUpdate(id, { $set: allowed }, { new: true })
		.populate({ path: 'userId', select: 'name email' })
		.lean();

	return updated ? serializeNurse(updated) : null;
}

export async function getProfileByUserId(userId: string, tenantId?: string) {
	await connectDB();
	const q: any = { userId };
	if (tenantId && Types.ObjectId.isValid(tenantId)) q.tenantId = tenantId;
	return NurseProfile.findOne(q).lean();
}

export async function listPublicNurses(limit = 12) {
	const all = await listNurses(undefined, { publicOnly: true });
	return all.slice(0, Math.max(1, Math.min(24, Number(limit) || 12)));
}

export async function getScheduleForNurse(userId: string, tenantId: string, query: any = {}) {
	await connectDB();
	const profile = await NurseProfile.findOne({ userId, tenantId }).lean();
	if (!profile) return { items: [], total: 0, page: 1, per_page: 10 };
	const nurseId = String(profile._id);
	const q: any = { tenantId };
	if (Types.ObjectId.isValid(nurseId)) q.nurseId = nurseId;
	if (query.fromDate) q.scheduledDate = q.scheduledDate || {}; q.scheduledDate.$gte = new Date(query.fromDate);
	if (query.toDate) q.scheduledDate = q.scheduledDate || {}; q.scheduledDate.$lte = new Date(query.toDate);

	const pageNum = Math.max(1, Number(query?.page ?? 1));
	const limitNum = Math.max(1, Number(query?.per_page ?? 10));
	const skip = (pageNum - 1) * limitNum;
	const { ServiceRequest } = await import('../entities/service-request.entity');
	const items = await ServiceRequest.find(q).sort({ scheduledDate: 1 }).skip(skip).limit(limitNum).lean();
	const total = await ServiceRequest.countDocuments(q);
	return { items, total, page: pageNum, per_page: limitNum };
}
