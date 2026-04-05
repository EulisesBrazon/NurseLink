import * as adminService from '../services/admin.service';

export async function listTenants(params: any) {
  return adminService.listTenants(params);
}

export async function getTenantDetail(tenantId: string, opts: any = {}) {
  return adminService.getTenantDetail(tenantId, opts);
}

export async function createTenant(payload: any, actor: any) {
  return adminService.createTenant(payload, actor);
}

export async function updateTenant(tenantId: string, payload: any, actor: any) {
  return adminService.updateTenant(tenantId, payload, actor);
}

export async function deleteTenant(tenantId: string, opts: any = {}, actor: any) {
  return adminService.deleteTenant(tenantId, opts, actor);
}

export async function inviteTenantAdmin(tenantId: string, payload: any, actor: any) {
  return adminService.inviteTenantAdmin(tenantId, payload, actor);
}

export async function listUsers(filters: any) {
  return adminService.listUsers(filters);
}

export async function getUser(userId: string) {
  return adminService.getUser(userId);
}

export async function inviteUser(payload: any, actor: any) {
  return adminService.inviteUser(payload, actor);
}

export async function updateUser(userId: string, payload: any, actor: any) {
  return adminService.updateUser(userId, payload, actor);
}

export async function deleteUser(userId: string, opts: any = {}, actor: any) {
  return adminService.deleteUser(userId, opts, actor);
}

export async function listServiceRequests(filters: any) {
  return adminService.listServiceRequests(filters);
}

export async function cancelServiceRequest(id: string, dto: any, actor: any) {
  return adminService.cancelServiceRequest(id, dto, actor);
}

export async function reassignServiceRequest(id: string, dto: any, actor: any) {
  return adminService.reassignServiceRequest(id, dto, actor);
}

export async function refundServiceRequest(id: string, dto: any, actor: any) {
  return adminService.refundServiceRequest(id, dto, actor);
}

export async function getGlobalMetrics(query: any) {
  return adminService.getGlobalMetrics(query);
}

export async function listAuditLogs(query: any) {
  return adminService.listAuditLogs(query);
}
