import env from '../config/env.js';

const SENSITIVE_KEYS = new Set([
  'password',
  'token',
  'jwt',
  'secret',
  'authorization',
  'cookie',
  'set-cookie',
  'creditcard',
  'access_token',
  'refreshtoken',
]);

/**
 * Recursively masks sensitive fields in an object
 */
export const sanitizeData = (data, depth = 0) => {
  if (depth > 5 || !data) return data;
  if (typeof data !== 'object') return data;

  if (Array.isArray(data)) {
    return data.map((item) => sanitizeData(item, depth + 1));
  }

  const sanitized = {};
  for (const [key, value] of Object.entries(data)) {
    const lowerKey = key.toLowerCase();
    if (SENSITIVE_KEYS.has(lowerKey) || lowerKey.includes('password') || lowerKey.includes('secret')) {
      sanitized[key] = '***REDACTED***';
    } else if (typeof value === 'object' && value !== null) {
      sanitized[key] = sanitizeData(value, depth + 1);
    } else {
      sanitized[key] = value;
    }
  }
  return sanitized;
};

const LOG_LEVELS = {
  error: 0,
  warn: 1,
  info: 2,
  debug: 3,
};

const currentLevel = LOG_LEVELS[env.LOG_LEVEL] ?? LOG_LEVELS.info;

/**
 * Format and write log output
 */
const logMessage = (level, message, meta = {}) => {
  if (LOG_LEVELS[level] > currentLevel) return;

  const timestamp = new Date().toISOString();
  const sanitizedMeta = sanitizeData(meta);

  if (env.NODE_ENV === 'production') {
    const payload = {
      timestamp,
      level,
      message,
      ...(Object.keys(sanitizedMeta).length > 0 ? { meta: sanitizedMeta } : {}),
    };
    process.stdout.write(JSON.stringify(payload) + '\n');
  } else {
    const icons = {
      error: '❌',
      warn: '⚠️ ',
      info: 'ℹ️ ',
      debug: '🔍',
    };
    const prefix = `${icons[level] || ''} [${timestamp}] [${level.toUpperCase()}]:`;
    if (Object.keys(sanitizedMeta).length > 0) {
      console.log(prefix, message, sanitizedMeta);
    } else {
      console.log(prefix, message);
    }
  }
};

export const logger = {
  error: (msg, meta) => logMessage('error', msg, meta),
  warn: (msg, meta) => logMessage('warn', msg, meta),
  info: (msg, meta) => logMessage('info', msg, meta),
  debug: (msg, meta) => logMessage('debug', msg, meta),

  /**
   * Express middleware for structured HTTP request logging
   */
  httpMiddleware: (req, res, next) => {
    const start = Date.now();
    res.on('finish', () => {
      const duration = Date.now() - start;
      const status = res.statusCode;
      const level = status >= 500 ? 'error' : status >= 400 ? 'warn' : 'info';

      logMessage(level, `HTTP ${req.method} ${req.originalUrl || req.url}`, {
        method: req.method,
        path: req.originalUrl || req.url,
        statusCode: status,
        durationMs: duration,
        ip: req.ip || req.headers['x-forwarded-for'] || req.socket?.remoteAddress,
        userAgent: req.headers['user-agent'],
      });
    });
    next();
  },
};

export default logger;
