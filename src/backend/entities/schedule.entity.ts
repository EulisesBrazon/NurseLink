import { Schema, model, models, Types } from 'mongoose';

const ScheduleSchema = new Schema(
  {
    tenantId: { type: Types.ObjectId, ref: 'Tenant', required: true },
    nurseId: { type: Types.ObjectId, ref: 'NurseProfile', required: true },
    date: { type: Date, required: true },
    shift: { type: String, enum: ['diurno','nocturno'], required: true },
  },
  { timestamps: true }
);

ScheduleSchema.index({ tenantId: 1, nurseId: 1, date: 1 });

export const Schedule = models.Schedule || model('Schedule', ScheduleSchema);
export type ScheduleDoc = typeof Schedule;
