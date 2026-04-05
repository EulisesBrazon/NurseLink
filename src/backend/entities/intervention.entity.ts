import { Schema, model, models, Types } from 'mongoose';

const InterventionSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: true },
    slug: { type: String, required: true },
    name: { type: String, required: true },
    description: { type: String },
    imageUrl: { type: String, default: '' },
    imagePublicId: { type: String, default: '' },
    durationLabel: { type: String, default: '' },
    upeCount: { type: Number, default: 1 },
    priceFromUSD: { type: Number, required: false },
    quoteOnly: { type: Boolean, default: false },
    visibleInHome: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

InterventionSchema.index({ tenantId: 1, slug: 1 }, { unique: true });

export const Intervention = models.Intervention || model('Intervention', InterventionSchema);
export type InterventionDoc = typeof Intervention;
