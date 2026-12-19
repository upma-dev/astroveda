import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * A Kundli or Kundli Milan somebody made. Only the birth details (and the screen's reading) are kept, never the PDF:
 * the chart and the PDF are made again from them when asked. The same details by the same person are one record.
 */
export const KundliRecord = mongoose.model(
  'KundliRecord',
  new Schema(
    {
      customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
      kind: { type: String, enum: ['kundli', 'milan'], required: true },
      key: { type: String, required: true },
      title: { type: String, default: '' },
      // kundli: { name, dob, time, place (as typed), city { name, lat, lon } }; milan: { boy, girl }
      input: { type: Schema.Types.Mixed, required: true },
      reading: { type: String, default: '' },
      ai: { type: Boolean, default: false },
      pdfAt: Date,
      pdfLang: String,
      // every download, newest last; and when it was last paid for (or taken free), which opens 24 free hours
      downloads: [{ _id: false, at: Date, lang: String, amount: Number, how: String }],
      unlockedAt: Date,
      // set when the admin deletes it: hidden at once, and MongoDB removes it for good two days later
      deletedAt: { type: Date, expires: 2 * 24 * 3600 },
    },
    { timestamps: true }
  ).index({ customer: 1, key: 1 }, { unique: true })
);
