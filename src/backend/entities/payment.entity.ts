import { Schema, model, models, Types } from 'mongoose';

const PaymentSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: true },
    amount: { type: Number, required: true },
    currency: { type: String, enum: ['USD','VES'], default: 'USD' },
    status: { type: String, enum: ['pending','approved','rejected'], default: 'pending' },
    method: { type: String },
    receiptUrl: { type: String }
  },
  { timestamps: true }
);

PaymentSchema.index({ tenantId: 1, status: 1 });

export const Payment = models.Payment || model('Payment', PaymentSchema);
export type PaymentDoc = typeof Payment;
