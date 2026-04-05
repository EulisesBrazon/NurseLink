import { Schema, model, models, Types } from 'mongoose';

const NurseProfileSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: true },
    userId: { type: Types.ObjectId, ref: 'User', required: true },
    displayName: { type: String, default: '' },
    bio: { type: String, default: '' },
    yearsExperience: { type: Number, default: 0 },
    phone: { type: String, default: '' },
    zone: { type: String, default: '' },
    photoUrl: { type: String, default: '' },
    showInLanding: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    specialties: { type: [String], default: [] },
    availability: { type: Object, default: {} },
  },
  { timestamps: true }
);

NurseProfileSchema.index({ tenantId: 1, userId: 1 }, { unique: true });

export const NurseProfile = models.NurseProfile || model('NurseProfile', NurseProfileSchema);
export type NurseProfileDoc = typeof NurseProfile;
