import express from 'express';
import {
  createTask,
  getTasks,
  getTaskById,
  updateTask,
  deleteTask,
} from '../controllers/task.controller.js';
import commentRoutes from './comment.routes.js';
import protect from '../middleware/auth.middleware.js';

const router = express.Router();

// All task routes require authentication
router.use(protect);

// Forward /api/tasks/:taskId/comments to commentRoutes
router.use('/:taskId/comments', commentRoutes);
router.use('/:id/comments', commentRoutes);

router.route('/')
  .post(createTask)
  .get(getTasks);

router.route('/:id')
  .get(getTaskById)
  .put(updateTask)
  .delete(deleteTask);

export default router;
