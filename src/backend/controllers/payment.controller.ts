import * as paymentService from '../services/payment.service';

export async function createPayment(payload: any) {
	return paymentService.createPayment(payload);
}

export async function getPayment(id: string) {
	return paymentService.getPayment(id);
}

export async function listPayments(tenantId?: string, filters: any = {}) {
	return paymentService.listPayments(tenantId, filters);
}

export async function approvePayment(id: string) {
	return paymentService.approvePayment(id);
}

export async function rejectPayment(id: string, reason?: string) {
	return paymentService.rejectPayment(id, reason);
}
