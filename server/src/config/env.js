import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure environment variables are loaded
dotenv.config({ path: path.resolve(__dirname, '../../../server/.env') });
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });
dotenv.config();

/**
 * Validates and parses environment variables.
 * Fails safely with clear configuration errors in production.
 */
export const validateEnv = () => {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const port = parseInt(process.env.PORT || '5000', 10);
  const errors = [];
  const warnings = [];

  // Validate PORT
  if (isNaN(port) || port <= 0 || port > 65535) {
    errors.push(`Invalid PORT "${process.env.PORT}". Must be an integer between 1 and 65535.`);
  }

  // Validate NODE_ENV
  const validEnvs = ['development', 'production', 'test'];
  if (!validEnvs.includes(nodeEnv)) {
    warnings.push(`NODE_ENV "${nodeEnv}" is non-standard. Expected one of: ${validEnvs.join(', ')}.`);
  }

  // Validate MONGODB_URI
  const mongoURI = process.env.MONGODB_URI;
  if (!mongoURI) {
    if (nodeEnv === 'production') {
      errors.push('MONGODB_URI is required in production mode.');
    } else {
      warnings.push('MONGODB_URI is not set. Database features will be unavailable.');
    }
  } else if (!mongoURI.startsWith('mongodb://') && !mongoURI.startsWith('mongodb+srv://')) {
    errors.push('MONGODB_URI must begin with mongodb:// or mongodb+srv://');
  }

  // Validate JWT_SECRET
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    if (nodeEnv === 'production') {
      errors.push('JWT_SECRET is required in production mode.');
    } else {
      warnings.push('JWT_SECRET is not set. Using insecure default secret for development.');
    }
  } else if (nodeEnv === 'production') {
    if (jwtSecret.length < 16) {
      errors.push('JWT_SECRET must be at least 16 characters long in production mode.');
    }
    const defaultSecrets = ['super_secret_jwt_key_replace_me', 'secret', 'default_secret', 'changeme'];
    if (defaultSecrets.includes(jwtSecret.toLowerCase())) {
      errors.push('JWT_SECRET cannot use an insecure default placeholder in production mode.');
    }
  }

  // Client URL / CORS Origin
  const clientUrl = process.env.CLIENT_URL || process.env.CORS_ORIGIN || 'http://localhost:5173';

  // File Upload Directory
  const uploadDir =
    process.env.UPLOAD_DIR || path.resolve(__dirname, '../../../server/uploads');

  // Max File Size (defaults to 10MB)
  const maxFileSize = parseInt(process.env.MAX_FILE_SIZE || '10485760', 10);

  // Log Level
  const logLevel = process.env.LOG_LEVEL || (nodeEnv === 'production' ? 'info' : 'debug');

  if (errors.length > 0) {
    const errorMsg = `\n❌ Environment Configuration Validation Failed:\n${errors.map((e) => `   - ${e}`).join('\n')}\n`;
    if (nodeEnv === 'production') {
      console.error(errorMsg);
      throw new Error(errorMsg);
    } else {
      console.warn(errorMsg);
    }
  }

  if (warnings.length > 0 && nodeEnv !== 'test') {
    console.warn(`\n⚠️  Environment Configuration Warnings:\n${warnings.map((w) => `   - ${w}`).join('\n')}\n`);
  }

  return {
    NODE_ENV: nodeEnv,
    PORT: port,
    MONGODB_URI: mongoURI || 'mongodb://127.0.0.1:27017/codealpha_pm',
    JWT_SECRET: jwtSecret || 'codealpha_pm_dev_secret_key_2026',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
    CLIENT_URL: clientUrl,
    CORS_ORIGIN: process.env.CORS_ORIGIN || clientUrl,
    SOCKET_CORS_ORIGIN: process.env.SOCKET_CORS_ORIGIN || clientUrl,
    UPLOAD_DIR: uploadDir,
    MAX_FILE_SIZE: maxFileSize,
    LOG_LEVEL: logLevel,
    RATE_LIMIT_WINDOW_MS: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '900000', 10), // 15 mins
    RATE_LIMIT_MAX: parseInt(process.env.RATE_LIMIT_MAX || '300', 10),
  };
};

export const env = validateEnv();
export default env;
