import mongoose from 'mongoose';

const astroCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    access: { type: String, enum: ['all', 'subscribers'], default: 'all' }, // 'subscribers': all its services are VIP and open only with a running plan
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const AstroCategory = mongoose.model('AstroCategory', astroCategorySchema);
