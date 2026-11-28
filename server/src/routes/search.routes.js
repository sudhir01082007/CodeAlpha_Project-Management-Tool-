import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { searchAll } from '../controllers/search.controller.js';

const router = express.Router();

/**
 * Global Search Routes
 * Phase 14: Advanced Search & Global Search System
 * All search routes require valid JWT authentication
 */
router.get('/', protect, searchAll);

export default router;
