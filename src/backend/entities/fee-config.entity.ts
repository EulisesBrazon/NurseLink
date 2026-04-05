import { Schema, model, models, Types } from 'mongoose';

const FeeConfigSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: true },
    name: { type: String, required: true },
    type: { type: String, enum: ['percent'], default: 'percent' },
    calculationMode: { type: String, enum: ['above_base', 'below_base'], default: 'above_base' },
    value: { type: Number, required: true, min: 0 },
    description: { type: String, default: '' },
    active: { type: Boolean, default: true },
    locked: { type: Boolean, default: false },
    lockedReason: { type: String, default: '' },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

FeeConfigSchema.index({ tenantId: 1, active: 1, sortOrder: 1 });

export const FeeConfig = models.FeeConfig || model('FeeConfig', FeeConfigSchema);
export type FeeConfigDoc = typeof FeeConfig;
