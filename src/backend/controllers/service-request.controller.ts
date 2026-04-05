import * as srService from '../services/service-request.service';

export async function createServiceRequest(payload: any) {
	return srService.createServiceRequest(payload);
}

export async function getServiceRequest(id: string) {
	return srService.getServiceRequest(id);
}

export async function listServiceRequests(tenantId?: string, filters: any = {}) {
	return srService.listServiceRequests(tenantId, filters);
}

export async function assignNurse(serviceId: string, nurseId: string) {
	return srService.assignNurse(serviceId, nurseId);
}

export async function updateServiceStatus(serviceId: string, status: string) {
	return srService.updateServiceStatus(serviceId, status);
}

export async function updateChecklistItems(serviceId: string, dto: any) {
	return srService.updateChecklistItemsByServiceId(serviceId, dto);
}

// Nurse-specific helpers (for dashboard endpoints)
export async function getMyServiceRequests(tenantId: string, nurseId: string, query: any) {
	return srService.listForNurse(tenantId, nurseId, query);
}

export async function getMyServiceRequestById(tenantId: string, nurseId: string, requestId: string) {
	return srService.getByIdForNurse(tenantId, nurseId, requestId);
}

export async function updateStatusForNurse(tenantId: string, nurseId: string, requestId: string, dto: any) {
	return srService.updateStatusForNurse(tenantId, nurseId, requestId, dto);
}

export async function updateChecklistForNurse(tenantId: string, nurseId: string, requestId: string, dto: any) {
	return srService.updateChecklistItemsForNurse(tenantId, nurseId, requestId, dto);
}

export async function uploadEvidenceForNurse(tenantId: string, nurseId: string, requestId: string, files: any[]) {
	return srService.addEvidenceForNurse(tenantId, nurseId, requestId, files);
}
