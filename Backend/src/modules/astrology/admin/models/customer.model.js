import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, unique: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    gender: { type: String, enum: ['male', 'female', 'other', ''], default: '' },
    dob: { type: String, default: '' },
    birthTime: { type: String, default: '' },
    loggedOutAt: { type: Date, default: null }, // tokens issued before this no longer work
    lastLoginAt: { type: Date, default: null }, // the last OTP login
    lastActiveAt: { type: Date, default: null }, // the last time the app renewed the login (people stay signed in for weeks)
    birthPlace: { type: String, default: '' },
    city: { type: String, default: '' },
    photoUrl: { type: String, default: '' }, // profile picture (an upload path)
    addresses: [{ label: String, line: String, city: String, pincode: String }],
    // family member profiles (SOW 1A): kundli / consultations can be booked for them
    familyMembers: [{ name: String, relation: String, gender: String, dob: String, birthTime: String, birthPlace: String }],
    interests: [{ type: String }], // what the user wants help with (Career, Marriage …), asked at registration
    language: { type: String, default: '' },
    extraAnswers: { type: mongoose.Schema.Types.Mixed, default: {} }, // answers to the admin's custom registration questions (custom_*)
    walletBalance: { type: Number, default: 0, min: 0 },
    pdfFreeUsed: { type: Number, default: 0 }, // free Kundli PDF downloads already taken
    freeChatUsed: { type: Boolean, default: false }, // the free first chat has been taken (given back if that booking is cancelled)
    bookingsCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['active', 'inactive', 'blocked', 'deleted'], default: 'active' },
  },
  { timestamps: true }
);

export const Customer = mongoose.model('Customer', customerSchema);
