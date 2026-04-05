import * as nurseService from '../services/nurse.service';

export async function listNurses(tenantId?: string, options: { publicOnly?: boolean } = {}) {
	return nurseService.listNurses(tenantId, options);
}

export async function getNurse(id: string) {
	return nurseService.getNurse(id);
}

export async function createNurse(data: any) {
	return nurseService.createNurse(data);
}

export async function updateNurse(id: string, data: any) {
	return nurseService.updateNurse(id, data);
}

export async function listPublicNurses(limit?: number) {
	return nurseService.listPublicNurses(limit);
}

// Nurse dashboard helpers
export async function getMyProfile(userId: string, tenantId?: string) {
	return nurseService.getProfileByUserId(userId, tenantId);
}

export async function getMySchedule(userId: string, tenantId: string, query: any) {
	return nurseService.getScheduleForNurse(userId, tenantId, query);
}
