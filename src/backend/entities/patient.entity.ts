import { Schema, model, models, Types } from 'mongoose';

const PatientSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: true },
    firstName: { type: String, default: '' },
    lastName: { type: String, default: '' },
    name: { type: String, required: true },
    phone: { type: String },
    address: { type: String },
    description: { type: String, default: '' },
  },
  { timestamps: true }
);

PatientSchema.index({ tenantId: 1, name: 1 });

export const Patient = models.Patient || model('Patient', PatientSchema);
export type PatientDoc = typeof Patient;
