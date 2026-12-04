import mongoose from 'mongoose';

export async function connectDatabase(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error('MONGO_URI is empty. Add your MongoDB Atlas connection string to backend/.env.');
  }

  await mongoose.connect(uri);
  console.log('Connected to MongoDB');
}

