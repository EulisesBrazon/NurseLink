import * as patientService from '../services/patient.service';

export async function listPatients(tenantId?: string) {
	return patientService.listPatients(tenantId);
}

export async function getPatient(id: string) {
	return patientService.getPatient(id);
}

export async function createPatient(data: any) {
	return patientService.createPatient(data);
}

export async function updatePatient(id: string, data: any) {
	return patientService.updatePatient(id, data);
}
