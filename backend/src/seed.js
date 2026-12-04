import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from './config/db.js';
import Discount from './models/Discount.js';
import Product from './models/Product.js';

const products = [
  { name: 'Classic Cotton T-Shirt', barcode: 'TSH-1001', category: 'Tops', fabricType: 'Cotton', costPrice: 8, sellingPrice: 18, quantity: 42, reorderLevel: 10 },
  { name: 'Linen Button Shirt', barcode: 'SHR-2001', category: 'Tops', fabricType: 'Linen', costPrice: 18, sellingPrice: 39, quantity: 18, reorderLevel: 8 },
  { name: 'Slim Fit Denim Jeans', barcode: 'JNS-3001', category: 'Bottoms', fabricType: 'Denim', costPrice: 24, sellingPrice: 55, quantity: 4, reorderLevel: 6 },
  { name: 'Everyday Chino Trousers', barcode: 'TRS-3002', category: 'Bottoms', fabricType: 'Cotton Twill', costPrice: 21, sellingPrice: 48, quantity: 22, reorderLevel: 7 },
  { name: 'Wool Blend Cardigan', barcode: 'KNT-4001', category: 'Knitwear', fabricType: 'Wool Blend', costPrice: 29, sellingPrice: 68, quantity: 3, reorderLevel: 5 },
  { name: 'Lightweight Summer Dress', barcode: 'DRS-5001', category: 'Dresses', fabricType: 'Viscose', costPrice: 22, sellingPrice: 52, quantity: 15, reorderLevel: 5 },
  { name: 'Canvas Weekend Tote', barcode: 'ACC-6001', category: 'Accessories', fabricType: 'Canvas', costPrice: 7, sellingPrice: 19, quantity: 31, reorderLevel: 10 },
  { name: 'Fleece Zip Hoodie', barcode: 'HOD-7001', category: 'Outerwear', fabricType: 'Fleece', costPrice: 20, sellingPrice: 49, quantity: 12, reorderLevel: 6 },
];

const discounts = [
  { name: 'Dashain Sale', percentage: 15, active: true },
  { name: 'Tihar Sale', percentage: 10, active: true },
  { name: 'Winter Sale', percentage: 20, active: true },
];

try {
  await connectDatabase();
  for (const product of products) {
    await Product.updateOne({ barcode: product.barcode }, { $set: product }, { upsert: true, runValidators: true });
  }
  for (const discount of discounts) {
    await Discount.updateOne({ name: discount.name }, { $set: discount }, { upsert: true, runValidators: true });
  }
  console.log(`Seeded ${products.length} products and ${discounts.length} discounts.`);
} finally {
  await mongoose.disconnect();
}

