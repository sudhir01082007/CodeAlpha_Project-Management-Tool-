import mongoose from 'mongoose';
import env from './env.js';

const MAX_RETRIES = 5;
const INITIAL_RETRY_DELAY = 1000; // 1 second

/**
 * Connect to MongoDB database with connection pooling and retry logic
 */
export const connectDB = async (retryCount = 0) => {
  const mongoURI = env.MONGODB_URI;

  if (!mongoURI) {
    console.warn('⚠️  MONGODB_URI is not defined in environment variables. Database connection skipped.');
    return null;
  }

  const options = {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    maxPoolSize: 50,
    minPoolSize: 5,
    family: 4, // Use IPv4, skip trying IPv6
  };

  try {
    const conn = await mongoose.connect(mongoURI, options);
    console.log(`✅ MongoDB Connected successfully: ${conn.connection.name || 'codealpha_pm'}`);

    // Verify and sync indexes asynchronously
    verifyIndexes().catch((err) => {
      console.warn(`⚠️  Index verification warning: ${err.message}`);
    });

    return conn;
  } catch (error) {
    console.error(`❌ MongoDB connection attempt ${retryCount + 1}/${MAX_RETRIES} failed: ${error.message}`);
    if (retryCount < MAX_RETRIES - 1) {
      const delay = INITIAL_RETRY_DELAY * Math.pow(2, retryCount);
      console.log(`⏳ Retrying MongoDB connection in ${delay}ms...`);
      await new Promise((res) => setTimeout(res, delay));
      return connectDB(retryCount + 1);
    } else {
      console.error(`❌ All ${MAX_RETRIES} MongoDB connection attempts failed.`);
      if (env.NODE_ENV === 'production') {
        throw error;
      }
      return null;
    }
  }
};

/**
 * Verify and build required indexes for all registered Mongoose models
 */
export const verifyIndexes = async () => {
  if (mongoose.connection.readyState !== 1) return;

  const modelNames = mongoose.modelNames();
  for (const name of modelNames) {
    try {
      const model = mongoose.model(name);
      await model.syncIndexes();
    } catch (err) {
      console.warn(`⚠️  Failed to sync indexes for model ${name}: ${err.message}`);
    }
  }
};

/**
 * Gracefully close MongoDB connection
 */
export const closeDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close(false);
    console.log('MongoDB connection closed.');
  }
};

// Listen to connection events
mongoose.connection.on('disconnected', () => {
  console.warn('⚠️  MongoDB disconnected');
});

mongoose.connection.on('error', (err) => {
  console.error(`❌ MongoDB runtime error: ${err.message}`);
});

export default connectDB;
