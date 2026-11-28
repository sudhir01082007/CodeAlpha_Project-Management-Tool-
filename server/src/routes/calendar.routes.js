import express from 'express';
import { protect } from '../middleware/auth.middleware.js';
import {
  getCalendarEvents,
  getCalendarTasks,
  updateTaskSchedule,
  getMilestones,
  createMilestone,
  updateMilestone,
  deleteMilestone,
} from '../controllers/calendar.controller.js';

const router = express.Router();

/**
 * Calendar & Scheduling Routes
 * Phase 16: Calendar, Timeline & Project Scheduling System
 * All routes require valid JWT session
 */
router.get('/events', protect, getCalendarEvents);
router.get('/tasks', protect, getCalendarTasks);
router.patch('/tasks/:taskId/schedule', protect, updateTaskSchedule);

router.get('/milestones', protect, getMilestones);
router.post('/milestones', protect, createMilestone);
router.put('/milestones/:id', protect, updateMilestone);
router.delete('/milestones/:id', protect, deleteMilestone);

export default router;
