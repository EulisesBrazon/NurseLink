import { z } from 'zod';

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
}

// Reusable validation schemas for backend APIs
export const paginationSchema = z.object({
  page: z.preprocess((v) => parseInt(String(v || 1)), z.number().int().min(1)).optional(),
  per_page: z.preprocess((v) => parseInt(String(v || 10)), z.number().int().min(1).max(100)).optional(),
});

export const serviceRequestListQuerySchema = z.object({
  page: z.preprocess((v) => parseInt(String(v || 1)), z.number().int().min(1)).optional(),
  per_page: z.preprocess((v) => parseInt(String(v || 10)), z.number().int().min(1).max(100)).optional(),
  status: z.preprocess((v) => (Array.isArray(v) ? v : v ? [v] : []), z.array(z.string())).optional(),
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  search: z.string().optional(),
  sort: z.string().optional(),
});

export const nurseStatusUpdateSchema = z.object({
  // Use project's canonical statuses: pending | validated | assigned | in_progress | completed | cancelled
  status: z.enum(['pending', 'validated', 'assigned', 'in_progress', 'completed', 'cancelled']),
  reason: z.string().optional(),
  etaMinutes: z.number().int().positive().optional(),
  location: z.object({ lat: z.number(), lng: z.number() }).optional(),
});

export const checklistItemSchema = z.object({
  itemId: z.string(),
  completed: z.boolean(),
  comment: z.string().optional(),
});

export const checklistBulkUpdateSchema = z.object({
  items: z.array(checklistItemSchema).min(1),
});

export const scheduleQuerySchema = z.object({
  fromDate: z.string().optional(),
  toDate: z.string().optional(),
  page: z.preprocess((v) => parseInt(String(v || 1)), z.number().int().min(1)).optional(),
  per_page: z.preprocess((v) => parseInt(String(v || 10)), z.number().int().min(1).max(100)).optional(),
});

export type NurseStatusUpdateDTO = z.infer<typeof nurseStatusUpdateSchema>;
export type ChecklistBulkUpdateDTO = z.infer<typeof checklistBulkUpdateSchema>;
