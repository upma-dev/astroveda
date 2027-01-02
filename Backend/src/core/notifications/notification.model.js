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
    videoUrl: { type: String, default: '' }, // plays behind the card, with its sound instead of the ring
    ctaLabel: { type: String, default: '' },
    emoji: { type: String, default: '' },
    tune: { type: String, default: '' }, // the ring: '' = the usual ding, a name from dailyMessage.config RINGS, or the address of a recording
    tuneText: { type: String, default: '' }, // words the phone's own voice says with the ring
    ring: { type: Boolean, default: false }, // a new booking request: the partner's phone rings for it
    stay: { type: Boolean, default: false }, // on the screen until the person closes it
    readAt: { type: Date, default: null },
  },
  { timestamps: true }
);
notificationSchema.index({ recipientRole: 1, recipientId: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);
