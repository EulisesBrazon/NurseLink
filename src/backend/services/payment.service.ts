import { connectDB } from '../lib/mongodb';
import { Payment } from '../entities/payment.entity';
import { ServiceRequest } from '../entities/service-request.entity';
import { Types } from 'mongoose';

export async function createPayment(payload: any) {
	await connectDB();
	const { tenantId, serviceRequestId, amount, method } = payload;
	if (!tenantId || !Types.ObjectId.isValid(tenantId)) throw new Error('invalid tenantId');
	if (!serviceRequestId || !Types.ObjectId.isValid(serviceRequestId)) throw new Error('invalid serviceRequestId');
	const sr = await ServiceRequest.findById(serviceRequestId).lean();
	if (!sr) throw new Error('service request not found');
	const payment = await Payment.create({
		tenantId,
		serviceRequestId,
		amount,
		method,
		status: 'pending',
	});
	return payment.toObject ? payment.toObject() : payment;
}

export async function getPayment(id: string) {
	await connectDB();
	if (!Types.ObjectId.isValid(id)) return null;
	return Payment.findById(id).lean();
}

export async function listPayments(tenantId?: string, filters: any = {}) {
	await connectDB();
	const q: any = { ...filters };
	if (tenantId && Types.ObjectId.isValid(tenantId)) q.tenantId = tenantId;
	return Payment.find(q).lean();
}

export async function approvePayment(id: string) {
	await connectDB();
	if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');
	const payment = await Payment.findByIdAndUpdate(id, { status: 'approved' }, { new: true }).lean();
	if (payment) {
		await ServiceRequest.findByIdAndUpdate(payment.serviceRequestId, { status: 'paid' });
	}
	return payment;
}

export async function rejectPayment(id: string, reason?: string) {
	await connectDB();
	if (!Types.ObjectId.isValid(id)) throw new Error('invalid id');
	return Payment.findByIdAndUpdate(id, { status: 'rejected', rejectionReason: reason }, { new: true }).lean();
}
