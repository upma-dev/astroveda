import mongoose from 'mongoose';

const { Schema } = mongoose;

/** A palm reading somebody got. Only the text is kept, never the photo of the hand. */
export const PalmReading = mongoose.model(
  'PalmReading',
  new Schema(
    {
      customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
      key: { type: String, required: true }, // fingerprint of the photo: the same photo opens the same reading, free
      hand: { type: String, enum: ['left', 'right'], required: true },
      reading: { type: String, required: true },
      amount: { type: Number, default: 0 },
    },
    { timestamps: true }
  ).index({ customer: 1, key: 1 }, { unique: true })
);
