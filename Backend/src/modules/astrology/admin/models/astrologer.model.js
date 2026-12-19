import mongoose from 'mongoose';
import { encryptedFields } from '../../../../core/secure/fieldEncryption.js';

const astrologerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    // 'astrologer' gives consultations (and may sell products); 'vendor' only sells products. Each has its own login in the apps.
    accountType: { type: String, enum: ['astrologer', 'vendor'], default: 'astrologer', index: true },
    category: { type: String, default: '' },
    experience: { type: Number, default: 0, min: 0 },
    languages: { type: String, default: '' },
    bio: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    consultationCharge: { type: Number, default: 0, min: 0 }, // INR per minute
    commissionPercent: { type: Number, default: 20, min: 0, max: 100 },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    totalConsultations: { type: Number, default: 0, min: 0 },
    isOnline: { type: Boolean, default: false },
    requestedCharge: { type: Number, default: null, min: 0 }, // vendor-requested price, applied after admin approval
    servicesOffered: [{ type: String }],
    servicePrices: [{ _id: false, name: String, price: { type: Number, min: 0 } }], // the astrologer's own price per service, shown to customers
    // KYC and bank details, submitted at registration and checked by the admin. Never sent to customers.
    kyc: {
      panNumber: { type: String, default: '' },
      panImageUrl: { type: String, default: '' },
      aadhaarNumber: { type: String, default: '' },
      aadhaarFrontUrl: { type: String, default: '' },
      aadhaarBackUrl: { type: String, default: '' },
      gstin: { type: String, default: '' }, // vendors
      gstImageUrl: { type: String, default: '' },
      businessProofUrl: { type: String, default: '' }, // shop / business licence (vendors)
      bankHolder: { type: String, default: '' },
      bankName: { type: String, default: '' },
      bankAccount: { type: String, default: '' },
      bankIfsc: { type: String, default: '' },
      upi: { type: String, default: '' },
      bankProofUrl: { type: String, default: '' }, // cancelled cheque / passbook
      verified: { type: Boolean, default: false },
    },
    // submitted at registration for admin verification (SOW 2A)
    certifications: [{ title: String, url: String }],
    documents: [{ title: String, url: String }],
    city: { type: String, default: '' },
    loggedOutAt: { type: Date, default: null }, // tokens issued before this no longer work
    // where parcels are picked up from, for distance-based delivery charges
    lat: { type: Number, default: null },
    lng: { type: Number, default: null },
    availability: [{ day: String, from: String, to: String }],
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'suspended', 'deleted'], default: 'pending' },
  },
  { timestamps: true }
);

astrologerSchema.plugin(encryptedFields, { parent: 'kyc', fields: ['panNumber', 'aadhaarNumber', 'bankAccount', 'upi'] });

export const Astrologer = mongoose.model('Astrologer', astrologerSchema);
