import mongoose from 'mongoose';

const { Schema } = mongoose;

// Shared by both modules; `module` says which section the money belongs to.
export const Transaction = mongoose.model(
  'Transaction',
  new Schema(
    {
      txnId: { type: String, unique: true, index: true },
      module: { type: String, enum: ['astrology', 'ecommerce'], default: 'astrology' },
      customer: { type: Schema.Types.ObjectId, ref: 'Customer', index: true },
      customerName: { type: String, default: '' },
      type: { type: String, enum: ['wallet_topup', 'consultation', 'report', 'order', 'refund', 'subscription'], required: true },
      method: { type: String, enum: ['razorpay', 'wallet', 'cod'], default: 'razorpay' },
      amount: { type: Number, required: true, min: 0 },
      status: { type: String, enum: ['pending', 'success', 'failed', 'refunded'], default: 'success' },
      reference: { type: String, default: '' },
    },
    { timestamps: true }
  ).pre('validate', function (next) {
    if (!this.txnId) this.txnId = `T-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;
    next();
  })
);

// Settlements owed to astrologers (consultations), vendors (products) and delivery boys (deliveries).
export const Payout = mongoose.model(
  'Payout',
  new Schema(
    {
      module: { type: String, enum: ['astrology', 'ecommerce', 'delivery'], default: 'astrology' },
      vendorName: { type: String, required: true, trim: true },
      vendorId: { type: Schema.Types.ObjectId, ref: 'Astrologer', index: true },
      deliveryPartner: { type: Schema.Types.ObjectId, ref: 'DeliveryPartner', index: true }, // set instead of vendorId
      withdrawalRequested: { type: Boolean, default: false },
      earned: { type: Number, default: 0, min: 0 },
      commission: { type: Number, default: 0, min: 0 },
      payable: { type: Number, default: 0, min: 0 },
      status: { type: String, enum: ['pending', 'settled'], default: 'pending' },
      settledAt: { type: Date },
    },
    { timestamps: true }
  )
);
