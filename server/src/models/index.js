import mongoose from 'mongoose';
const { Schema, model } = mongoose;

// Cada documento del usuario guarda a su dueño
const owned = {
  owner: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
};

export const User = model('User', new Schema({
  name: { type: String, trim: true, default: '' },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  tokenVersion: { type: Number, default: 0 },
}, {
  timestamps: true,
  toJSON: { transform: (_, ret) => { delete ret.passwordHash; return ret; } },
}));

export const Objective = model('Objective', new Schema({
  ...owned,
  name: { type: String, required: true, trim: true },
  description: String,
  deadline: Date,
}, { timestamps: true }));

export const Goal = model('Goal', new Schema({
  ...owned,
  name: { type: String, required: true, trim: true },
  kind: { type: String, enum: ['numeric', 'monetary', 'boolean', 'status'], required: true },
  target: { type: Number, default: 100 },
  current: { type: Number, default: 0 },
  currency: { type: String, default: 'USD' },
  unit: String,
  done: { type: Boolean, default: false },
  status: { type: String, enum: ['pending', 'in_progress', 'completed'], default: 'pending' },
  objective: { type: Schema.Types.ObjectId, ref: 'Objective', default: null },
}, { timestamps: true }));

export const Activity = model('Activity', new Schema({
  ...owned,
  name: { type: String, required: true, trim: true },
  periodicity: { type: String, enum: ['daily', 'weekly', 'monthly'], required: true },
  quantity: { type: Number, default: 1, min: 1 },
  goal: { type: Schema.Types.ObjectId, ref: 'Goal', default: null },
  objective: { type: Schema.Types.ObjectId, ref: 'Objective', default: null },
  startTime: { type: String, default: null, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  durationMin: { type: Number, default: null, min: 5, max: 1440 },
  weekdays: { type: [{ type: Number, min: 1, max: 7 }], default: [] }, // 1 = lunes ... 7 = domingo (ISO)
  everyNDays: { type: Number, default: null, min: 2, max: 365 },
  startDay: { type: String, default: null, match: /^\d{4}-\d{2}-\d{2}$/ }, // ancla para "cada N días"
  repeatable: { type: Boolean, default: false },
}, { timestamps: true }));

const completionSchema = new Schema({
  ...owned,
  activity: { type: Schema.Types.ObjectId, ref: 'Activity', required: true, index: true },
  day: { type: String, required: true, index: true },
  value: { type: Number, default: 1 },
  single: { type: Boolean, default: false },
}, { timestamps: true });

// Una sola vez por día para actividades no repetibles
completionSchema.index(
  { activity: 1, day: 1, owner: 1 },
  { unique: true, partialFilterExpression: { single: true } },
);

export const Completion = model('Completion', completionSchema);

const eventSchema = new Schema({
  ...owned,
  name: { type: String, required: true, trim: true },
  kind: { type: String, enum: ['cita', 'pago', 'otro'], default: 'cita' },
  date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ }, // yyyy-MM-dd, igual que `day`
  startTime: { type: String, default: null, match: /^([01]\d|2[0-3]):[0-5]\d$/ },
  durationMin: { type: Number, default: null, min: 5, max: 1440 },
  notes: { type: String, default: '' },
  done: { type: Boolean, default: false },
}, { timestamps: true });

eventSchema.index({ owner: 1, date: 1 });

export const Event = model('Event', eventSchema);
