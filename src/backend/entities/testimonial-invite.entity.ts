import { Schema, model, models, Types } from 'mongoose';

const TestimonialInviteSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: true },
    serviceRequestId: { type: Types.ObjectId, ref: 'ServiceRequest', required: true },
    patientId: { type: Types.ObjectId, ref: 'Patient', required: false },
    patientName: { type: String, default: '' },
    referenceCode: { type: String, default: '' },
    token: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ['pending', 'submitted', 'expired', 'cancelled'],
      default: 'pending',
    },
    expiresAt: { type: Date, required: false },
    usedAt: { type: Date, required: false },
    testimonialId: { type: Types.ObjectId, ref: 'Testimonial', required: false },
    createdByUserId: { type: String, default: '' },
  },
  { timestamps: true }
);

TestimonialInviteSchema.index({ tenantId: 1, status: 1, createdAt: -1 });
TestimonialInviteSchema.index({ serviceRequestId: 1, createdAt: -1 });

export const TestimonialInvite =
  models.TestimonialInvite || model('TestimonialInvite', TestimonialInviteSchema);
export type TestimonialInviteDoc = typeof TestimonialInvite;
