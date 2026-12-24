import mongoose from 'mongoose';

const { Schema } = mongoose;

/** A partner sketch somebody bought. The picture is kept encrypted (core/secure/privateFiles.js), never as a public link. */
export const PartnerSketch = mongoose.model(
  'PartnerSketch',
  new Schema(
    {
      customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
      key: { type: String, required: true }, // the same birth details and choice open the same sketch again, free
      name: { type: String, default: '' },
      partner: { type: String, enum: ['male', 'female'], required: true },
      file: { type: String, required: true },
      traits: [{ _id: false, label: String, value: String }],
      amount: { type: Number, default: 0 },
    },
    { timestamps: true }
  ).index({ customer: 1, key: 1 }, { unique: true })
);
