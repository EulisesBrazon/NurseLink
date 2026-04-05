import * as feeService from '../services/fee.service';

export async function listFees(tenantId: string, options: { activeOnly?: boolean } = {}) {
  return feeService.listFees(tenantId, options);
}

export async function createFee(tenantId: string, payload: any) {
  return feeService.createFee(tenantId, payload);
}

export async function updateFee(id: string, tenantId: string, payload: any) {
  return feeService.updateFee(id, tenantId, payload);
}

export async function disableFee(id: string, tenantId: string) {
  return feeService.disableFee(id, tenantId);
}
