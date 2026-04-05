import { z } from 'zod';

export const PaginationQuerySchema = z.object({
  page: z.preprocess((v) => parseInt(String(v || 1)), z.number().int().min(1)).optional(),
  per_page: z.preprocess((v) => parseInt(String(v || 20)), z.number().int().min(1).max(200)).optional(),
  sort_by: z.string().optional(),
  sort_dir: z.enum(['asc', 'desc']).optional(),
});

export const TenantCreateSchema = z.object({
  name: z.string().min(3),
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  address: z.object({
    line1: z.string().optional(),
    line2: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    postalCode: z.string().optional(),
    country: z.string().optional(),
  }).optional(),
  billing: z.object({ billingEmail: z.string().email().optional(), billingContact: z.string().optional() }).optional(),
  meta: z.record(z.string(), z.any()).optional(),
});
export type TenantCreate = z.infer<typeof TenantCreateSchema>;

export const TenantUpdateSchema = TenantCreateSchema.partial();
export type TenantUpdate = z.infer<typeof TenantUpdateSchema>;

export const AdminUserInviteSchema = z.object({
  email: z.string().email(),
  name: z.string().optional(),
  role: z.enum(['SuperAdmin', 'AdminTenant', 'Nurse', 'Client', 'Guest']).default('AdminTenant'),
  tenantId: z.string().optional(),
  sendEmail: z.boolean().default(true),
});
export type AdminUserInvite = z.infer<typeof AdminUserInviteSchema>;

export const UserSearchSchema = z.object({
  q: z.string().optional(),
  role: z.enum(['SuperAdmin', 'AdminTenant', 'Nurse', 'Client', 'Guest']).optional(),
  tenantId: z.string().optional(),
  include_disabled: z.preprocess((v) => (v === 'true' || v === true), z.boolean()).optional(),
}).merge(PaginationQuerySchema);

export const SRActionSchema = z.object({ reason: z.string().min(1), refund: z.boolean().optional().default(false), force: z.boolean().optional().default(false) });

export const ReassignSchema = z.object({ newNurseId: z.string().min(1), reason: z.string().min(1), force: z.boolean().optional().default(false) });

export const RefundSchema = z.object({ reason: z.string().min(1), amount: z.number().positive().optional(), paymentId: z.string().optional() });

export const MetricsQuerySchema = z.object({ from: z.string().optional(), to: z.string().optional(), granularity: z.enum(['day', 'week', 'month']).optional(), tenantId: z.string().optional() });

export const AuditEntrySchema = z.object({
  actorId: z.string(),
  actorRole: z.enum(['SuperAdmin', 'AdminTenant', 'Nurse', 'Client', 'Guest']),
  action: z.string(),
  target: z.object({ type: z.string(), id: z.string().optional() }).optional(),
  meta: z.record(z.string(), z.any()).optional(),
  timestamp: z.string().optional(),
});
export type AuditEntry = z.infer<typeof AuditEntrySchema>;
