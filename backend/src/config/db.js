import mongoose from 'mongoose';

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      tls: true,
      tlsAllowInvalidCertificates: true,
      serverSelectionTimeoutMS: 5000,
    });
    console.log('MongoDB Connected ✅');
  } catch (err) {
    console.log('MongoDB Error ❌', err);
    process.exit(1);
  }
};

export default connectDB;
