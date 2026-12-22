import mongoose from 'mongoose';

const { Schema } = mongoose;

/**
 * One Razorpay payment for a wallet top-up. The amount is fixed here when the order is made, so it is never taken from the
 * app again; a paid order can be credited only once.
 */
export const PaymentOrder = mongoose.model(
  'PaymentOrder',
  new Schema(
    {
      orderId: { type: String, required: true, unique: true }, // Razorpay's order id
      customer: { type: Schema.Types.ObjectId, ref: 'Customer', required: true, index: true },
      amount: { type: Number, required: true }, // rupees
      purpose: { type: String, enum: ['wallet', 'shop'], default: 'wallet' },
      payload: Schema.Types.Mixed, // shop: the cart, address and coupon that this payment is for
      status: { type: String, enum: ['created', 'paid'], default: 'created' },
      paymentId: String,
      paidAt: Date,
    },
    { timestamps: true }
  )
);
