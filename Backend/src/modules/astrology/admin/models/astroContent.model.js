import mongoose from 'mongoose';

const { Schema } = mongoose;

export const AstroService = mongoose.model(
  'AstroService',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      type: { type: String, enum: ['Consultation', 'Report', 'Other'], default: 'Consultation' },
      price: { type: Number, default: 0, min: 0 },
      description: { type: String, default: '' },
      imageUrl: { type: String, default: '' },
      icon: { type: String, default: '' }, // icon key for the home-screen tile (see Frontend ServiceIcon)
      tagline: { type: String, default: '', maxlength: 80 },
      category: { type: String, default: '' }, // astrologer category this card opens in the user app
      sortOrder: { type: Number, default: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

export const Horoscope = mongoose.model(
  'Horoscope',
  new Schema(
    {
      sign: { type: String, required: true },
      period: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'daily' },
      content: { type: String, required: true },
      contentEn: { type: String, default: '' }, // the same in English, filled in by horoscope.service; this is what the app shows
      contentHi: { type: String, default: '' }, // the daily one in Hindi, filled in the same way; for the plan's daily report in an app set to Hindi
      publishDate: { type: String, default: () => new Date().toISOString().slice(0, 10) },
    },
    { timestamps: true }
  )
);

export const AstroReport = mongoose.model(
  'AstroReport',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      pages: { type: Number, default: 1, min: 1 },
      imageUrl: { type: String, default: '' },
      description: { type: String, default: '' },
      price: { type: Number, default: 0, min: 0 },
      purchases: { type: Number, default: 0, min: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

/** The astrologer's own words for a yearly page; where there is none the app's ready text is shown. */
export const YearlyRashifal = mongoose.model(
  'YearlyRashifal',
  new Schema(
    {
      topic: { type: String, required: true, enum: ['rashifal', 'love', 'career', 'education', 'finance', 'lalkitab'] },
      sign: { type: String, required: true },
      year: { type: Number, required: true, min: 2000, max: 2100 },
      content: { type: String, required: true },
    },
    { timestamps: true }
  )
);

/** A muhurat date the astrologer adds to, or takes out of, the calculated list. */
export const MuhuratDate = mongoose.model(
  'MuhuratDate',
  new Schema(
    {
      ceremony: { type: String, required: true, enum: ['vivah', 'mundan', 'grihapravesh', 'namkaran', 'annaprashan', 'karnavedh', 'vidyarambh'] },
      date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
      action: { type: String, enum: ['add', 'remove'], default: 'add' },
      note: { type: String, default: '', maxlength: 200 },
    },
    { timestamps: true }
  )
);
