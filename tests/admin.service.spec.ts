import * as adminService from '../src/backend/services/admin.service';
import * as tenantService from '../src/backend/services/tenant.service';
import * as srService from '../src/backend/services/service-request.service';
import * as paymentService from '../src/backend/services/payment.service';
import { AuditLog } from '../src/backend/entities/audit-log.entity';

describe('admin.service', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  test('createTenant calls tenantService and writes audit log', async () => {
    const fakeTenant = { _id: 't_1', name: 'Clinica Test' };
    jest.spyOn(tenantService, 'createTenant').mockResolvedValueOnce(fakeTenant as any);
    const auditSpy = jest.spyOn(AuditLog, 'create').mockResolvedValueOnce({} as any);

    const actor = { userId: 'u_admin', role: 'SuperAdmin' } as any;
    const res = await adminService.createTenant({ name: 'Clinica Test' }, actor);

    expect(tenantService.createTenant).toHaveBeenCalledWith({ name: 'Clinica Test' });
    expect(auditSpy).toHaveBeenCalledWith(expect.objectContaining({ actorId: actor.userId, action: 'tenant.create' }));
    expect(res).toEqual(expect.objectContaining({ name: 'Clinica Test' }));
  });

  test('cancelServiceRequest cancels SR and issues refund when requested', async () => {
    const sr = { _id: 'sr_1', status: 'assigned', paymentId: 'p_1' } as any;
    jest.spyOn(srService, 'getServiceRequest').mockResolvedValueOnce(sr);
    const updateSpy = jest.spyOn(srService, 'updateServiceStatus').mockResolvedValueOnce({ ...sr, status: 'cancelled' } as any);
    const refundSpy = jest.spyOn(paymentService, 'rejectPayment').mockResolvedValueOnce({ id: 'r_1', status: 'rejected' } as any);
    const auditSpy = jest.spyOn(AuditLog, 'create').mockResolvedValueOnce({} as any);

    const actor = { userId: 'u_admin', role: 'SuperAdmin' } as any;
    const result = await adminService.cancelServiceRequest('sr_1', { reason: 'Test cancel', refund: true }, actor);

    expect(srService.getServiceRequest).toHaveBeenCalledWith('sr_1');
    expect(updateSpy).toHaveBeenCalledWith('sr_1', 'cancelled');
    expect(refundSpy).toHaveBeenCalledWith('p_1', 'Test cancel');
    expect(auditSpy).toHaveBeenCalledWith(expect.objectContaining({ action: 'serviceRequest.cancel.forced', actorId: actor.userId }));
    expect(result).toHaveProperty('updated');
    expect(result).toHaveProperty('refundResult');
  });
});
