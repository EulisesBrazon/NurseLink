import * as interventionService from '../services/intervention.service';

export async function getDefaultTenantId() {
  return interventionService.getDefaultTenantId();
}

export async function ensureDefaultInterventions(tenantId: string) {
  return interventionService.ensureDefaultInterventions(tenantId);
}

export async function listInterventions(tenantId: string, options: { visibleInHome?: boolean; activeOnly?: boolean } = {}) {
  return interventionService.listInterventions(tenantId, options);
}

export async function getIntervention(id: string, tenantId?: string) {
  return interventionService.getIntervention(id, tenantId);
}

export async function getInterventionBySlug(tenantId: string, slug: string) {
  return interventionService.getInterventionBySlug(tenantId, slug);
}

export async function createIntervention(tenantId: string, payload: any) {
  return interventionService.createIntervention(tenantId, payload);
}

export async function updateIntervention(id: string, tenantId: string, payload: any) {
  return interventionService.updateIntervention(id, tenantId, payload);
}

export async function disableIntervention(id: string, tenantId: string) {
  return interventionService.disableIntervention(id, tenantId);
}
