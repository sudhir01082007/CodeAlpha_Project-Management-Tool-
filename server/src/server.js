import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { Server } from 'socket.io';
import app from './app.js';
import connectDB, { closeDB } from './config/db.js';
import initializeSocket from './socket/socketHandler.js';
import env from './config/env.js';
import logger from './utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = env.PORT || 5000;

// Initialize HTTP server
const httpServer = http.createServer(app);

// Allowed origins for Socket.IO
const socketOrigins = [
  env.CLIENT_URL,
  env.SOCKET_CORS_ORIGIN,
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
  'http://localhost:80',
  'http://localhost',
].filter(Boolean);

// Initialize Socket.IO with CORS
const io = new Server(httpServer, {
  cors: {
    origin: (origin, callback) => {
      if (!origin || socketOrigins.includes(origin) || socketOrigins.includes('*')) {
        callback(null, true);
      } else if (env.NODE_ENV === 'development' && (origin.includes('localhost') || origin.includes('127.0.0.1'))) {
        callback(null, true);
      } else {
        callback(null, true); // Allow connection, authentication middleware will enforce user validity
      }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true,
  },
  pingTimeout: 30000,
  pingInterval: 25000,
});

// Attach io to express app for access across routes/controllers
app.set('io', io);

// Initialize Socket.IO events and auth
initializeSocket(io);

// Start server function
const startServer = () => {
  // Connect to Database
  connectDB().catch((err) => {
    logger.error(`MongoDB initial connection failed: ${err.message}`);
  });

  // Start HTTP and WebSocket listener
  httpServer.listen(PORT, () => {
    console.log(`===============================================`);
    console.log(`🚀 CodeAlpha PM Server running on port: ${PORT}`);
    console.log(`🌐 Health check available at: http://localhost:${PORT}/api/health`);
    console.log(`⚡ Socket.IO initialized and ready`);
    console.log(`🌍 Environment: ${env.NODE_ENV}`);
    console.log(`===============================================`);
  });
};

// Handle unhandled promise rejections
process.on('unhandledRejection', (err) => {
  logger.error(`Unhandled Rejection: ${err?.message || err}`, { stack: err?.stack });
});

// Handle uncaught exceptions
process.on('uncaughtException', (err) => {
  logger.error(`Uncaught Exception: ${err?.message || err}`, { stack: err?.stack });
  process.exit(1);
});

// Graceful shutdown
let isShuttingDown = false;
export const shutdown = async () => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log('\n🛑 Gracefully shutting down server...');

  // Force exit after 10s if graceful closing hangs
  const forceExitTimer = setTimeout(() => {
    console.error('⚠️  Graceful shutdown timed out after 10s. Forcing exit.');
    process.exit(1);
  }, 10000);
  forceExitTimer.unref();

  try {
    // 1. Close Socket.IO
    if (io) {
      await new Promise((resolve) => io.close(resolve));
      console.log('✓ Socket.IO connections closed.');
    }

    // 2. Close HTTP Server
    if (httpServer && httpServer.listening) {
      await new Promise((resolve) => httpServer.close(resolve));
      console.log('✓ HTTP server closed.');
    }

    // 3. Close MongoDB Connection
    await closeDB();
    console.log('✓ Database connection closed cleanly.');

    console.log('✅ Server graceful shutdown complete.');
    process.exit(0);
  } catch (err) {
    console.error(`❌ Error during shutdown: ${err.message}`);
    process.exit(1);
  }
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

startServer();

export { httpServer, io };
