import mongoose from 'mongoose';

// Booking disputes and refund requests.
const disputeSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true },
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    reason: { type: String, required: true },
    amount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['open', 'refunded', 'rejected'], default: 'open' },
    adminNote: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Dispute = mongoose.model('Dispute', disputeSchema);
