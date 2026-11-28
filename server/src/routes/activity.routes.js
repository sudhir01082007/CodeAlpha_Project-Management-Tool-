import express from 'express';
import protect from '../middleware/auth.middleware.js';
import {
  getProjectActivity,
  getRecentProjectActivity,
  getMyActivity,
} from '../controllers/activity.controller.js';

const router = express.Router();

// All activity routes require authentication
router.use(protect);

// Current user's activity stream (must precede /:projectId)
router.get('/user/me', getMyActivity);

// Recent activities for project preview widgets
router.get('/:projectId/recent', getRecentProjectActivity);

// Full paginated and filtered activity history for a project
router.get('/:projectId', getProjectActivity);

// Immutability enforcement (Test 20)
// Audit trail records cannot be modified or deleted through the API
router.put('/:id', (req, res) => {
  return res.status(403).json({
    success: false,
    message: 'Activity logs are immutable audit records and cannot be modified',
  });
});

router.delete('/:id', (req, res) => {
  return res.status(403).json({
    success: false,
    message: 'Activity logs are immutable audit records and cannot be deleted',
  });
});

export default router;
