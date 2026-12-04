import mongoose from 'mongoose';

const customerSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    phone: { type: String, required: true, trim: true, unique: true, index: true },
    loyaltyPoints: { type: Number, default: 0, min: 0, validate: Number.isInteger },
  },
  { timestamps: true }
);

export default mongoose.model('Customer', customerSchema);

