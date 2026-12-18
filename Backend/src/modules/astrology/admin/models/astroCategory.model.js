import mongoose from 'mongoose';

const astroCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const AstroCategory = mongoose.model('AstroCategory', astroCategorySchema);
