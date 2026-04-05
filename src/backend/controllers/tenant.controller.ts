import * as tenantService from '../services/tenant.service';

export async function listTenants() {
  return tenantService.listTenants();
}

export async function getTenant(id: string) {
  return tenantService.getTenant(id);
}

export async function createTenant(data: any) {
  return tenantService.createTenant(data);
}

export async function updateTenant(id: string, data: any) {
  return tenantService.updateTenant(id, data);
}

export async function deleteTenant(id: string) {
  return tenantService.deleteTenant(id);
}
