import dns from 'dns/promises';
import net from 'net';
import mongoose from 'mongoose';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

/**
 * Pre-Flight Deployment Verification Utility
 * Checks DNS resolution, MongoDB connectivity, and environment variables
 */
const runPreflight = async () => {
  console.log('=====================================================');
  console.log('🌐 PRODUCTION DEPLOYMENT PRE-FLIGHT VERIFICATION');
  console.log('=====================================================\n');

  let checksPassed = 0;
  let checksFailed = 0;

  const logPass = (msg) => {
    console.log(`✅ PASS: ${msg}`);
    checksPassed++;
  };

  const logWarn = (msg) => {
    console.log(`⚠️  WARN: ${msg}`);
  };

  const logFail = (msg) => {
    console.error(`❌ FAIL: ${msg}`);
    checksFailed++;
  };

  // 1. Environment Variables Check
  console.log('--- 1. Production Environment Configuration ---');
  const nodeEnv = process.env.NODE_ENV;
  const jwtSecret = process.env.JWT_SECRET;
  const mongoUri = process.env.MONGODB_URI;
  const clientUrl = process.env.CLIENT_URL || process.env.CORS_ORIGIN;

  if (nodeEnv === 'production') {
    logPass('NODE_ENV is set to "production"');
  } else {
    logWarn(`NODE_ENV is "${nodeEnv || 'not set'}". For live deployment, set to "production"`);
  }

  if (jwtSecret && jwtSecret.length >= 32) {
    logPass('JWT_SECRET is strong (>= 32 characters)');
  } else if (jwtSecret) {
    logWarn('JWT_SECRET is set but should be at least 32 characters for production');
  } else {
    logFail('JWT_SECRET is missing');
  }

  if (mongoUri) {
    logPass('MONGODB_URI is configured');
  } else {
    logFail('MONGODB_URI is not configured');
  }

  if (clientUrl) {
    logPass(`CLIENT_URL configured as "${clientUrl}"`);
  } else {
    logWarn('CLIENT_URL is not configured (defaults to http://localhost)');
  }

  // 2. DNS Verification (if a domain is configured)
  console.log('\n--- 2. Domain & DNS Verification ---');
  if (clientUrl && !clientUrl.includes('localhost') && !clientUrl.includes('127.0.0.1')) {
    try {
      const urlObj = new URL(clientUrl);
      const hostname = urlObj.hostname;
      console.log(`Resolving DNS for hostname: ${hostname}...`);
      const addresses = await dns.resolve4(hostname);
      logPass(`Domain "${hostname}" resolved to IPv4: ${addresses.join(', ')}`);
    } catch (err) {
      logWarn(`DNS resolution for "${clientUrl}" failed or domain is not yet active: ${err.message}`);
    }
  } else {
    console.log('ℹ️  No external domain configured yet (using localhost/local deployment).');
  }

  // 3. MongoDB Connectivity Verification
  console.log('\n--- 3. MongoDB Connectivity Verification ---');
  if (mongoUri) {
    try {
      console.log('Testing connection to MongoDB...');
      const conn = await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      logPass(`Successfully connected to MongoDB: database "${conn.connection.name}"`);
      await mongoose.connection.close();
    } catch (err) {
      logFail(`Could not connect to MongoDB at "${mongoUri}": ${err.message}`);
    }
  }

  // 4. Summary
  console.log('\n=====================================================');
  console.log(`📊 PRE-FLIGHT SUMMARY: ${checksPassed} Checks Passed | ${checksFailed} Checks Failed`);
  console.log('=====================================================');

  if (checksFailed > 0) {
    console.log('\n⚠️  Please resolve the failed checks before initiating live deployment.\n');
  } else {
    console.log('\n🚀 Pre-flight checks completed. System is ready for live deployment.\n');
  }
};

runPreflight().catch((err) => {
  console.error('Fatal preflight error:', err);
});
