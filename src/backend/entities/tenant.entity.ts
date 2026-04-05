import { Schema, model, models, Types } from 'mongoose';

const TenantSchema = new Schema(
  {
    name: { type: String, required: true },
    domain: { type: String },
  },
  { timestamps: true }
);

export const Tenant = models.Tenant || model('Tenant', TenantSchema);
export type TenantDoc = typeof Tenant;
