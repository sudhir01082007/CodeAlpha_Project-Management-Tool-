import express from 'express';
import cors from 'cors';
import corsOptions from './config/corsOptions.js';
import apiRouter from './routes/index.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';
import { helmetSecurity, apiLimiter } from './middleware/security.middleware.js';
import logger from './utils/logger.js';
import env from './config/env.js';

const app = express();

// Security: Helmet HTTP Headers
app.use(helmetSecurity);

// Middleware: Enable CORS with defined configuration
app.use(cors(corsOptions));

// Middleware: Parse JSON bodies and URL-encoded data with strict size limits
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Structured HTTP Request Logging
app.use(logger.httpMiddleware);

// Security: Rate limit all API routes
app.use('/api', apiLimiter);

// Health check and root route
app.get('/', (req, res) => {
  res.status(200).json({
    name: 'CodeAlpha Project Management Tool API',
    status: 'online',
    version: '1.0.0',
    environment: env.NODE_ENV,
    health: '/api/health',
  });
});

// Mount modular API router
app.use('/api', apiRouter);

// 404 Not Found Middleware
app.use(notFound);

// Centralized Global Error Handler
app.use(errorHandler);

export default app;
