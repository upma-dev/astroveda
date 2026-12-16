import mongoose from 'mongoose';

const party = { role: { type: String, enum: ['USER', 'VENDOR'], required: true }, id: { type: mongoose.Schema.Types.ObjectId, required: true }, name: String };

const callSessionSchema = new mongoose.Schema(
  {
    booking: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', required: true, index: true },
    mode: { type: String, enum: ['audio', 'video'], required: true },
    caller: party,
    callee: party,
    status: { type: String, enum: ['ringing', 'active', 'ended', 'missed', 'declined', 'cancelled'], default: 'ringing', index: true },
    provider: { type: String, enum: ['agora', 'webrtc'], required: true },
    channel: { type: String, required: true },
    answeredAt: Date,
    endedAt: Date,
    durationSec: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const CallSession = mongoose.model('CallSession', callSessionSchema);
