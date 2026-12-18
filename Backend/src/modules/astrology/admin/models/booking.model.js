import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    bookingId: { type: String, unique: true, index: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    astrologer: { type: mongoose.Schema.Types.ObjectId, ref: 'Astrologer', required: true },
    mode: { type: String, enum: ['chat', 'audio', 'video'], default: 'chat' },
    scheduledAt: { type: Date, required: true },
    durationMinutes: { type: Number, default: 15, min: 1 },
    amount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['pending', 'accepted', 'completed', 'cancelled'], default: 'pending' },
    notes: { type: String, default: '' },
    paid: { type: Boolean, default: false },
    rating: { type: Number, default: null, min: 1, max: 5 },
    review: { type: String, default: '' },
    discountNet: { type: Number, default: 0, min: 0 }, // member discount given by the platform; the astrologer's share ignores it
    // set when a special service was booked at the astrologer's fixed charge (platformFee is part of baseAmount)
    serviceName: { type: String, default: '' },
    servicePrice: { type: Number, default: 0, min: 0 },
    platformFee: { type: Number, default: 0, min: 0 },
    // price breakdown at the time of booking (amount = what the customer paid, baseAmount = taxable value)
    ratePerMin: { type: Number, default: 0, min: 0 },
    baseAmount: { type: Number, default: 0, min: 0 },
    gst: { type: Number, default: 0, min: 0 },
    gstPercent: { type: Number, default: 0, min: 0 },
    gstInclusive: { type: Boolean, default: true },
    invoiceNo: { type: String, default: '' },
    // session clock: starts when the astrologer accepts. When it runs out the user can pay to continue or end the chat.
    phase: { type: String, enum: ['live', 'expired'], default: 'live' },
    startedAt: { type: Date, default: null },
    expiresAt: { type: Date, default: null },
    expiredAt: { type: Date, default: null },
    graceUntil: { type: Date, default: null },
    extendedMinutes: { type: Number, default: 0, min: 0 },
    extensions: [{ minutes: Number, amount: Number, at: { type: Date, default: Date.now }, _id: false }],
    endedBy: { type: String, enum: ['', 'user', 'astrologer', 'system', 'admin'], default: '' },
    endReason: { type: String, default: '' },
    endComment: { type: String, default: '' },
    cancelReason: { type: String, default: '' },
    freeChat: { type: Boolean, default: false }, // the user's free first chat: the platform pays the astrologer
  },
  { timestamps: true }
);

bookingSchema.index({ status: 1, phase: 1, expiresAt: 1 });
bookingSchema.pre('validate', function (next) {
  if (!this.bookingId) this.bookingId = `B-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;
  next();
});

export const Booking = mongoose.model('Booking', bookingSchema);
