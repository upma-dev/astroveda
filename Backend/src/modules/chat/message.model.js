import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    senderRole: { type: String, enum: ['USER', 'VENDOR'], required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, required: true },
    text: { type: String, required: true, maxlength: 1000 },
  },
  { timestamps: true }
);
messageSchema.index({ booking: 1, createdAt: 1 });

export const Message = mongoose.model('Message', messageSchema);
