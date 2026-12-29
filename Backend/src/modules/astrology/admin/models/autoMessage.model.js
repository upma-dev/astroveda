import mongoose from 'mongoose';

const { Schema } = mongoose;

/** A message the admin writes once; it goes by itself to the subscribers of the chosen plans. */
export const AutoMessage = mongoose.model(
  'AutoMessage',
  new Schema(
    {
      title: { type: String, required: true, trim: true, maxlength: 120 },
      kind: { type: String, enum: ['own', 'rashi', 'shayari', 'quote'], default: 'own' },
      body: { type: String, default: '', maxlength: 8000 }, // the admin's own text (empty = the app writes it); an empty line starts the next message
      rashis: [{ type: String }], // only people of these signs; empty = everyone
      theme: { type: String, default: '' },
      when: { type: String, enum: ['repeat', 'start'], default: 'repeat' }, // 'start' = once, when the plan starts
      everyDays: { type: Number, default: 1, min: 1, max: 30 },
      hour: { type: Number, default: 7, min: 0, max: 23 }, // India time
      hour2: { type: Number, default: null, min: 0, max: 23 },
      plans: [{ type: Schema.Types.ObjectId, ref: 'SubscriptionPlan' }],
      greet: { type: Boolean, default: true }, // "Namaste {name}," on top when the admin's text has no {name}
      ring: { type: String, enum: ['', 'bhakti', 'bell', 'flute', 'chime', 'custom', 'none'], default: '' }, // '' = the usual ding; custom = the recording under Daily message
      stay: { type: Boolean, default: false }, // on the screen until the person closes it
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);
