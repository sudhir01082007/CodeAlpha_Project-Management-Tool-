import mongoose from 'mongoose';
import asyncHandler from '../utils/asyncHandler.js';
import env from '../config/env.js';

/**
 * Map Mongoose readyState numbers to human-readable strings
 */
const getMongoStatus = () => {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  const stateCode = mongoose.connection.readyState;
  return {
    code: stateCode,
    status: states[stateCode] || 'unknown',
    database: mongoose.connection.name || 'codealpha_pm',
  };
};

/**
 * @desc    Health-check API returning server, database, and system metrics
 * @route   GET /api/health
 * @access  Public
 */
export const getHealthStatus = asyncHandler(async (req, res) => {
  const dbInfo = getMongoStatus();
  const uptimeSeconds = Math.floor(process.uptime());

  const formatUptime = (seconds) => {
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor((seconds % (3600 * 24)) / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${d > 0 ? `${d}d ` : ''}${h}h ${m}m ${s}s`;
  };

  const memUsage = process.memoryUsage();
  const isDbHealthy = dbInfo.code === 1;
  const overallStatus = isDbHealthy ? 'healthy' : 'degraded';

  res.status(200).json({
    success: true,
    message: 'CodeAlpha Project Management Tool API is operational',
    service: 'codealpha-pm-server',
    version: '1.0.0',
    status: overallStatus,
    timestamp: new Date().toISOString(),
    uptime: {
      seconds: uptimeSeconds,
      formatted: formatUptime(uptimeSeconds),
    },
    environment: env.NODE_ENV,
    system: {
      nodeVersion: process.version,
      platform: process.platform,
      memory: {
        rss: `${(memUsage.rss / 1024 / 1024).toFixed(2)} MB`,
        heapUsed: `${(memUsage.heapUsed / 1024 / 1024).toFixed(2)} MB`,
        heapTotal: `${(memUsage.heapTotal / 1024 / 1024).toFixed(2)} MB`,
      },
    },
    database: {
      provider: 'MongoDB',
      ...dbInfo,
    },
    realtime: {
      socketIO: 'enabled',
    },
  });
});

export default {
  getHealthStatus,
};
