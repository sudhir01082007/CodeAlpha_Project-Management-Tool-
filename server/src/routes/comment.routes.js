import express from 'express';
import {
  getTaskComments,
  addComment,
  editComment,
  deleteComment,
} from '../controllers/comment.controller.js';
import protect from '../middleware/auth.middleware.js';

const router = express.Router({ mergeParams: true });

// All comment routes require valid JWT authentication
router.use(protect);

// Task-nested comment endpoints: GET & POST /api/tasks/:taskId/comments
router.route('/')
  .get(getTaskComments)
  .post(addComment);

// Direct comment endpoints: PUT & DELETE /api/comments/:commentId
router.route('/:commentId')
  .put(editComment)
  .delete(deleteComment);

export default router;
