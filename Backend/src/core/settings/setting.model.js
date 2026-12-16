import mongoose from 'mongoose';

// Key/value store for app settings, policies, commission, shipping, gateway toggles.
// Keys are namespaced, e.g. "astrology.commission", "ecommerce.shipping".
const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, trim: true },
    value: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const Setting = mongoose.model('Setting', settingSchema);
