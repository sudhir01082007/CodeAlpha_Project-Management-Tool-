import express from 'express';
import {
  register,
  login,
  getMe,
  logout,
} from '../controllers/auth.controller.js';
import protect from '../middleware/auth.middleware.js';
import { authLimiter } from '../middleware/security.middleware.js';

const router = express.Router();

// Public routes with brute-force rate limiting
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);

// Protected routes
router.get('/me', protect, getMe);

export default router;
