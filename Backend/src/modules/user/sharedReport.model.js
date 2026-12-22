import mongoose from 'mongoose';

const { Schema } = mongoose;

/** A link a person made to show their Kundli or Kundli Milan to someone else. Birth details only; the PDF is drawn again on each open. */
export const SharedReport = mongoose.model(
  'SharedReport',
  new Schema(
    {
      token: { type: String, required: true, unique: true },
      customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true },
      kind: { type: String, enum: ['kundli', 'milan'], required: true },
      input: { type: Schema.Types.Mixed, required: true },
      lang: { type: String, default: 'en' },
      // true when the owner had already paid for (or got free) this PDF: then the whole report opens, else the same preview pages
      full: { type: Boolean, default: false },
      opens: { type: Number, default: 0 },
      // the link stops working after 30 days
      createdAt: { type: Date, default: Date.now, expires: 30 * 24 * 3600 },
    },
    { versionKey: false }
  )
);
