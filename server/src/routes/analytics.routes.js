import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import {
  getOverview,
  getTaskStatusDistribution,
  getTaskPriorityDistribution,
  getProductivity,
  getProjectsAnalytics,
  getTeamAnalytics,
  getReport,
} from '../controllers/analytics.controller.js';

const router = express.Router();

/**
 * Analytics & Productivity Routes
 * Phase 15: Dashboard, Reports & Productivity Analytics
 * All routes require valid JWT session
 */
router.get('/overview', protect, getOverview);
router.get('/task-status', protect, getTaskStatusDistribution);
router.get('/task-priority', protect, getTaskPriorityDistribution);
router.get('/productivity', protect, getProductivity);
router.get('/projects', protect, getProjectsAnalytics);
router.get('/team', protect, getTeamAnalytics);
router.get('/reports', protect, getReport);
router.get('/reports/export', protect, (req, res, next) => {
  req.query.format = 'csv';
  return getReport(req, res, next);
});

export default router;
