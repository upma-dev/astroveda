import mongoose from 'mongoose';

const { Schema } = mongoose;

/** An area the store's own delivery boys cover, as a list of pincodes. */
export const Zone = mongoose.model(
  'Zone',
  new Schema(
    {
      name: { type: String, required: true, trim: true, maxlength: 60 },
      pincodes: [{ type: String }], // orders are matched by these
      boundary: { type: [[Number]], default: [] }, // [[lat, lng], …] corners; a location inside it belongs to this zone
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

export const DeliveryPartner = mongoose.model(
  'DeliveryPartner',
  new Schema(
    {
      name: { type: String, required: true, trim: true, maxlength: 80 },
      phone: { type: String, required: true, unique: true, trim: true },
      vehicle: { type: String, default: '', maxlength: 40 },
      zones: [{ type: Schema.Types.ObjectId, ref: 'Zone' }],
      kyc: { type: Schema.Types.Mixed, select: false }, // identity and bank details; only the admin reads them
      // last location sent by the app while online
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      locatedAt: { type: Date, default: null },
      isOnline: { type: Boolean, default: false }, // order requests reach only online riders
      pending: { type: Boolean, default: false }, // signed up by themselves; cannot log in until the admin switches them on
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

/** A third-party delivery company the admin hands orders to. `trackingUrl` may contain {awb}. */
export const CourierPartner = mongoose.model(
  'CourierPartner',
  new Schema(
    {
      name: { type: String, required: true, trim: true, maxlength: 60 },
      phone: { type: String, default: '', trim: true, maxlength: 20 },
      trackingUrl: { type: String, default: '', trim: true, maxlength: 300 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);
