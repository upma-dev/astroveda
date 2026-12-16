import mongoose from 'mongoose';

const { Schema } = mongoose;

export const Banner = mongoose.model(
  'Banner',
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      subtitle: { type: String, default: '' },
      cta: { type: String, default: '' },
      imageUrl: { type: String, default: '' },
      link: { type: String, default: '' },
      placement: { type: String, enum: ['home', 'astrology', 'ecommerce'], default: 'home' },
      sortOrder: { type: Number, default: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

// Log of broadcasts. They are delivered inside the apps; phone push through Firebase Cloud Messaging is not wired yet.
export const PushNotification = mongoose.model(
  'PushNotification',
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      body: { type: String, required: true },
      audience: { type: String, enum: ['all_users', 'all_astrologers', 'all_vendors', 'user_subscribers', 'astrologer_subscribers', 'plan_subscribers', 'my_clients'], default: 'all_users' },
      plan: { type: mongoose.Schema.Types.ObjectId, ref: 'SubscriptionPlan', default: null },
      astrologer: { type: mongoose.Schema.Types.ObjectId, ref: 'Astrologer', default: null }, // set when an astrologer sent it
      sentBy: { type: String, default: 'Admin' },
      theme: { type: String, default: '' },
      imageUrl: { type: String, default: '' },
      ctaLabel: { type: String, default: '' },
      link: { type: String, default: '' },
      recipients: { type: Number, default: 0 },
      status: { type: String, enum: ['queued', 'sent', 'failed'], default: 'queued' },
    },
    { timestamps: true }
  )
);
