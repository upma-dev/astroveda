import mongoose from 'mongoose';

const { Schema } = mongoose;

const orderSchema = new Schema(
  {
    orderId: { type: String, unique: true, index: true },
    customer: { type: Schema.Types.ObjectId, ref: 'Customer', index: true },
    vendorId: { type: Schema.Types.ObjectId, ref: 'Astrologer', default: null, index: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, default: '' },
    address: { type: String, default: '' },
    items: [
      {
        product: { type: Schema.Types.ObjectId, ref: 'Product' },
        name: String,
        qty: { type: Number, min: 1, default: 1 },
        price: { type: Number, min: 0 },
        variantId: { type: Schema.Types.ObjectId, default: null },
        variantLabel: { type: String, default: '' },
        gstPercent: { type: Number, default: 0 },
        commissionPercent: { type: Number, default: 0 }, // frozen at order time
        returnWindowDays: { type: Number, default: 7 },
      },
    ],
    subtotal: { type: Number, default: 0, min: 0 },
    shipping: { type: Number, default: 0, min: 0 },
    discount: { type: Number, default: 0, min: 0 },
    codCharge: { type: Number, default: 0, min: 0 },
    platformFee: { type: Number, default: 0, min: 0 },
    deliveredAt: { type: Date, default: null },
    gst: { type: Number, default: 0, min: 0 },
    gstInclusive: { type: Boolean, default: true },
    invoiceNo: { type: String, default: '' },
    total: { type: Number, required: true, min: 0 },
    paymentMethod: { type: String, enum: ['online', 'cod'], default: 'online' },
    paymentStatus: { type: String, enum: ['pending', 'paid', 'refunded'], default: 'pending' },
    status: {
      type: String,
      enum: ['placed', 'confirmed', 'shipped', 'delivered', 'cancelled', 'return_requested', 'returned'],
      default: 'placed',
    },
    pincode: { type: String, default: '' },
    zoneName: { type: String, default: '' },
    zone: { type: Schema.Types.ObjectId, ref: 'Zone', default: null },
    lat: { type: Number, default: null }, // where the customer marked the delivery
    lng: { type: Number, default: null },
    deliveryPartner: { type: Schema.Types.ObjectId, ref: 'DeliveryPartner', default: null, index: true },
    deliveryPartnerName: { type: String, default: '' },
    riderPay: { type: Number, default: 0 }, // fixed at delivery time, so later rate changes do not rewrite history
    deliveryCode: { type: String, default: '', select: false }, // only the customer sees it; the delivery boy types it in
    courier: { type: String, default: '' },
    awb: { type: String, default: '' },
    trackingUrl: { type: String, default: '' },
    returnReason: { type: String, default: '' },
    // tracking: when each step happened, and what the admin tells the customer about the delivery
    history: [{ _id: false, status: String, at: { type: Date, default: Date.now } }],
    expectedDate: { type: String, default: '' }, // YYYY-MM-DD
    trackingNote: { type: String, default: '', maxlength: 200 },
    outForDeliveryAt: { type: Date, default: null },
  },
  { timestamps: true }
);

orderSchema.pre('validate', function (next) {
  if (!this.orderId) this.orderId = `O-${Date.now().toString(36).toUpperCase()}${Math.floor(Math.random() * 90 + 10)}`;
  next();
});

export const Order = mongoose.model('Order', orderSchema);
