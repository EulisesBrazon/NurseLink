import { Schema, model, models, Types } from 'mongoose';

const ChecklistItemSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: true },
    serviceRequestId: { type: Types.ObjectId, ref: 'ServiceRequest', required: true },
    label: { type: String, required: true },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

ChecklistItemSchema.index({ tenantId: 1, serviceRequestId: 1 });

export const ChecklistItem = models.ChecklistItem || model('ChecklistItem', ChecklistItemSchema);
export type ChecklistItemDoc = typeof ChecklistItem;
