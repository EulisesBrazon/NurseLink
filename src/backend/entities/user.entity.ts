import { Schema, model, models, Types } from 'mongoose';

const UserSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: false },
    name: { type: String, required: true },
    email: { type: String, required: true, index: true },
    passwordHash: { type: String },
    role: { type: String, enum: ['SuperAdmin','AdminTenant','Nurse','Client','Guest'], default: 'Client' },
  },
  { timestamps: true }
);

UserSchema.index({ tenantId: 1, email: 1 }, { unique: true, partialFilterExpression: { email: { $exists: true } } });

export const User = models.User || model('User', UserSchema);
export type UserDoc = typeof User;
