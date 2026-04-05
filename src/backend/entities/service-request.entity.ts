import { Schema, model, models, Types } from 'mongoose';

const ServiceRequestSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: true },
    patientId: { type: Types.ObjectId, ref: 'Patient', required: true },
    nurseId: { type: Types.ObjectId, ref: 'NurseProfile', required: false },
    interventionId: { type: Types.ObjectId, ref: 'Intervention', required: true },
    scheduledDate: { type: Date, required: true },
    shift: { type: String, enum: ['diurno','nocturno'], required: true },
    status: { type: String, enum: ['pending','validated','assigned','in_progress','completed','cancelled'], default: 'pending' },
    upeCount: { type: Number, default: 0 },
    paymentId: { type: Types.ObjectId, ref: 'Payment' },
    acceptedTerms: { type: Boolean, default: false },
    baseAmountUSD: { type: Number, default: 0 },
    feesTotalUSD: { type: Number, default: 0 },
    totalUSD: { type: Number, default: 0 },
    referenceCode: {
      type: String,
      uppercase: true,
      trim: true,
      minlength: 8,
      maxlength: 8,
    },
    appliedFees: {
      type: [
        {
          feeId: { type: Types.ObjectId, required: false },
          name: { type: String, required: true },
          type: { type: String, enum: ['fixed', 'percent'], required: true },
          value: { type: Number, required: true },
          amountUSD: { type: Number, required: true },
        },
      ],
      default: [],
    },
  },
  { timestamps: true }
);

ServiceRequestSchema.index({ tenantId: 1, status: 1 });
ServiceRequestSchema.index({ referenceCode: 1 }, { unique: true, sparse: true });

export const ServiceRequest = models.ServiceRequest || model('ServiceRequest', ServiceRequestSchema);
export type ServiceRequestDoc = typeof ServiceRequest;
