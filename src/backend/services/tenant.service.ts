import { connectDB } from '../lib/mongodb';
import { Tenant } from '../entities/tenant.entity';
import { Types } from 'mongoose';

export async function listTenants() {
	await connectDB();
	return Tenant.find().lean();
}

export async function getTenant(id: string) {
	await connectDB();
	if (!Types.ObjectId.isValid(id)) return null;
	return Tenant.findById(id).lean();
}

export async function createTenant(payload: { name: string; domain?: string }) {
	await connectDB();
	const { name, domain } = payload;
	const existing = await Tenant.findOne({ name, domain }).lean();
	if (existing) return existing;
	const t = await Tenant.create({ name, domain });
	return t.toObject ? t.toObject() : t;
}

export async function updateTenant(id: string, data: any) {
	await connectDB();
	if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');
	return Tenant.findByIdAndUpdate(id, data, { new: true }).lean();
}

export async function deleteTenant(id: string) {
	await connectDB();
	if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');
	return Tenant.findByIdAndDelete(id).lean();
}
