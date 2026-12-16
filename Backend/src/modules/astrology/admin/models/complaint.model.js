import mongoose from 'mongoose';

const complaintSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer', required: true },
    subject: { type: String, required: true, trim: true },
    message: { type: String, default: '' },
    status: { type: String, enum: ['open', 'resolved'], default: 'open' },
    adminNote: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Complaint = mongoose.model('Complaint', complaintSchema);
