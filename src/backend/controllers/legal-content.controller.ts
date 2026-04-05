import * as legalService from '../services/legal-content.service';

export async function getLegalContentByTenant(tenantId: string) {
  return legalService.getLegalContentByTenant(tenantId);
}

export async function upsertLegalContent(tenantId: string, payload: any) {
  return legalService.upsertLegalContent(tenantId, payload);
}

export async function getPublicLegalContent(domain?: string) {
  return legalService.getPublicLegalContent(domain);
}
