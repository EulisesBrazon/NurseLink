import { Schema, model, models } from 'mongoose';

const AuditLogSchema = new Schema(
  {
    actorId: { type: String, required: true },
    actorRole: { type: String, required: true },
    action: { type: String, required: true },
    target: { type: Object, default: {} },
    meta: { type: Object, default: {} },
    timestamp: { type: Date, default: () => new Date() },
  },
  { timestamps: false }
);

AuditLogSchema.index({ actorId: 1, action: 1, timestamp: -1 });

export const AuditLog = models.AuditLog || model('AuditLog', AuditLogSchema);
export type AuditLogDoc = typeof AuditLog;
