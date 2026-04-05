import bcrypt from 'bcryptjs';
import { connectDB } from '../lib/mongodb';
import { User } from '../entities/user.entity';
import { signAccess, signRefresh, verifyRefresh } from '../lib/jwt';
import { Types } from 'mongoose';

export async function registerUser({ name, email, password, tenantId, role = 'Client' }: { name: string; email: string; password: string; tenantId?: string; role?: string }) {
	await connectDB();
	const tenantObjId = tenantId && Types.ObjectId.isValid(tenantId) ? new Types.ObjectId(tenantId) : undefined;
	const query: any = { email };
	if (tenantObjId) query.tenantId = tenantObjId;
	const existing = await User.findOne(query);
	if (existing) throw new Error('User already exists for this tenant');

	const passwordHash = await bcrypt.hash(password, 12);
	const doc = await User.create({ name, email, passwordHash, tenantId: tenantObjId, role });

	const payload = { userId: doc._id.toString(), role: doc.role, tenantId: doc.tenantId ? String(doc.tenantId) : undefined };
	const access = signAccess(payload);
	const refresh = signRefresh(payload);

	return { user: doc.toObject ? doc.toObject() : doc, access, refresh };
}

export async function createUser({ name, email, password, tenantId, role = 'Client' }: { name: string; email: string; password: string; tenantId?: string; role?: string }) {
	await connectDB();
	const tenantObjId = tenantId && Types.ObjectId.isValid(tenantId) ? new Types.ObjectId(tenantId) : undefined;
	const query: any = { email };
	if (tenantObjId) query.tenantId = tenantObjId;
	const existing = await User.findOne(query);
	if (existing) throw new Error('User already exists for this tenant');

	const passwordHash = await bcrypt.hash(password, 12);
	const doc = await User.create({ name, email, passwordHash, tenantId: tenantObjId, role });
	return doc.toObject ? doc.toObject() : doc;
}

export async function loginUser({ email, password, tenantId }: { email: string; password: string; tenantId?: string }) {
	await connectDB();
	const tenantObjId = tenantId && Types.ObjectId.isValid(tenantId) ? new Types.ObjectId(tenantId) : undefined;
	const query: any = { email };
	if (tenantObjId) query.tenantId = tenantObjId;
	const user = await User.findOne(query);
	if (!user) throw new Error('Invalid credentials');

	const ok = await bcrypt.compare(password, user.passwordHash || '');
	if (!ok) throw new Error('Invalid credentials');

	const payload = { userId: user._id.toString(), role: user.role, tenantId: user.tenantId ? String(user.tenantId) : undefined };
	const access = signAccess(payload);
	const refresh = signRefresh(payload);

	return { user: user.toObject ? user.toObject() : user, access, refresh };
}

export function verifyRefreshToken(token: string) {
	try {
		return verifyRefresh(token);
	} catch (err) {
		return null;
	}
}
