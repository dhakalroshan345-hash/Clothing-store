import mongoose from 'mongoose';

const discountSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    percentage: { type: Number, required: true, min: 0, max: 100 },
    active: { type: Boolean, default: true },
    startsAt: { type: Date },
    endsAt: { type: Date },
  },
  { timestamps: true }
);

export default mongoose.model('Discount', discountSchema);

