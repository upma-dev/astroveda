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
