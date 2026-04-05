import { connectDB } from '../lib/mongodb';
import { Patient } from '../entities/patient.entity';
import { Types } from 'mongoose';

function toText(value: any) {
	return typeof value === 'string' ? value.trim() : '';
}

function composeFullName(firstName: string, lastName: string, fallbackName = '') {
	const full = `${firstName} ${lastName}`.trim();
	return full || fallbackName.trim();
}

function buildPatientPayload(data: any, { requireName = false }: { requireName?: boolean } = {}) {
	const firstName = toText(data?.firstName);
	const lastName = toText(data?.lastName);
	const fallbackName = toText(data?.name);
	const name = composeFullName(firstName, lastName, fallbackName);

	if (requireName && !name) throw new Error('missing patient name');

	const payload: any = {};
	if (firstName || data?.firstName !== undefined) payload.firstName = firstName;
	if (lastName || data?.lastName !== undefined) payload.lastName = lastName;
	if (name) payload.name = name;
	if (data?.name !== undefined && !name) payload.name = '';
	if (data?.phone !== undefined) payload.phone = toText(data.phone);
	if (data?.address !== undefined) payload.address = toText(data.address);
	if (data?.description !== undefined) payload.description = toText(data.description);

	return payload;
}

export async function listPatients(tenantId?: string) {
	await connectDB();
	const q: any = {};
	if (tenantId && Types.ObjectId.isValid(tenantId)) q.tenantId = tenantId;
	return Patient.find(q).lean();
}

export async function getPatient(id: string) {
	await connectDB();
	if (!Types.ObjectId.isValid(id)) return null;
	return Patient.findById(id).lean();
}

export async function createPatient(data: { tenantId: string; name: string; phone?: string; address?: string }) {
	await connectDB();
	const payload = buildPatientPayload(data, { requireName: true });
	const doc = await Patient.create({
		tenantId: data.tenantId,
		...payload,
	});
	return doc.toObject ? doc.toObject() : doc;
}

export async function updatePatient(id: string, data: any) {
	await connectDB();
	if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');

	const current = await Patient.findById(id).lean();
	if (!current) return null;

	const payload = buildPatientPayload({
		firstName: data?.firstName ?? current.firstName,
		lastName: data?.lastName ?? current.lastName,
		name: data?.name ?? current.name,
		phone: data?.phone ?? current.phone,
		address: data?.address ?? current.address,
		description: data?.description ?? current.description,
	});

	if (!payload.name) throw new Error('missing patient name');

	return Patient.findByIdAndUpdate(id, payload, { new: true }).lean();
}
