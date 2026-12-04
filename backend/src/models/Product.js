import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    barcode: { type: String, required: true, unique: true, trim: true, index: true },
    category: { type: String, required: true, trim: true, maxlength: 80 },
    fabricType: { type: String, required: true, trim: true, maxlength: 80 },
    costPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 0, validate: Number.isInteger },
    reorderLevel: { type: Number, required: true, min: 0, validate: Number.isInteger },
  },
  { timestamps: true }
);

productSchema.index({ quantity: 1, reorderLevel: 1 });

export default mongoose.model('Product', productSchema);

