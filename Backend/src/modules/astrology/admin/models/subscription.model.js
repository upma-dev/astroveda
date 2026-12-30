import mongoose from 'mongoose';

const { Schema } = mongoose;

export const AUDIENCES = ['user', 'astrologer'];
export const DURATION_UNITS = ['day', 'month', 'year'];

/**
 * One perk a plan can include, with its own price. `key` links it to a perk the app enforces (see entitlements.service);
 * without a key it is only a listed benefit. Shown to the admin in `sortOrder`.
 */
export const SubscriptionFeature = mongoose.model(
  'SubscriptionFeature',
  new Schema(
    {
      audience: { type: String, enum: AUDIENCES, default: 'astrologer', index: true },
      key: { type: String, default: '' },
      value: { type: Number, default: 0, min: 0 }, // e.g. discount %, commission %, messages per day
      name: { type: String, required: true, trim: true, maxlength: 80 },
      description: { type: String, default: '', maxlength: 300 },
      price: { type: Number, default: 0, min: 0 },
      sortOrder: { type: Number, default: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

/** A plan bundles any number of features for a price and a validity in days, months or years. */
export const SubscriptionPlan = mongoose.model(
  'SubscriptionPlan',
  new Schema(
    {
      audience: { type: String, enum: AUDIENCES, default: 'astrologer', index: true },
      name: { type: String, required: true, trim: true, maxlength: 80 },
      tagline: { type: String, default: '', maxlength: 120 },
      description: { type: String, default: '', maxlength: 400 }, // shown on the home screen and the plans page
      imageUrl: { type: String, default: '' }, // optional artwork for the plan card
      videoUrl: { type: String, default: '' }, // plays behind the plan's daily content (Daily Horoscope / Smart Life)
      price: { type: Number, required: true, min: 0 },
      durationValue: { type: Number, min: 1 },
      durationUnit: { type: String, enum: DURATION_UNITS, default: 'day' },
      durationDays: { type: Number, default: 30, min: 1 }, // approximate length; plans made before units only have this
      features: [{ type: Schema.Types.ObjectId, ref: 'SubscriptionFeature' }],
      popular: { type: Boolean, default: false },
      sortOrder: { type: Number, default: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

/**
 * A subscription held by a user (`customer`) or an astrologer. Users pay from the wallet and it starts at once;
 * an astrologer's starts as "requested" and the admin activates it once the payment is received.
 */
export const Subscription = mongoose.model(
  'Subscription',
  new Schema(
    {
      audience: { type: String, enum: AUDIENCES, default: 'astrologer', index: true },
      astrologer: { type: Schema.Types.ObjectId, ref: 'Astrologer', index: true },
      astrologerName: { type: String, default: '' },
      customer: { type: Schema.Types.ObjectId, ref: 'Customer', index: true },
      customerName: { type: String, default: '' },
      plan: { type: Schema.Types.ObjectId, ref: 'SubscriptionPlan' },
      planName: { type: String, required: true },
      price: { type: Number, required: true, min: 0 },
      durationValue: { type: Number, min: 1 },
      durationUnit: { type: String, enum: DURATION_UNITS, default: 'day' },
      durationDays: { type: Number, required: true, min: 1 },
      features: [{ feature: Schema.Types.ObjectId, name: String, price: Number, key: String, value: Number }], // snapshot: later edits to the plan do not change what was bought
      status: { type: String, enum: ['requested', 'active', 'expired', 'rejected'], default: 'requested', index: true },
      startsAt: { type: Date, default: null },
      expiresAt: { type: Date, default: null },
    },
    { timestamps: true }
  )
);
