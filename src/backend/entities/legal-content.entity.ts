import { Schema, model, models, Types } from 'mongoose';

const LegalContentSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: true },
    termsOfUse: { type: String, default: '' },
    privacyPolicy: { type: String, default: '' },
  },
  { timestamps: true }
);

LegalContentSchema.index({ tenantId: 1 }, { unique: true });

export const LegalContent = models.LegalContent || model('LegalContent', LegalContentSchema);
export type LegalContentDoc = typeof LegalContent;
