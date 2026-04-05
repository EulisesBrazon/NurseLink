import { Schema, model, models, Types } from 'mongoose';

const TestimonialSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: true },
    authorName: { type: String, required: true },
    roleLabel: { type: String, default: '' },
    quote: { type: String, required: true },
    rating: { type: Number, min: 1, max: 5, default: 5 },
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

TestimonialSchema.index({ tenantId: 1, active: 1, sortOrder: 1, createdAt: -1 });

export const Testimonial = models.Testimonial || model('Testimonial', TestimonialSchema);
export type TestimonialDoc = typeof Testimonial;
