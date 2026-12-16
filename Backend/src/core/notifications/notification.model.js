import mongoose from 'mongoose';

// In-app notifications for admin / user / vendor. `recipientId` is null for admin (one shared feed).
const notificationSchema = new mongoose.Schema(
  {
    recipientRole: { type: String, enum: ['ADMIN', 'USER', 'VENDOR', 'DELIVERY'], required: true },
    recipientId: { type: mongoose.Schema.Types.ObjectId, default: null },
    type: { type: String, default: 'general' },
    title: { type: String, required: true },
    body: { type: String, default: '' },
    link: { type: String, default: '' },
    // a "designed" message: shown as a card with these when `theme` is set
    theme: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    ctaLabel: { type: String, default: '' },
    emoji: { type: String, default: '' },
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);
notificationSchema.index({ recipientRole: 1, recipientId: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
